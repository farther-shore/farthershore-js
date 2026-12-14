import type { FartherShoreClient } from "../client.js";
import { type MeterUsageRow } from "../format/catalog-display.js";
import type { BillPreview, Meter, Plan, UsageBillingBasis, UsageEvent, UsageUnit } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the usage flow offers. All of them only change what is
 *  shown: nothing is written to the platform. */
export declare const usageActions: Readonly<{
    readonly setRange: {
        readonly input: {
            readonly range: {
                readonly type: "string";
                readonly required: true;
                readonly description: "One of period, 1d, 7d, 30d.";
            };
        };
        readonly label: "Change time range";
    };
    readonly setPageSize: {
        readonly input: {
            readonly size: {
                readonly type: "number";
                readonly required: true;
                readonly description: "Events per page; 0 shows every event on one page.";
            };
        };
        readonly label: "Change page size";
    };
    readonly nextPage: {
        readonly label: "Next page";
    };
    readonly previousPage: {
        readonly label: "Previous page";
    };
    readonly refresh: {
        readonly label: "Refresh";
    };
}>;
export type UsageAction = ActionName<typeof usageActions>;
/** Every `Usage.*` part and the state attributes it emits. */
export declare const usageParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "exact"];
    readonly head: readonly [];
    readonly title: readonly [];
    readonly "approximate-badge": readonly [];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly empty: readonly [];
    readonly body: readonly [];
    readonly period: readonly [];
    readonly row: readonly ["meter", "quota", "tone"];
    readonly "row-label": readonly [];
    readonly "row-value": readonly [];
    readonly "row-bar": readonly ["tone"];
    readonly "row-pct": readonly [];
    readonly "event-count": readonly [];
    readonly summary: readonly ["pending"];
    readonly "summary-head": readonly [];
    readonly "summary-title": readonly [];
    readonly "summary-meta": readonly [];
    readonly "summary-period": readonly [];
    readonly "rate-limit": readonly [];
    readonly "summary-body": readonly [];
    readonly funding: readonly [];
    readonly "funding-row": readonly ["kind"];
    readonly meters: readonly ["pending"];
    readonly "meters-loading": readonly [];
    readonly meter: readonly ["meter", "quota", "tone", "pending"];
    readonly "meter-label": readonly [];
    readonly "meter-value": readonly [];
    readonly "meter-bar": readonly ["tone"];
    readonly "meter-pct": readonly [];
    readonly breakdown: readonly [];
    readonly events: readonly ["pending", "range"];
    readonly "events-controls": readonly [];
    readonly "range-bar": readonly [];
    readonly "range-label": readonly [];
    readonly "range-tabs": readonly [];
    readonly "range-tab": readonly ["range", "selected"];
    readonly "export-button": readonly ["disabled"];
    readonly "events-loading": readonly [];
    readonly "events-table": readonly [];
    readonly "event-row": readonly ["status"];
    readonly "event-date": readonly [];
    readonly "event-key": readonly [];
    readonly "event-operation": readonly [];
    readonly "event-type": readonly [];
    readonly "event-status": readonly ["status"];
}>;
/** Stable codes for this flow's failures. */
export type UsageErrorCode = "load_failed" | "invalid_range";
/** Every string the usage surfaces show. */
export interface UsageCopy {
    title: string;
    approximate: string;
    approximateLabel: string;
    approximateHint: string;
    loadFailed: string;
    empty: string;
    /** " included", after a quota. */
    included: string;
    /** " this period", after a total on a plan with a billing period. */
    thisPeriod: string;
    usedPct: (pct: number) => string;
    recentEvents: (count: number) => string;
    loadingUsage: string;
    loadingActivity: string;
    eventsLabel: string;
    timeRange: string;
    /** The tab label of each time range. */
    ranges: Readonly<Record<UsageTimeRange, string>>;
    currentPeriod: string;
    since: (date: string) => string;
    exportCsv: string;
    columns: Readonly<{
        date: string;
        apiKey: string;
        operation: string;
        type: string;
        status: string;
    }>;
    /** Text for a failure code. Replaces the default message. */
    errors: Partial<Record<UsageErrorCode, string>>;
}
export declare const usageCopy: UsageCopy;
/** String overrides: any string, and any single range label or column. */
export type UsageCopyOverrides = Partial<Omit<UsageCopy, "ranges" | "columns">> & {
    ranges?: Partial<UsageCopy["ranges"]>;
    columns?: Partial<UsageCopy["columns"]>;
};
/** Merge copy overrides onto the defaults. */
export declare function resolveUsageCopy(overrides?: UsageCopyOverrides): UsageCopy;
/** A window of usage events: the current billing period or a trailing one. */
export type UsageTimeRange = "period" | "1d" | "7d" | "30d";
/** Every time range, in the order the range picker lists them. */
export declare const USAGE_TIME_RANGES: readonly UsageTimeRange[];
/** True when `value` names a time range. */
export declare function isUsageTimeRange(value: unknown): value is UsageTimeRange;
/**
 * The bounds to read usage for a time range. `period` sends none, so the
 * platform windows to the current billing period. Trailing 1d/7d/30d presets
 * are elapsed durations of 24/168/720 hours ending now, independent of DST.
 *
 * @param range - The time range.
 * @param now - The end of a trailing range. Defaults to the current time.
 */
