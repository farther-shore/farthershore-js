import { type CancelCopy, type CancelFlow, type CancelSnapshot } from "../flows/cancel.js";
import { type BillingResult } from "./hooks.js";
export interface UseCancelFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useCancelFlow()` call returned. */
    flow?: CancelFlow;
    /** Replace any of the default strings. */
    copy?: Partial<CancelCopy>;
}
/** What {@link useCancelFlow} returns: the flow's snapshot, plus its actions,
 *  the flow itself and the resolved strings. */
export interface CancelFlowState extends CancelSnapshot {
    actions: CancelFlow["actions"];
    flow: CancelFlow;
    copy: CancelCopy;
}
/**
 * The cancel flow over a subscription read the caller already holds.
 * `useCancelFlow()` is this with `useBilling()`; `<Cancel.Root>` uses it so
 * the control rides on the page's one billing read.
 *
 * @internal
 */
export declare function useCancelFlowFor(billing: Pick<BillingResult, "data" | "isLoading" | "cancel">, options?: UseCancelFlowOptions): CancelFlowState;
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
export declare function useCancelFlow(options?: UseCancelFlowOptions): CancelFlowState;
