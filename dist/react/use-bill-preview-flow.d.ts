import { type BillPreviewCopy, type BillPreviewFlow, type BillPreviewSnapshot } from "../flows/bill-preview.js";
export interface UseBillPreviewFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useBillPreviewFlow()` call returned. Omit it to get a flow for the
     *  current business and organization. */
    flow?: BillPreviewFlow;
    /** Replace any of the default strings. */
    copy?: Partial<BillPreviewCopy>;
}
/** What {@link useBillPreviewFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface BillPreviewFlowState extends BillPreviewSnapshot {
    actions: BillPreviewFlow["actions"];
    /** The flow behind this state. Pass it to another
     *  `useBillPreviewFlow({ flow })` or `<BillPreview.Root flow>` to share it. */
    flow: BillPreviewFlow;
    copy: BillPreviewCopy;
}
/**
 * The customer's bill so far for the current period, with no markup: the
 * recurring fee, totals, rating windows and allowances, already formatted in
 * the business's usage unit. An opaque plan gives shares only, never amounts.
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example Allowances only
 * ```tsx
 * import { useBillPreviewFlow } from "@farthershore/farthershore-js/react";
 *
 * export function Allowances() {
 *   const bill = useBillPreviewFlow();
 *   if (bill.status !== "ready") return null;
 *   return (
 *     <ul>
 *       {bill.data.allowances.map((allowance) => (
 *         <li key={allowance.key}>
 *           {allowance.kindLabel}: {bill.copy.remaining(allowance.remaining)}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useBillPreviewFlow(options?: UseBillPreviewFlowOptions): BillPreviewFlowState;