export declare function usageRangeBounds(range: UsageTimeRange, now?: Date): {
    from: string;
    to: string;
} | undefined;
/** Short month-and-day label (e.g. "Sep 1"), or the input on a bad date. */
export declare function formatRangeDate(value: string | Date): string;
/** The label above the range picker: the period's dates, or the trailing
 *  window ending today. */
export declare function usageRangeLabel(range: UsageTimeRange, periodStart?: string | null, periodEnd?: string | null, copy?: Pick<UsageCopy, "currentPeriod" | "since">): string;
/** An event's time for the table (e.g. "Sep 2, 4:42 PM"). */
export declare function formatEventTime(ts: string | null | undefined): string;
/** A meter row's fill: `ok`, `warn` or `err`. */
export type UsageTone = "ok" | "warn" | "err";
/** A usage card row, ready to show. */
export interface UsageRowView {
    readonly row: MeterUsageRow;
    /** The plan includes a quota for this meter. */
    readonly hasQuota: boolean;
    /** Share of the quota used, 0–100 (0 without a quota). */
    readonly pct: number;
    readonly tone: UsageTone;
}
/** The usage card's bar: amber from 70 %, red from 90 %. */
export declare function usageCardRowView(row: MeterUsageRow): UsageRowView;
/** The meter rows' bar: amber from 80 %, red at 100 %. */
export declare function meterRowView(row: MeterUsageRow): UsageRowView;
/** "used / N unit included", or "used unit this period" with no quota. */
export declare function usageRowValue(view: UsageRowView, periodless: boolean, copy?: Pick<UsageCopy, "included" | "thisPeriod">): string;
/** How a list of meter rows is shown: the primary rows, and the measures as
 *  one breakdown line under them. */
export interface MeterRowsLayout {
    /** The rows shown as rows. */
    readonly rows: readonly MeterUsageRow[];
    /** The measures, as one line ("12 pages · 3 images"), or null. */
    readonly breakdown: string | null;
    /** The rows the in-flight shape shows (labels known before the values). */
    readonly pendingRows: readonly MeterUsageRow[];
}
/** Split meter rows into what is shown as rows and the breakdown line. */
export declare function meterRowsLayout(rows: readonly MeterUsageRow[]): MeterRowsLayout;
/** One funded allowance line ("Included: $60 included · $12.40 used"). */
export interface FundingLine {
    readonly key: string;
    /** The bucket kind, e.g. `included`, `prepaid`, `promo`. */
    readonly kind: string;
    readonly label: string;
    readonly value: string;
}
/**
 * A plan's funded allowances from the bill preview, ready to show. A plan can
 * ration in money rather than in units ("$60 of usage included"); that lives
 * in the bill preview, never on the plan or in the usage summary. Amounts are
 * in `usageUnit` (US dollars when absent); an opaque preview shows shares only.
 */
