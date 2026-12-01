import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Usage } from "./parts/usage.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/**
 * Renders usage rows: each meter's usage with "used / N included" and a
 * progress bar where the plan includes a quota. Use it inside your own usage
 * card.
 *
 * It only presents the rows you pass (build them with
 * `format.buildMeterUsageRows`), fetches nothing, and is not gated. Renders
 * nothing for an empty list.
 *
 * @param props The rows to render.
 * @example
 * ```tsx
 * import { MeterUsageRows } from "@farthershore/farthershore-js/components";
 * import {
 *   format,
 *   type Bootstrap,
 *   type Plan,
 *   type UsageSnapshot,
 * } from "@farthershore/farthershore-js";
 *
 * declare const boot: Bootstrap;
 * declare const plan: Plan | null;
 * declare const usage: UsageSnapshot;
 *
 * export function PlanUsage() {
 *   const rows = format.buildMeterUsageRows(
 *     plan,
 *     usage.summary,
 *     boot.business.meters,
 *     usage.billingBasis,
 *   );
 *   return <MeterUsageRows rows={rows} />;
 * }
 * ```
 * @category Usage
 */
export function MeterUsageRows({ rows, periodless = false, }) {
    return _jsx(Usage.MeterRows, { rows: rows, periodless: periodless });
}
/** Renders the plan's funded allowances from the bill preview. Amounts are in
 *  the business's usage unit (US dollars, or credits for a credit-unit
 *  business) — pass `usageUnit` from `planUsageUnit(plan)`; without it they
 *  render as US dollars. */
export function FundingAllowanceRows({ preview, usageUnit, }) {
    return _jsx(Usage.FundingRows, { preview: preview, usageUnit: usageUnit });
}
/** @param props The plan, meters and usage to summarize, plus optional
 *  period, money allowances and header content. */
function FsUsageSummaryImpl({ plan, meters, summary, billingBasis, headMeta, billPreview, periodStart, periodEnd, pending = false, }) {
    return (_jsxs(Usage.Summary, { plan: plan, meters: meters, summary: summary, billingBasis: billingBasis, billPreview: billPreview, periodStart: periodStart, periodEnd: periodEnd, pending: pending, headMeta: headMeta, children: [_jsx(Usage.SummaryHead, {}), _jsx(Usage.SummaryBody, {})] }));
}
/** @param props The events to list and optional controls. */
function FsUsageEventsImpl(props) {
    return (_jsxs(Usage.Events, { ...props, children: [_jsx(Usage.EventsControls, {}), _jsx(Usage.EventsLoading, {}), _jsx(Usage.EventsEmpty, {}), _jsx(Usage.EventsTable, {})] }));
}
/**
 * A summary of the customer's usage this billing period: one row per meter
 * against the plan's included quota, money allowances when you pass a bill
 * preview, the period dates and the plan's rate limit.
 *
 * You pass the data, so you choose which reads to make. Set `pending` while
 * usage loads so it shows placeholders rather than zeros. Follows the
 * `usage_card` access policy.
 *
 * @example
 * ```tsx
 * import { FsUsageSummary } from "@farthershore/farthershore-js/components";
 * import type {
 *   Bootstrap,
 *   Plan,
 *   UsageSnapshot,
 * } from "@farthershore/farthershore-js";
 *
 * declare const boot: Bootstrap;
 * declare const plan: Plan | null;
 * declare const usage: UsageSnapshot | null;
 *
 * export function UsageHero() {
 *   return (
 *     <FsUsageSummary
 *       plan={plan}
 *       meters={boot.business.meters}
 *       summary={usage?.summary ?? {}}
 *       billingBasis={usage?.billingBasis}
 *       periodStart={usage?.periodStart}
 *       periodEnd={usage?.periodEnd}
 *       pending={usage === null}
 *     />
 *   );
 * }
 * ```
 * @category Usage
 */
export const FsUsageSummary = makeSafe("Usage", withGate(FsUsageSummaryImpl, "usage_card"));
/**
 * A table of usage events: date, API key, operation, type and status. Add
 * `showControls` for a time-range picker and CSV export, or `limit` for a
 * short "recent activity" list.
 *
 * You pass the events and keep the selected range, for example in your URL.
 * While `pending` and empty it shows placeholder rows; once loaded and empty
 * it shows `emptyState`. Follows the `usage_card` access policy.
 *
 * @example
 * ```tsx
 * import { FsUsageEvents } from "@farthershore/farthershore-js/components";
 * import type { UsageSnapshot } from "@farthershore/farthershore-js";
 *
 * declare const usage: UsageSnapshot | null;
 *
 * export function RecentActivity() {
 *   return (
 *     <FsUsageEvents
 *       events={usage?.events ?? null}
 *       pending={usage === null}
 *       limit={5}
 *       ariaLabel="Recent activity"
 *       emptyState={<p>No activity yet.</p>}
 *     />
 *   );
 * }
 * ```
 * @category Usage
 */
export const FsUsageEvents = makeSafe("Usage events", withGate(FsUsageEventsImpl, "usage_card"));
