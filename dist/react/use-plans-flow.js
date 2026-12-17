"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, } from "react";
import { createPlansFlow, resolvePlansCopy, } from "../flows/plans.js";
import { clientScope } from "../flows/kit/index.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { useBootstrap, usePlans } from "./hooks.js";
import { useOptionalReadScope } from "./scope.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/**
 * The plans on offer and the two ways to take one, with no markup:
 * `checkout` starts a first purchase and `changePlan` moves a customer who
 * already has a plan. Each plan carries the text of the notices required
 * before either (`plan.notices.purchase`: renewal, trial and tax terms), and
 * `requires` says which notices each action needs. `can` says which actions
 * the member may run.
 *
 * @param options - Plans to offer, the current plan, a flow to share, and
 *   string overrides.
 * @category Billing
 * @example Custom plan list
 * ```tsx
 * import { usePlansFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyPlans() {
 *   const plans = usePlansFlow();
 *   return (
 *     <ul>
 *       {plans.data.plans.map((offer) => (
 *         <li key={offer.id}>
 *           <strong>{offer.plan.name}</strong>
 *           {offer.notices.purchase.map((notice) => (
 *             <p key={notice}>{notice}</p>
 *           ))}
 *           <button
 *             type="button"
 *             disabled={!plans.can.checkout || plans.pending !== null}
 *             onClick={() => plans.actions.checkout({ planId: offer.id })}
 *           >
 *             Subscribe
 *           </button>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function usePlansFlow(options = {}) {
    const component = options.component === undefined ? "plans_table" : options.component;
    const access = usePlanFreeFlowAccess(component);
    const catalog = usePlans();
    const boot = useBootstrap();
    const configuredFeatured = boot.data?.business.featuredCompiledPlanId ?? null;
    const { plans, currentPlan, featuredPlanId, show } = options;
    const input = useMemo(() => ({
        catalog: {
            plans: catalog.data,
            loading: catalog.isLoading,
            error: catalog.error,
        },
        plans,
        currentPlan,
        featuredPlanId: featuredPlanId !== undefined ? featuredPlanId : configuredFeatured,
        show,
    }), [
        catalog.data,
        catalog.isLoading,
        catalog.error,
        plans,
        currentPlan,
        featuredPlanId,
        configuredFeatured,
        show,
    ]);
    // The input seeds a new flow, so its first snapshot already has the plans;
    // later changes are pushed before paint.
    const seed = useRef(input);
    seed.current = input;
    const create = useCallback((scoped) => createPlansFlow({ ...scoped, input: seed.current }), []);
    const flow = useScopedFlow(options.flow, create, access);
    const owned = options.flow === undefined;
    useBeforePaint(() => {
        if (owned)
            flow.setInput(input);
    }, [flow, owned, input]);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolvePlansCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
/**
 * The plans flow for the onboarding rail: exactly the plans given, started
 * through `startOnboarding`. No access setting and no permission of its own —
 * Core decides who may start a first subscription — but a read-only gate
 * disables it. It reads nothing itself, so it needs no client.
 *
 * @internal Used by `<Plans.Onboarding>`.
 */
export function useOnboardingPlansFlow(options) {
    const access = usePlanFreeFlowAccess(null);
    const { plans, featuredPlanId } = options;
    const input = useMemo(() => ({ plans, featuredPlanId, featureFallback: false, show: "all" }), [plans, featuredPlanId]);
    const latest = useRef({ input, access, start: options.startOnboarding });
    latest.current = { input, access, start: options.startOnboarding };
    const { fs, businessId, organizationId } = useOptionalReadScope();
    const identity = fs?.context?.identityVersion;
    const flow = useMemo(() => createPlansFlow({
        input: latest.current.input,
        access: latest.current.access,
        startOnboarding: (request) => latest.current.start(request),
        businessId,
        organizationId,
        // `startOnboarding` acts on the client's current organization: a
        // checkout that answers after a switch is not navigated to.
        scope: () => clientScope(fs),
    }), 
    // One flow per organization: the old one is disposed on a switch.
    [fs, businessId, organizationId, identity]);
    useBeforePaint(() => {
        flow.setAccess(access);
    }, [flow, access]);
    useBeforePaint(() => {
        flow.setInput(input);
    }, [flow, input]);
    useEffect(() => () => {
        // StrictMode re-subscribes at once; only a real unmount disposes.
        queueMicrotask(() => {
            if (!flow.hasSubscribers())
                flow.dispose();
        });
    }, [flow]);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolvePlansCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
