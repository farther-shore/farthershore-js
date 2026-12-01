import { type BillingSummaryCopy, type BillingSummaryFlow, type BillingSummarySnapshot } from "../flows/billing-summary.js";
export interface UseBillingSummaryFlowOptions {
    /** Share one flow between distant components. */
    flow?: BillingSummaryFlow;
    copy?: Partial<BillingSummaryCopy>;
}
/** What {@link useBillingSummaryFlow} returns. */
export interface BillingSummaryFlowState extends BillingSummarySnapshot {
    actions: BillingSummaryFlow["actions"];
    flow: BillingSummaryFlow;
    copy: BillingSummaryCopy;
}
/**
 * The billing summary with no markup: the plan and subscription status, a
 * scheduled cancellation (and `keepSubscription` to take it back), the
 * remaining prepaid balance, and the money actions — `manageBilling` opens
 * the billing portal and `buyTopUp` starts a top-up checkout. `can` says
 * which the member may run.
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example A custom billing line
 * ```tsx
 * import { useBillingSummaryFlow } from "@farthershore/farthershore-js/components";
 *
 * export function PlanLine() {
 *   const billing = useBillingSummaryFlow();
 *   return (
 *     <p>
 *       {billing.data.planName ?? "—"}
 *       {billing.can.manageBilling && (
 *         <button type="button" onClick={() => void billing.actions.manageBilling()}>
 *           Manage
 *         </button>
 *       )}
 *     </p>
 *   );
 * }
 * ```
 */
export declare function useBillingSummaryFlow(options?: UseBillingSummaryFlowOptions): BillingSummaryFlowState;
