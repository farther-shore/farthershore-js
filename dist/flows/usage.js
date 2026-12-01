// The usage flow: the customer's usage this period with no markup — the meter
// rows against the plan's included quotas, the period window and exactness,
// and the recent usage events with a time range and paging.
//
// It also holds the pure presentation helpers the props-fed usage surfaces
// (`<FsUsageSummary>`, `<FsUsageEvents>`, `<MeterUsageRows>`) share with it,
// moved here unchanged from the components so every surface derives the same
// numbers the same way. Nothing here re-rates or re-derives a figure: rows come
// from ../format/catalog-display, allowances are summed bigint-exact.
import { toPublicMessage } from "../errors/index.js";
import { buildMeterUsageRows, buildPinnedMeterUsageRows, computeProgressBar, formatRateLimitText, formatUsageNanos, planUsageUnit, unitSuffix, usagePeriodLabel, } from "../format/catalog-display.js";
import { formatMeasureBreakdown } from "../format/usage-labels.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the usage flow offers. All of them only change what is
 *  shown: nothing is written to the platform. */
export const usageActions = defineActions({
    setRange: {
        input: {
            range: {
                type: "string",
                required: true,
                description: "One of period, 1d, 7d, 30d.",
            },
        },
        label: "Change time range",
    },
    setPageSize: {
        input: {
            size: {
                type: "number",
                required: true,
                description: "Events per page; 0 shows every event on one page.",
            },
        },
        label: "Change page size",
    },
    nextPage: { label: "Next page" },
    previousPage: { label: "Previous page" },
    refresh: { label: "Refresh" },
});
const ACTION_PERMISSIONS = {
    setRange: "always",
    setPageSize: "always",
    nextPage: "always",
    previousPage: "always",
    refresh: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Usage.*` part and the state attributes it emits. */
export const usageParts = defineParts("usage", {
    // The live usage card (`<UsageCard>`).
    root: ["status", "exact"],
    head: [],
    title: [],
    "approximate-badge": [],
    loading: [],
    error: ["code"],
    empty: [],
    body: [],
    period: [],
    row: ["meter", "quota", "tone"],
    "row-label": [],
    "row-value": [],
    "row-bar": ["tone"],
    "row-pct": [],
    "event-count": [],
    // The usage summary (`<FsUsageSummary>`) and its meter rows
    // (`<MeterUsageRows>`).
    summary: ["pending"],
    "summary-head": [],
    "summary-title": [],
    "summary-meta": [],
    "summary-period": [],
    "rate-limit": [],
    "summary-body": [],
    funding: [],
    "funding-row": ["kind"],
    meters: ["pending"],
    "meters-loading": [],
    meter: ["meter", "quota", "tone", "pending"],
    "meter-label": [],
    "meter-value": [],
    "meter-bar": ["tone"],
    "meter-pct": [],
    breakdown: [],
    // The usage events table (`<FsUsageEvents>`).
    events: ["pending", "range"],
    "events-controls": [],
    "range-bar": [],
    "range-label": [],
    "range-tabs": [],
    "range-tab": ["range", "selected"],
    "export-button": ["disabled"],
    "events-loading": [],
    "events-table": [],
    "event-row": ["status"],
    "event-date": [],
    "event-key": [],
    "event-operation": [],
    "event-type": [],
    "event-status": ["status"],
});
export const usageCopy = Object.freeze({
    title: "Usage",
    approximate: "~ Approximate",
    approximateLabel: "Usage figures are approximate",
    approximateHint: "The platform could not compute an exact total for this period; these figures are approximate.",
    loadFailed: "We couldn't load your usage. Please try again.",
    empty: "No usage recorded yet.",
    included: " included",
    thisPeriod: " this period",
    usedPct: (pct) => `${pct}% used`,
    recentEvents: (count) => `${count} recent events`,
    loadingUsage: "Loading usage",
    loadingActivity: "Loading activity",
    eventsLabel: "Usage events",
    timeRange: "Time range",
    ranges: Object.freeze({
        period: "Period",
        "1d": "1d",
        "7d": "7d",
        "30d": "30d",
    }),
    currentPeriod: "Current period",
    since: (date) => `Since ${date}`,
    exportCsv: "Export CSV",
    columns: Object.freeze({
        date: "Date",
        apiKey: "API Key",
        operation: "Operation",
        type: "Type",
        status: "Status",
    }),
    errors: Object.freeze({}),
});
/** Merge copy overrides onto the defaults. */
export function resolveUsageCopy(overrides) {
    if (!overrides)
        return usageCopy;
    return {
        ...usageCopy,
        ...overrides,
        ranges: { ...usageCopy.ranges, ...overrides.ranges },
        columns: { ...usageCopy.columns, ...overrides.columns },
        errors: { ...usageCopy.errors, ...overrides.errors },
    };
}
/** Every time range, in the order the range picker lists them. */
export const USAGE_TIME_RANGES = Object.freeze([
    "period",
    "1d",
    "7d",
    "30d",
]);
/** True when `value` names a time range. */
export function isUsageTimeRange(value) {
    return USAGE_TIME_RANGES.includes(value);
}
/**
 * The bounds to read usage for a time range. `period` sends none, so the
 * platform windows to the current billing period; a trailing range ends now.
 *
 * @param range - The time range.
 * @param now - The end of a trailing range. Defaults to the current time.
 */
export function usageRangeBounds(range, now = new Date()) {
    if (range === "period")
        return undefined;
    const from = new Date(now);
    switch (range) {
        case "1d":
            from.setHours(from.getHours() - 24);
            break;
        case "7d":
            from.setDate(from.getDate() - 7);
            break;
        case "30d":
            from.setDate(from.getDate() - 30);
            break;
    }
    return { from: from.toISOString(), to: now.toISOString() };
}
/** Short month-and-day label (e.g. "Sep 1"), or the input on a bad date. */
export function formatRangeDate(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime()))
        return String(value);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
/** The label above the range picker: the period's dates, or the trailing
 *  window ending today. */
export function usageRangeLabel(range, periodStart, periodEnd, copy = usageCopy) {
    if (range === "period") {
        // A start === end window is degenerate (see usagePeriodLabel) — a
        // zero-length "Sep 14 - Sep 14" range is worse than the generic label.
        const from = periodStart ? formatRangeDate(periodStart) : null;
        const to = periodEnd ? formatRangeDate(periodEnd) : null;
        if (from && to && from !== to)
            return `${from} - ${to}`;
        return from && !to ? copy.since(from) : copy.currentPeriod;
    }
    const now = new Date();
    const from = new Date(now);
    if (range === "1d")
        from.setDate(from.getDate() - 1);
    if (range === "7d")
        from.setDate(from.getDate() - 7);
    if (range === "30d")
        from.setDate(from.getDate() - 30);
    return `${formatRangeDate(from)} - ${formatRangeDate(now)}`;
}
/** An event's time for the table (e.g. "Sep 2, 4:42 PM"). */
export function formatEventTime(ts) {
    if (!ts)
        return "—";
    const parsed = new Date(ts);
    if (Number.isNaN(parsed.getTime()))
        return ts;
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}
const TONE = {
    ok: "ok",
    warning: "warn",
    error: "err",
};
/** The usage card's bar: amber from 70 %, red from 90 %. */
export function usageCardRowView(row) {
    const hasQuota = row.quota != null && row.quota > 0;
    const { pct, status } = hasQuota
        ? computeProgressBar(row.used, row.quota)
        : { pct: 0, status: "ok" };
    return { row, hasQuota, pct, tone: TONE[status] };
}
/** The meter rows' bar: amber from 80 %, red at 100 %. */
export function meterRowView(row) {
    const hasQuota = row.quota != null && row.quota > 0;
    const quota = row.quota;
    const pct = hasQuota
        ? Math.min(100, Math.round((row.used / quota) * 100))
        : 0;
    const status = !hasQuota
        ? "ok"
        : pct >= 100
            ? "error"
            : pct >= 80
                ? "warning"
                : "ok";
    return { row, hasQuota, pct, tone: TONE[status] };
}
/** "used / N unit included", or "used unit this period" with no quota. */
export function usageRowValue(view, periodless, copy = usageCopy) {
    const { row } = view;
    return view.hasQuota
        ? `${row.used.toLocaleString()} / ${row.quota.toLocaleString()}${unitSuffix(row.unit, row.quota)}${copy.included}`
        : `${row.used.toLocaleString()}${unitSuffix(row.unit, row.used)}${periodless ? "" : copy.thisPeriod}`;
}
/** Split meter rows into what is shown as rows and the breakdown line. */
export function meterRowsLayout(rows) {
    // Measures the product meters but does not publish as meters are a BREAKDOWN
    // of the metered total, not peers of it — they render as one secondary line
    // under the meter rows instead of as extra top-level rows.
    const primaryRows = rows.filter((row) => !row.secondary);
    const measureRows = rows.filter((row) => row.secondary);
    // With NOTHING to hang them under, the measures are the usage — promote them
    // rather than rendering an empty card.
    const breakdown = primaryRows.length > 0 ? formatMeasureBreakdown(measureRows) : null;
    return {
        rows: primaryRows.length > 0 ? primaryRows : measureRows,
        breakdown,
        pendingRows: primaryRows.length > 0 ? primaryRows : rows,
    };
}
/** Sum of nano-unit decimal strings; null when every input is unavailable. */
function sumNanos(...values) {
    let total = 0n;
    let seen = false;
    for (const value of values) {
        if (typeof value !== "string" || !/^-?\d+$/.test(value.trim()))
            continue;
        total += BigInt(value.trim());
        seen = true;
    }
    return seen ? total.toString() : null;
}
/** Sentence-case an allowance's bucket kind ("included", "prepaid", "promo"). */
function allowanceKindLabel(kind) {
    const trimmed = kind.trim();
    if (!trimmed)
        return "Allowance";
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}
/** The spendable states — a retained / expired / cancelled bucket is not an
 *  allowance the subscriber can use, so it is not presented as one. */
const SPENDABLE_BUCKET_STATES = new Set(["AVAILABLE"]);
const USD = { kind: "usd" };
/**
 * A plan's funded allowances from the bill preview, ready to show. A plan can
 * ration in money rather than in units ("$60 of usage included"); that lives
 * in the bill preview, never on the plan or in the usage summary. Amounts are
 * in `usageUnit` (US dollars when absent); an opaque preview shows shares only.
 */
export function fundingLines(preview, usageUnit) {
    if (!preview)
        return [];
    const lines = [];
    if (preview.disclosure === "transparent") {
        for (const [i, allowance] of preview.allowances.entries()) {
            if (!SPENDABLE_BUCKET_STATES.has(allowance.state))
                continue;
            // The authored allowance is everything the bucket was granted: what
            // is left plus what has been spent (there are no monetary holds).
            const granted = sumNanos(allowance.remainingNanos, allowance.consumedNanos);
            if (granted == null)
                continue;
            const money = { currency: preview.currency };
            const unit = usageUnit ?? USD;
            const consumed = allowance.consumedNanos ?? "0";
            lines.push({
                key: `${allowance.kind}-${String(i)}`,
                kind: allowance.kind,
                label: allowanceKindLabel(allowance.kind),
                value: `${formatUsageNanos(granted, unit, money)} included · ${formatUsageNanos(consumed, unit, money)} used`,
            });
        }
    }
    else {
        for (const [i, allowance] of preview.allowances.entries()) {
            if (!SPENDABLE_BUCKET_STATES.has(allowance.state))
                continue;
            const d = allowance.display;
            lines.push({
                key: `${allowance.kind}-${String(i)}`,
                kind: allowance.kind,
                label: allowanceKindLabel(allowance.kind),
                value: `${(d.consumedBasisPoints / 100).toFixed(1)}% used`,
            });
        }
    }
    return lines;
}
/** Build the usage summary from the plan, meters and usage. */
export function usageSummaryView(input) {
    const { plan, meters, summary, billingBasis } = input;
    return {
        rows: buildMeterUsageRows(plan, summary, meters, billingBasis),
        rateLimitText: formatRateLimitText(plan, meters),
        periodText: usagePeriodLabel(input.periodStart ? formatRangeDate(input.periodStart) : null, input.periodEnd ? formatRangeDate(input.periodEnd) : null),
        funding: fundingLines(input.billPreview, plan ? planUsageUnit(plan) : null),
        periodless: plan?.billingInterval === null,
    };
}
/** Short, locale-aware date label (e.g. "Jun 30, 2026"), or null on a bad ISO. */
function formatDate(iso) {
    if (!iso)
        return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime()))
        return null;
    return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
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
export function usageCardRows(data, planId = data.planId) {
    if (data.pinnedRows.length > 0)
        return data.pinnedRows;
    const activePlan = (planId ? data.plans.find((p) => p.id === planId) : null) ?? null;
    return buildMeterUsageRows(activePlan, { ...data.summary }, [...data.meters], data.billingBasis);
}
const slot = () => ({
    value: undefined,
    loading: true,
    error: null,
});
const initial = () => ({
    usage: slot(),
    plans: slot(),
    business: slot(),
    me: slot(),
    planId: null,
    range: "period",
    pageSize: null,
    pageIndex: 0,
});
const EMPTY_PAGE = {
    index: 0,
    size: null,
    count: 1,
    events: [],
};
function emptyData(range) {
    return {
        rows: [],
        exact: true,
        periodLabel: null,
        periodless: false,
        eventCount: 0,
        sampledEvents: 0,
        summary: {},
        billingBasis: "requests",
        meters: [],
        plans: [],
        planId: null,
        pinnedRows: [],
        events: [],
        range,
        periodStart: null,
        periodEnd: null,
        page: EMPTY_PAGE,
    };
}
function eventsPage(events, size, index) {
    if (size === null)
        return { index: 0, size: null, count: 1, events };
    const count = Math.max(1, Math.ceil(events.length / size));
    const at = Math.min(Math.max(0, index), count - 1);
    return {
        index: at,
        size,
        count,
        events: events.slice(at * size, at * size + size),
    };
}
function dataFrom(state) {
    const usage = state.usage.value;
    const subscriber = state.me.value?.subscriber ?? null;
    const meters = state.business.value?.meters ?? [];
    // The basis drives the Requests-vs-Usage row label: a pure per-call product
    // shows its `requests` total as an event COUNT ("Requests"); a weighted
    // product shows a unit SUM ("Usage").
    const billingBasis = usage?.billingBasis ?? "requests";
    const summary = usage?.summary ?? {};
    const pinnedRows = buildPinnedMeterUsageRows(subscriber
        ? { displayDims: subscriber.displayDims, rules: subscriber.rules }
        : null, summary, meters, billingBasis);
    const plans = state.plans.value ?? [];
    const base = {
        pinnedRows,
        plans,
        planId: state.planId,
        summary,
        meters,
        billingBasis,
    };
    const events = usage?.events ?? [];
    // The period end doubles as the usage reset date (quotas reset at period
    // end). Degenerate (start === end) windows degrade to "Since …".
    const periodLabel = usagePeriodLabel(formatDate(usage?.periodStart), formatDate(usage?.periodEnd));
    return {
        ...base,
        rows: usageCardRows(base),
        // `exact:false` means the platform fell back to a bounded sample and the
        // totals are approximate; surface that honestly.
        exact: usage?.exact ?? true,
        periodLabel,
        // A plan with no billing period reports no end: its totals are not "this
        // period", and the label above reads "Since …".
        periodless: usage?.periodEnd === null,
        eventCount: usage?.events.length ?? 0,
        sampledEvents: usage?.sampledEvents ?? 0,
        events,
        range: state.range,
        periodStart: usage?.periodStart ?? null,
        periodEnd: usage?.periodEnd ?? null,
        page: eventsPage(events, state.pageSize, state.pageIndex),
    };
}
function firstError(state) {
    // The card's order: usage, plans, business, then the pinned plan.
    const error = state.usage.error ??
        state.plans.error ??
        state.business.error ??
        state.me.error;
    if (error == null)
        return null;
    return {
        code: "load_failed",
        message: toPublicMessage(error, usageCopy.loadFailed),
    };
}
function derive(state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    const reads = [state.usage, state.plans, state.business, state.me];
    const anyLoading = reads.some((read) => read.loading);
    const firstLoad = reads.some((read) => read.loading && read.value === undefined);
    const error = open ? firstError(state) : null;
    const data = open ? dataFrom(state) : emptyData(state.range);
    const status = !open
        ? "closed"
        : firstLoad
            ? "loading"
            : error
                ? "error"
                : data.rows.length === 0
                    ? "empty"
                    : "ready";
    return {
        status,
        data,
        loading: open ? anyLoading : unsettled,
        error,
        pending: null,
        confirming: null,
        errors: { action: null, fields: {} },
        can: resolveCan(view.access, ACTION_PERMISSIONS),
        access: view.level,
    };
}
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
export function createUsageFlow(options) {
    const { fs } = options;
    const settle = (key) => (value) => ({ [key]: { value, loading: false, error: null } });
    const fail = (key) => (error) => ({
        [key]: { ...rtState()[key], loading: false, error },
    });
    const begin = (rt, key) => rt.update((state) => ({ [key]: { ...state[key], loading: true } }));
    const loadUsage = (rt) => {
        begin(rt, "usage");
        const bounds = usageRangeBounds(rt.state().range);
        return rt.read("usage", (signal) => fs.usage.snapshot(bounds, { signal }), settle("usage"), fail("usage"));
    };
    const loadAll = (runtime) => {
        void loadUsage(runtime);
        begin(runtime, "plans");
        void runtime.read("plans", () => fs.plans.list(), settle("plans"), fail("plans"));
        begin(runtime, "business");
        void runtime.read("business", () => fs.business.get(), settle("business"), fail("business"));
        begin(runtime, "me");
        void runtime.read("me", (signal) => fs.me({ signal }), settle("me"), fail("me"));
        // The subscriber's active plan, for the catalog fallback rows. Supporting
        // read: a failure leaves no plan rather than an error, as before.
        void runtime.read("session", (signal) => fs.auth.getSession({ signal }), (session) => ({ planId: session?.subscriber?.compiledPlanId ?? null }));
    };
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        load: loadAll,
        // What is read is one organization's: under another it is dropped and
        // read again, and an answer still on its way is never shown.
        scope: () => clientScope(fs),
    });
    const rtState = () => rt.state();
    // A new session or a moved entitlement (a plan change) changes what is
    // already on screen: read it again, as the data hooks do.
    const stopListening = fs.readCache.subscribe(() => {
        if (rt.isActive())
            loadAll(rt);
    });
    const guard = (action) => {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (!rt.view().open)
            return failed(FLOW_ERRORS.notApplicable);
        return null;
    };
    const actions = {
        async setRange({ range }) {
            const refused = guard("setRange");
            if (refused)
                return refused;
            if (!isUsageTimeRange(range)) {
                return failed({
                    code: "invalid_range",
                    message: "Choose one of the listed time ranges.",
                });
            }
            if (range === rt.state().range)
                return succeeded;
            rt.update({ range, pageIndex: 0 });
            if (rt.isActive())
                await loadUsage(rt);
            return rt.state().usage.error
                ? failed(firstError(rt.state()))
                : succeeded;
        },
        async setPageSize({ size }) {
            const refused = guard("setPageSize");
            if (refused)
                return refused;
            if (!Number.isInteger(size) || size < 0) {
                return failed(FLOW_ERRORS.notApplicable);
            }
            rt.update({ pageSize: size === 0 ? null : size, pageIndex: 0 });
            return succeeded;
        },
        async nextPage() {
            const refused = guard("nextPage");
            if (refused)
                return refused;
            const { page } = rt.getSnapshot().data;
            if (page.index + 1 >= page.count)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({ pageIndex: page.index + 1 });
            return succeeded;
        },
        async previousPage() {
            const refused = guard("previousPage");
            if (refused)
                return refused;
            const { page } = rt.getSnapshot().data;
            if (page.index === 0)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({ pageIndex: page.index - 1 });
            return succeeded;
        },
        async refresh() {
            const refused = guard("refresh");
            if (refused)
                return refused;
            if (!rt.isActive())
                return failed(FLOW_ERRORS.notApplicable);
            await loadUsage(rt);
            return rt.state().usage.error
                ? failed(firstError(rt.state()))
                : succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        dispose() {
            stopListening();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
