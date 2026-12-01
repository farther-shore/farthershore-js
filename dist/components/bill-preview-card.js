"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { BillPreview } from "./parts/bill-preview.js";
import { makeSafe } from "./safe.js";
/** The bill, in the order it reads. Each part shows itself only when it
 *  applies, so one list serves an itemized and an opaque preview alike. */
const BILL = (_jsxs(_Fragment, { children: [_jsx(BillPreview.RecurringFee, {}), _jsx(BillPreview.Totals, {}), _jsx(BillPreview.UnratedNote, {}), _jsx(BillPreview.Debt, {}), _jsx(BillPreview.Windows, {}), _jsx(BillPreview.UsageNote, {}), _jsx(BillPreview.DebtNote, {}), _jsx(BillPreview.Allowances, {})] }));
/**
 * Renders a bill preview you already have, with no data loading. Use it to
 * show a preview you fetched yourself, or to render fixtures in tests and
 * design tools. `BillPreviewCard` loads the preview and renders this view.
 *
 * What it shows depends on the plan's disclosure setting. An itemized
 * (`transparent`) preview shows the recurring fee, rated totals per billing
 * window, funded and owed totals, and allowance balances. An `opaque`
 * preview shows only the recurring fee and the share of each allowance used,
 * with no rates or amounts.
 *
 * Usage amounts are in the business's usage unit. Pass `usageUnit` (from
 * `planUsageUnit(plan)`) for a business that bills in credits; without it,
 * amounts render as US dollars.
 *
 * @param props - The bill preview to render, and its usage unit.
 * @category Billing
 * @example Render a preview you fetched yourself
 * ```tsx
 * import type { BillPreview } from "@farthershore/farthershore-js";
 * import { BillPreviewView } from "@farthershore/farthershore-js/components";
 *
 * declare const preview: BillPreview;
 *
 * export function UpcomingBill() {
 *   return <BillPreviewView preview={preview} />;
 * }
 * ```
 */
export function BillPreviewView({ preview, usageUnit, }) {
    return (_jsxs(BillPreview.View, { preview: preview, usageUnit: usageUnit, children: [_jsx(BillPreview.Head, {}), BILL] }));
}
/* ── live card ──────────────────────────────────────────────────────────── */
function BillPreviewCardImpl() {
    return (_jsxs(BillPreview.Root, { children: [_jsx(BillPreview.Head, {}), _jsx(BillPreview.Loading, {}), _jsx(BillPreview.Error, {}), BILL] }));
}
/**
 * Shows the customer's bill so far for the current billing period, computed
 * by the platform with the same rules as the final invoice. It shows a
 * loading placeholder, and an "Unavailable" note if the preview cannot be
 * loaded. See `BillPreviewView` for what each disclosure setting shows.
 *
 * @category Billing
 * @example Bill preview on the usage page
 * ```tsx
 * import {
 *   BillPreviewCard,
 *   UsageCard,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function UsagePage() {
 *   return (
 *     <main>
 *       <UsageCard />
 *       <BillPreviewCard />
 *     </main>
 *   );
 * }
 * ```
 */
export const BillPreviewCard = makeSafe("Bill preview", BillPreviewCardImpl);
