import { type PlansCopy, type PlansFlow, type PlansSnapshot, type StartOnboarding } from "../flows/plans.js";
import type { Plan } from "../types.js";
export interface UsePlansFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `usePlansFlow()` call returned. The options below then belong to that
     *  call, not this one. */
    flow?: PlansFlow;
    /** Replace any of the default strings. */
    copy?: Partial<PlansCopy>;
    /** Eligibility-scoped plans, for example `/me.availablePlans`. When
     *  omitted, the public catalog is used. */
    plans?: readonly Plan[];
    /** The customer's current plan. When given, every plan except this one is
     *  offered; when omitted, every plan except the free one. */
    currentPlan?: Plan | null;
    /** The plan to feature. Defaults to the one your business configured. */
    featuredPlanId?: string | null;
    /** `"all"` offers exactly the plans given. @default "selectable" */
    show?: "selectable" | "all";
    /** The managed component whose access setting decides whether the plans
     *  are shown. `null` shows them to everyone; each action still checks its
     *  own permission. @default "plans_table" */
    component?: string | null;
}
/** What {@link usePlansFlow} returns: the flow's snapshot, plus its actions,
 *  the flow itself and the resolved strings. */
export interface PlansFlowState extends PlansSnapshot {
    actions: PlansFlow["actions"];
    /** The flow behind this state. Pass it to another `usePlansFlow({ flow })`
     *  or `<Plans.Root flow>` to share it. */
    flow: PlansFlow;
    copy: PlansCopy;
}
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
export declare function usePlansFlow(options?: UsePlansFlowOptions): PlansFlowState;
export interface UseOnboardingPlansFlowOptions {
    /** The plans to offer, in display order. All of them are offered. */
    plans: readonly Plan[];
    /** The plan to feature, exactly (no fallback). */
    featuredPlanId: string | null;
    /** What starting a plan calls (`usePlans().startOnboarding`). */
    startOnboarding: StartOnboarding;
    copy?: Partial<PlansCopy>;
}
/**
 * The plans flow for the onboarding rail: exactly the plans given, started
 * through `startOnboarding`. No access setting and no permission of its own —
 * Core decides who may start a first subscription — but a read-only gate
 * disables it. It reads nothing itself, so it needs no client.
 *
 * @internal Used by `<Plans.Onboarding>`.
 */
export declare function useOnboardingPlansFlow(options: UseOnboardingPlansFlowOptions): PlansFlowState;
