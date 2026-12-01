export interface BillingSummaryProps {
    /** Appended to the root card. */
    className?: string;
}
/** @param props - Optional class name. */
declare function BillingSummaryImpl({ className }?: BillingSummaryProps): import("react").JSX.Element;
/**
 * A billing card with the customer's plan and subscription status. It also
 * shows a scheduled cancellation with a "Keep subscription" button; on a plan
 * with included value or top-ups, the remaining balance and one button per
 * top-up pack (such as "Buy $10 for $10 of usage"); and a "Manage
 * billing" button that opens the billing provider's portal.
 *
 * It needs no props. Each button appears only for members allowed to use it,
 * and "Manage billing" only once the customer has a billing account. The
 * component checks the `billing_summary` access setting itself.
 *
 * @category Billing
 * @example Billing settings page
 * ```tsx
 * import {
 *   BillingSummary,
 *   BillPreviewCard,
 *   CancelSubscription,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function BillingPage() {
 *   return (
 *     <main>
 *       <h1>Billing</h1>
 *       <BillingSummary />
 *       <BillPreviewCard />
 *       <CancelSubscription />
 *     </main>
 *   );
 * }
 * ```
 */
export declare const BillingSummary: typeof BillingSummaryImpl;
export {};
