"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// BillingSummary — the default arrangement of the `Billing` parts: the current
// subscription's plan name + status, a scheduled cancellation with "Keep
// subscription", the prepaid balance and top-up packs, and a "Manage billing"
// button that opens the billing portal. Built on `useBillingSummaryFlow()`.
// Drop it under <FartherShoreProvider> + a theme root.
//
// Ported from the dev-portal-template `Dashboard.tsx` `BillingCard`.
import { Billing } from "./parts/billing.js";
import { makeSafe } from "./safe.js";
import { withGate } from "./permission-gate.js";
/** @param props - Optional class name. */
function BillingSummaryImpl({ className } = {}) {
    return (_jsxs(Billing.Root, { className: className, children: [_jsxs("div", { className: "fs-card__head", children: [_jsx(Billing.Title, {}), _jsx(Billing.StatusChip, {})] }), _jsx(Billing.Loading, {}), _jsx(Billing.Error, {}), _jsx(Billing.Plan, {}), _jsx(Billing.Cancellation, {}), _jsx(Billing.Balance, {}), _jsx(Billing.ActionError, {}), _jsx(Billing.ManageButton, {}), _jsx(Billing.TopUpButtons, {})] }));
}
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
// Exported with its own error boundary, so a render throw shows a contained
// notice instead of unmounting the host's page.
// Wave 5 — self-gated: the component resolves its OWN render gate from the
// component-policy resolver (id "billing_summary"); hosts mount it with zero wiring.
export const BillingSummary = makeSafe("Billing", withGate(BillingSummaryImpl, "billing_summary"));