export declare function fundingLines(preview: BillPreview | null | undefined, usageUnit?: UsageUnit | null): FundingLine[];
/** What `<FsUsageSummary>` is given. */
export interface UsageSummaryInput {
    /** The customer's current plan, which supplies included quotas and rate
     *  limits. `null` shows usage without quotas. */
    plan: Plan | null;
    /** Your business's meters, usually `boot.business.meters`. `key` is the
     *  stable meter key the summary uses; `displayKey` is its current name
     *  after a rename. */
    meters: Array<{
        key: string;
        displayKey?: string;
        display: string;
        unit?: string;
    }>;
    /** Usage totals for the period by meter key, from the usage read. */
    summary: Record<string, number>;
    /** How request totals are labeled: `requests` counts calls, `usage` sums
     *  weighted units. Pass the value returned with usage. */
    billingBasis?: UsageBillingBasis;
    /** The subscriber's bill preview, when the host reads one. Supplies the
     *  MONEY allowances ("$60 included · $12.40 used") a funded plan rations in
     *  — they exist nowhere on the plan or in the usage summary. */
    billPreview?: BillPreview | null;
    /** Current billing-period bounds (the usage read returns them), rendered
     *  through the shared `usagePeriodLabel` so a degenerate window degrades to
     *  "Since …" rather than printing a zero-length range. */
    periodStart?: string | null;
    /** End of the current billing period (ISO date), returned with usage. */
    periodEnd?: string | null;
}
/** The usage summary, ready to show. */
export interface UsageSummaryView {
    readonly rows: readonly MeterUsageRow[];
    readonly rateLimitText: string | null;
    readonly periodText: string | null;
    readonly funding: readonly FundingLine[];
    /** The plan has no billing period: totals do not read "this period". */
    readonly periodless: boolean;
}
/** Build the usage summary from the plan, meters and usage. */
export declare function usageSummaryView(input: UsageSummaryInput): UsageSummaryView;
/** One page of the usage events. */
export interface UsageEventsPage {
    /** Zero-based page number. */
    readonly index: number;
    /** Events per page; `null` shows every event on one page. */
    readonly size: number | null;
    /** How many pages there are (at least 1). */
    readonly count: number;
    /** The events on this page. */
    readonly events: readonly UsageEvent[];
}
export interface UsageData {
    /** The usage card's rows: the subscriber's pinned billing shape, or the
     *  catalog plan's quotas when the pinned shape is empty. */
    readonly rows: readonly MeterUsageRow[];
    /** `false` when the totals are an estimate from a bounded sample. */
    readonly exact: boolean;
    /** "Period Jun 1, 2026 – Jun 30, 2026", "Since …", or null. */
    readonly periodLabel: string | null;
    /** The plan has no billing period: totals do not read "this period". */
    readonly periodless: boolean;
    /** How many recent events were returned. */
    readonly eventCount: number;
    /** How many events the totals were computed from. */
    readonly sampledEvents: number;
    /** Totals by meter key. */
    readonly summary: Readonly<Record<string, number>>;
    readonly billingBasis: UsageBillingBasis;
    /** Your business's meters. */
    readonly meters: readonly Meter[];
    /** The plans on offer, for {@link usageCardRows} with another plan. */
    readonly plans: readonly Plan[];
    /** The subscriber's plan (`compiledPlanId`), or null. */
    readonly planId: string | null;
    /** Rows from the subscriber's pinned display surface (may be empty). */
    readonly pinnedRows: readonly MeterUsageRow[];
    /** The recent usage events in the selected range. */
    readonly events: readonly UsageEvent[];
    readonly range: UsageTimeRange;
    readonly periodStart: string | null;
    readonly periodEnd: string | null;
    readonly page: UsageEventsPage;
}
/**
 * Where the flow is. The first that applies wins: `closed` (no access),
 * `loading` (a first read in flight), `error` (a read failed), `empty` (no
 * row to show), `ready`.
 */
export type UsageStatus = "closed" | "loading" | "error" | "empty" | "ready";
export type UsageFlowSnapshot = FlowSnapshot<UsageStatus, UsageData, UsageAction>;
export type UsageFlow = Flow<UsageFlowSnapshot, typeof usageActions>;
export interface CreateUsageFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * The usage card's rows for a plan. Prefers the pinned rows (the subscriber's
 * real billing shape); falls back to the catalog plan's quotas when the
 * pinned surface is empty.
 *
 * @param data - The flow's data.
 * @param planId - The plan whose quotas the fallback uses. Defaults to the
 *   subscriber's own.
 */
export declare function usageCardRows(data: Pick<UsageData, "pinnedRows" | "plans" | "planId" | "summary" | "meters" | "billingBasis">, planId?: string | null): readonly MeterUsageRow[];
/**
 * Create the usage flow for one client and scope.
 *
 * ```ts
 * const flow = createUsageFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.setRange({ range: "7d" });
 * flow.getSnapshot().data.page.events; // the first page of events
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useUsageFlow()`.
 */
export declare function createUsageFlow(options: CreateUsageFlowOptions): UsageFlow;
