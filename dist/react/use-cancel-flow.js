"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { createCancelFlow, resolveCancelCopy, } from "../flows/cancel.js";
import { clientScope } from "../flows/kit/index.js";
import { useFlow } from "./flow.js";
import { useBilling } from "./hooks.js";
import { useOptionalReadScope } from "./scope.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/**
 * The cancel flow over a subscription read the caller already holds.
 * `useCancelFlow()` is this with `useBilling()`; `<Cancel.Root>` uses it so
 * the control rides on the page's one billing read.
 *
 * @internal
 */
export function useCancelFlowFor(billing, options = {}) {
    const access = usePlanFreeFlowAccess(null);
    const { fs, businessId, organizationId } = useOptionalReadScope();
    const identity = fs?.context?.identityVersion;
    const latest = useRef({ billing, access });
    latest.current = { billing, access };
    const owned = useMemo(() => options.flow
        ? null
        : createCancelFlow({
            // Cancelling through the billing read refreshes every other
            // reader of the subscription.
            source: { cancel: () => latest.current.billing.cancel() },
            subscription: {
                data: latest.current.billing.data,
                loading: latest.current.billing.isLoading,
            },
            access: latest.current.access,
            businessId,
            organizationId,
            // `billing.cancel` acts on the client's current organization: a
            // confirm step opened, or an answer awaited, for another one is
            // dropped.
            scope: () => clientScope(fs),
        }), 
    // One flow per organization: the old one is disposed on a switch.
    [options.flow, fs, businessId, organizationId, identity]);
    useBeforePaint(() => {
        owned?.setAccess(access);
    }, [owned, access]);
    useBeforePaint(() => {
        owned?.setSubscription({ data: billing.data, loading: billing.isLoading });
    }, [owned, billing.data, billing.isLoading]);
    useEffect(() => {
        if (!owned)
            return;
        return () => {
            // StrictMode re-subscribes at once; only a real unmount disposes.
            queueMicrotask(() => {
                if (!owned.hasSubscribers())
                    owned.dispose();
            });
        };
    }, [owned]);
    const flow = options.flow ?? owned;
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveCancelCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
/**
 * Cancelling the customer's subscription, with no markup. `data.available`
 * says whether there is anything to cancel; `cancelSubscription()` opens the
 * confirm step, `confirm()` cancels and `outcome` says when the subscription
 * ends. `notices.cancellation` is the text that must be shown before
 * confirming.
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example Custom cancel control
 * ```tsx
 * import { useCancelFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyCancel() {
 *   const cancel = useCancelFlow();
 *   if (!cancel.data.available) return null;
 *   if (cancel.outcome) return <p>Your subscription is cancelled.</p>;
 *   return cancel.confirming ? (
 *     <div>
 *       <p>{cancel.notices.cancellation}</p>
 *       <button type="button" onClick={() => cancel.actions.confirm()}>
 *         Yes, cancel
 *       </button>
 *       <button type="button" onClick={() => cancel.actions.cancel()}>
 *         Keep subscription
 *       </button>
 *     </div>
 *   ) : (
 *     <button
 *       type="button"
 *       disabled={!cancel.can.cancelSubscription}
 *       onClick={() => cancel.actions.cancelSubscription()}
 *     >
 *       Cancel subscription
 *     </button>
 *   );
 * }
 * ```
 */
export function useCancelFlow(options = {}) {
    return useCancelFlowFor(useBilling(), options);
}
