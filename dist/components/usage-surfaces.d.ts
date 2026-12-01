import type { ReactNode } from "react";
import type { MeterUsageRow } from "../format/catalog-display.js";
import type { UsageSummaryInput, UsageTimeRange } from "../flows/usage.js";
import type { BillPreview, UsageEvent, UsageUnit } from "../types.js";
export type { UsageTimeRange } from "../flows/usage.js";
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
export declare function MeterUsageRows({ rows, periodless, }: {
    /** The rows to render, from `format.buildMeterUsageRows`. */
    rows: MeterUsageRow[];
    /** True on a plan with no billing period: totals do not read "this period". */
    periodless?: boolean;
}): import("react").JSX.Element;
/** Renders the plan's funded allowances from the bill preview. Amounts are in
 *  the business's usage unit (US dollars, or credits for a credit-unit
 *  business) — pass `usageUnit` from `planUsageUnit(plan)`; without it they
 *  render as US dollars. */
export declare function FundingAllowanceRows({ preview, usageUnit, }: {
    preview: BillPreview | null | undefined;
    usageUnit?: UsageUnit | null;
}): import("react").JSX.Element;
/** @param props The plan, meters and usage to summarize, plus optional
 *  period, money allowances and header content. */
declare function FsUsageSummaryImpl({ plan, meters, summary, billingBasis, headMeta, billPreview, periodStart, periodEnd, pending, }: UsageSummaryInput & {
    /** The usage read is still in flight.
     *
     *  Without this an empty `summary` renders as a confident "0 / 10,000",
     *  which is a WRONG number rather than a loading state — the value then
     *  jumps when the read lands. Prefer showing nothing to showing a zero we
     *  have not measured. */
    pending?: boolean;
    /** Extra right-side header content after the rate-limit text (e.g. the
     *  Overview's "N active keys"). */
    headMeta?: ReactNode;
}): import("react").JSX.Element;
export interface FsUsageEventsProps {
    /** The usage events to list, or `null` before they load. */
    events: UsageEvent[] | null;
    /** Cap the rendered rows (the Overview shows the most recent few). */
    limit?: number;
    /** Accessible name of the table. Defaults to "Usage events". */
    ariaLabel?: string;
    /** Rendered instead of the table when there are no events. */
    emptyState: ReactNode;
    /** Show the full-page range selector and CSV export. Compact consumers omit it. */
    showControls?: boolean;
    /** Controlled selection; the host retains URL/router ownership. */
    range?: UsageTimeRange;
    /** Called when the customer picks a time range in the controls. Load the
     *  matching events and pass the new value back as `range`. */
    onRangeChange?: (range: UsageTimeRange) => void;
    /** Start of the current billing period (ISO date), returned with usage. */
    periodStart?: string | null;
    /** End of the current billing period (ISO date), returned with usage. */
    periodEnd?: string | null;
    /** Prefix for the downloaded file; defaults to `usage`. */
    exportFilenamePrefix?: string;
    /** The events read is still in flight. Renders skeleton rows instead of
     *  `emptyState` — "No activity yet" is a claim, and showing it before the
     *  read lands made it flash and then vanish under the real table. */
    pending?: boolean;
}
/** @param props The events to list and optional controls. */
declare function FsUsageEventsImpl(props: FsUsageEventsProps): import("react").JSX.Element;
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
export declare const FsUsageSummary: typeof FsUsageSummaryImpl;
export type FsUsageSummaryProps = Parameters<typeof FsUsageSummaryImpl>[0];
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
export declare const FsUsageEvents: typeof FsUsageEventsImpl;
