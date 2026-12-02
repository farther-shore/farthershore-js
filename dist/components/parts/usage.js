"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Usage.* — the usage surfaces as named parts.
//
// Four tops, each providing the parts below it:
//
//   <Usage.Root>      the live usage card (reads usage itself)
//   <Usage.Summary>   the usage summary over usage you pass in
//   <Usage.MeterRows> meter rows you pass in (also inside Usage.Summary)
//   <Usage.Events>    the usage events table over events you pass in
//
// Each part shows itself only when it applies, so an arrangement lists them
// all and never branches. `<UsageCard>`, `<FsUsageSummary>`,
// `<MeterUsageRows>` and `<FsUsageEvents>` are exactly such arrangements.
// HEADLESS: stable class names, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, useMemo, } from "react";
import { downloadCsv, usageToCsv } from "../../csv.js";
import { FartherShoreConfigError } from "../../errors/index.js";
import { formatEventTime, fundingLines, meterRowsLayout, meterRowView, resolveUsageCopy, USAGE_TIME_RANGES, usageCardRows, usageCardRowView, usageParts, usageRangeLabel, usageRowValue, usageSummaryView, } from "../../flows/usage.js";
import { useUsageFlow } from "../../react/use-usage-flow.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
/** Rows are looked up by key; a part outside its row throws. */
function rowConfigError(part, row) {
    return new FartherShoreConfigError(`<Usage.${part}> must be used inside <Usage.${row}>.`);
}
const card = createPartFamily({
    displayName: "Usage",
    definition: usageParts,
});
const RootElement = card.part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: ({ status, data }, props) => status === "closed"
        ? null
        : {
            state: {
                status,
                exact: status === "ready" || status === "empty" ? data.exact : null,
            },
            children: props.children,
        },
});
const RootInner = forwardRef(function RootInner({ flow, copy, activeCompiledPlanId, ...rest }, ref) {
    const usage = useUsageFlow({ flow, copy });
    const value = useMemo(() => {
        const rows = activeCompiledPlanId === undefined
            ? usage.data.rows
            : usageCardRows(usage.data, activeCompiledPlanId);
        // Another plan's quotas may give rows where the subscriber's gave none
        // (or the reverse): `ready` and `empty` follow the rows shown.
        const status = usage.status === "ready" || usage.status === "empty"
            ? rows.length > 0
                ? "ready"
                : "empty"
            : usage.status;
        return {
            status,
            data: usage.data,
            error: usage.error,
            copy: usage.copy,
            rows,
        };
    }, [usage.status, usage.data, usage.error, usage.copy, activeCompiledPlanId]);
    return (_jsx(card.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a live usage card. It runs the usage flow (or takes one) and
 * provides it to every card part below, inside a contained-failure boundary
 * and the `usage_card` access check (`crashed` and `denied` replace them;
 * neither can be removed).
 */
const Root = forwardRef(function Root({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Usage", renderError: crashed, children: _jsx(PermissionGate, { component: "usage_card", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(RootInner, { ref: ref, ...rest }) }) }));
});
Root.displayName = "Usage.Root";
const Head = card.part("head", {
    tag: "div",
    displayName: "Head",
    className: "fs-card__head",
    use: (_usage, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Title, {}), _jsx(ApproximateBadge, {})] })),
    }),
});
const Title = card.part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
const ApproximateBadge = card.part("approximate-badge", {
    tag: "span",
    displayName: "ApproximateBadge",
    className: "fs-tag fs-tag--muted fs-usage__approx",
    use: ({ status, data, copy }, props) => (status === "ready" || status === "empty") && !data.exact
        ? {
            // role=status + aria-label so a screen reader announces that the
            // figures are an estimate, not an exact total.
            props: {
                role: "status",
                "aria-label": copy.approximateLabel,
                title: copy.approximateHint,
            },
            children: props.children ?? copy.approximate,
        }
        : null,
});
const Loading = card.part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: ({ status }, props) => status === "loading"
        ? {
            props: {
                role: "status",
                "aria-label": "Loading",
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: "Loading" }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ErrorPart = card.part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: ({ status, error, copy }, props) => status === "error"
        ? {
            state: { code: error?.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ??
                copy.errors[error?.code] ??
                error?.message ??
                copy.loadFailed,
        }
        : null,
});
const Empty = card.part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: ({ status, copy }, props) => status === "empty" ? { children: props.children ?? copy.empty } : null,
});
const Body = card.part("body", {
    tag: "div",
    displayName: "Body",
    className: "fs-usage",
    use: ({ status }, props) => status === "ready"
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Period, {}), _jsx(Rows, {}), _jsx(EventCount, {})] })),
        }
        : null,
});
const Period = card.part("period", {
    tag: "p",
    displayName: "Period",
    className: "fs-muted fs-usage__period",
    use: ({ data }, props) => data.periodLabel ? { children: props.children ?? data.periodLabel } : null,
});
/**
 * Renders each of the card's rows — `<Usage.Row>` by default, or what
 * `children` returns for a row. Adds no element of its own.
 */
function Rows({ children }) {
    const { rows } = card.useFamily("Rows");
    return rows.map((row, index) => (_jsx(Fragment, { children: children ? children(row, index) : _jsx(Row, { rowKey: row.key }) }, row.key)));
}
Rows.displayName = "Usage.Rows";
const CardRowContext = createContext(null);
function useCardRow(usage, partName) {
    const key = useContext(CardRowContext);
    if (key === null)
        throw rowConfigError(partName, "Row");
    const row = usage.rows.find((item) => item.key === key);
    return row ? usageCardRowView(row) : null;
}
const Row = card.part("row", {
    tag: "div",
    displayName: "Row",
    className: "fs-usage__row",
    own: ["rowKey"],
    use: (usage, props) => {
        const row = usage.rows.find((item) => item.key === props.rowKey);
        if (!row)
            return null;
        const view = usageCardRowView(row);
        return {
            state: {
                meter: row.key,
                quota: view.hasQuota,
                tone: view.hasQuota ? view.tone : null,
            },
            children: (_jsx(CardRowContext.Provider, { value: row.key, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-usage__line", children: [_jsx(RowLabel, {}), _jsx(RowValue, {})] }), _jsx(RowBar, {}), _jsx(RowPct, {})] })) })),
        };
    },
});
const RowLabel = card.part("row-label", {
    tag: "span",
    displayName: "RowLabel",
    className: "fs-muted",
    use: (usage, props) => {
        const view = useCardRow(usage, "RowLabel");
        return view && { children: props.children ?? view.row.label };
    },
});
const RowValue = card.part("row-value", {
    tag: "span",
    displayName: "RowValue",
    className: "fs-usage__val",
    use: (usage, props) => {
        const view = useCardRow(usage, "RowValue");
        return (view && {
            children: props.children ??
                usageRowValue(view, usage.data.periodless, usage.copy),
        });
    },
});
const RowBar = card.part("row-bar", {
    tag: "div",
    displayName: "RowBar",
    className: "fs-bar",
    use: (usage, props) => {
        const view = useCardRow(usage, "RowBar");
        if (!view?.hasQuota)
            return null;
        return {
            state: { tone: view.tone },
            children: props.children ?? (_jsx("div", { className: `fs-bar-fill fs-bar-fill--${view.tone}`, style: { "--fs-bar-pct": `${view.pct}%` } })),
        };
    },
});
const RowPct = card.part("row-pct", {
    tag: "div",
    displayName: "RowPct",
    className: "fs-usage__pct fs-muted",
    use: (usage, props) => {
        const view = useCardRow(usage, "RowPct");
        if (!view?.hasQuota)
            return null;
        return { children: props.children ?? usage.copy.usedPct(view.pct) };
    },
});
const EventCount = card.part("event-count", {
    tag: "p",
    displayName: "EventCount",
    className: "fs-muted fs-usage__events",
    use: ({ status, data, copy }, props) => {
        if (status !== "ready")
            return null;
        const sampled = data.exact && data.sampledEvents
            ? ` · ${data.sampledEvents.toLocaleString()}${data.periodless ? "" : copy.thisPeriod}`
            : "";
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [copy.recentEvents(data.eventCount), sampled] })),
        };
    },
});
const present = createPartFamily({
    displayName: "Usage",
    definition: usageParts,
    tops: ["Summary", "FundingRows", "MeterRows"],
});
const SummaryElement = present.part("summary", {
    tag: "div",
    displayName: "Summary",
    className: "app-card app-card--hero",
    use: ({ pending }, props) => ({
        state: { pending },
        children: props.children,
    }),
});
const SummaryInner = forwardRef(function SummaryInner({ plan, meters, summary, billingBasis, billPreview, periodStart, periodEnd, pending = false, headMeta, copy, ...rest }, ref) {
    const value = useMemo(() => {
        const view = usageSummaryView({
            plan,
            meters,
            summary,
            billingBasis,
            billPreview,
            periodStart,
            periodEnd,
        });
        return {
            copy: resolveUsageCopy(copy),
            rows: view.rows,
            periodless: view.periodless,
            pending,
            funding: view.funding,
            rateLimitText: view.rateLimitText,
            periodText: view.periodText,
            headMeta,
        };
    }, [
        plan,
        meters,
        summary,
        billingBasis,
        billPreview,
        periodStart,
        periodEnd,
        pending,
        headMeta,
        copy,
    ]);
    return (_jsx(present.Provider, { value: value, children: _jsx(SummaryElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a usage summary over usage you pass in: one row per meter
 * against the plan's included quota, money allowances from a bill preview,
 * the period and the plan's rate limit. Inside a contained-failure boundary
 * and the `usage_card` access check.
 */
const Summary = forwardRef(function Summary({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Usage", renderError: crashed, children: _jsx(PermissionGate, { component: "usage_card", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(SummaryInner, { ref: ref, ...rest }) }) }));
});
Summary.displayName = "Usage.Summary";
const SummaryHead = present.part("summary-head", {
    tag: "div",
    displayName: "SummaryHead",
    className: "app-card__headrow",
    use: (_summary, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(SummaryTitle, {}), _jsx(SummaryMeta, {})] })),
    }),
});
const SummaryTitle = present.part("summary-title", {
    tag: "div",
    displayName: "SummaryTitle",
    className: "app-card__eyebrow app-card__eyebrow--inline app-card__eyebrow--light",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
const SummaryMeta = present.part("summary-meta", {
    tag: "div",
    displayName: "SummaryMeta",
    className: "app-card__headmeta",
    use: ({ rateLimitText, periodText, headMeta }, props) => rateLimitText || periodText || headMeta || props.children
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(SummaryPeriod, {}), _jsx(RateLimit, {}), headMeta] })),
        }
        : null,
});
const SummaryPeriod = present.part("summary-period", {
    tag: "span",
    displayName: "SummaryPeriod",
    className: "app-tabnums app-card__period",
    use: ({ periodText }, props) => periodText ? { children: props.children ?? periodText } : null,
});
const RateLimit = present.part("rate-limit", {
    tag: "span",
    displayName: "RateLimit",
    className: "app-tabnums",
    use: ({ rateLimitText }, props) => rateLimitText ? { children: props.children ?? rateLimitText } : null,
});
const SummaryBody = present.part("summary-body", {
    tag: "div",
    displayName: "SummaryBody",
    className: "app-mt4",
    use: (_summary, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Funding, {}), _jsx(MetersLoading, {}), _jsx(Meters, {})] })),
    }),
});
/* ── Funding allowances ────────────────────────────────────────── */
const FundingElement = present.part("funding", {
    tag: "div",
    displayName: "Funding",
    className: "app-meterrows app-fundingrows",
    use: ({ funding, pending }, props) => !pending && funding.length > 0
        ? {
            children: props.children ??
                funding.map((line) => (_jsx(FundingRow, { lineKey: line.key }, line.key))),
        }
        : null,
});
const Funding = FundingElement;
const FundingRow = present.part("funding-row", {
    tag: "div",
    displayName: "FundingRow",
    className: "app-meterrow app-fundingrow",
    own: ["lineKey"],
    use: ({ funding }, props) => {
        const line = funding.find((item) => item.key === props.lineKey);
        if (!line)
            return null;
        return {
            state: { kind: line.kind },
            children: props.children ?? (_jsxs("div", { className: "app-meterrow__line", children: [_jsx("span", { className: "app-meterrow__label", children: line.label }), _jsx("span", { className: "app-meterrow__value", children: line.value })] })),
        };
    },
});
/** The top of a plan's funded allowances over a bill preview you pass in.
 *  Renders nothing when there is none. */
const FundingRows = forwardRef(function FundingRows({ preview, usageUnit, ...rest }, ref) {
    const value = useMemo(() => ({
        ...PRESENT_DEFAULTS,
        funding: fundingLines(preview, usageUnit),
    }), [preview, usageUnit]);
    return (_jsx(present.Provider, { value: value, children: _jsx(FundingElement, { ref: ref, ...rest }) }));
});
FundingRows.displayName = "Usage.FundingRows";
/* ── Meter rows ────────────────────────────────────────────────── */
const MetersLoading = present.part("meters-loading", {
    tag: "div",
    displayName: "MetersLoading",
    className: "fs-skeleton-group",
    use: ({ pending, rows, copy }, props) => pending && meterRowsLayout(rows).pendingRows.length === 0
        ? {
            props: {
                role: "status",
                "aria-label": copy.loadingUsage,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loadingUsage }), props.children ?? _jsx(FsSkeleton, { variant: "line" })] })),
        }
        : null,
});
const MetersElement = present.part("meters", {
    tag: "div",
    displayName: "Meters",
    className: "app-meterrows",
    use: ({ rows, pending, copy }, props) => {
        const layout = meterRowsLayout(rows);
        const renderRow = props.children;
        const each = (list) => list.map((row) => (_jsx(Fragment, { children: renderRow ? renderRow(row) : _jsx(Meter, { rowKey: row.key }) }, row.key)));
        if (pending) {
            if (layout.pendingRows.length === 0)
                return null;
            // The in-flight shape: the SAME rows and labels (they come from the
            // plan, already known) with skeletons where the values will land, so
            // nothing jumps when the usage read arrives.
            return {
                state: { pending: true },
                props: {
                    role: "status",
                    "aria-label": copy.loadingUsage,
                },
                children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loadingUsage }), each(layout.pendingRows)] })),
            };
        }
        if (rows.length === 0)
            return null;
        return {
            state: { pending: false },
            children: (_jsxs(_Fragment, { children: [each(layout.rows), _jsx(Breakdown, {})] })),
        };
    },
});
const Meters = MetersElement;
/** PRESENTATION defaults for a top that only shows one piece. */
const PRESENT_DEFAULTS = {
    copy: resolveUsageCopy(),
    rows: [],
    periodless: false,
    pending: false,
    funding: [],
    rateLimitText: null,
    periodText: null,
    headMeta: null,
};
/** The top of meter rows you pass in: no data loading, no access check.
 *  Renders nothing for an empty list. */
const MeterRows = forwardRef(function MeterRows({ rows, periodless = false, copy, ...rest }, ref) {
    const value = useMemo(() => ({
        ...PRESENT_DEFAULTS,
        copy: resolveUsageCopy(copy),
        rows,
        periodless,
    }), [rows, periodless, copy]);
    return (_jsx(present.Provider, { value: value, children: _jsx(Meters, { ref: ref, ...rest }) }));
});
MeterRows.displayName = "Usage.MeterRows";
const MeterRowContext = createContext(null);
function useMeterRow(summary, partName) {
    const key = useContext(MeterRowContext);
    if (key === null)
        throw rowConfigError(partName, "Meter");
    const row = summary.rows.find((item) => item.key === key);
    return row ? meterRowView(row) : null;
}
const Meter = present.part("meter", {
    tag: "div",
    displayName: "Meter",
    className: "app-meterrow",
    own: ["rowKey"],
    use: (summary, props) => {
        const row = summary.rows.find((item) => item.key === props.rowKey);
        if (!row)
            return null;
        const view = meterRowView(row);
        const { pending } = summary;
        return {
            state: {
                meter: row.key,
                quota: view.hasQuota,
                tone: view.hasQuota && !pending ? view.tone : null,
                pending,
            },
            children: (_jsx(MeterRowContext.Provider, { value: row.key, children: props.children ??
                    (pending ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-meterrow__line", children: [_jsx(MeterLabel, {}), _jsx(FsSkeleton, { variant: "line", className: "app-meterrow__value" })] }), view.hasQuota && (_jsx(FsSkeleton, { variant: "line", className: "fs-bar app-meterrow__bar" }))] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-meterrow__line", children: [_jsx(MeterLabel, {}), _jsx(MeterValue, {})] }), _jsx(MeterBar, {}), _jsx(MeterPct, {})] }))) })),
        };
    },
});
const MeterLabel = present.part("meter-label", {
    tag: "span",
    displayName: "MeterLabel",
    className: "app-meterrow__label",
    use: (summary, props) => {
        const view = useMeterRow(summary, "MeterLabel");
        return view && { children: props.children ?? view.row.label };
    },
});
const MeterValue = present.part("meter-value", {
    tag: "span",
    displayName: "MeterValue",
    className: "app-meterrow__value",
    use: (summary, props) => {
        const view = useMeterRow(summary, "MeterValue");
        // While usage loads there is no value to show, only a placeholder.
        if (!view || summary.pending)
            return null;
        return {
            children: props.children ?? usageRowValue(view, summary.periodless, summary.copy),
        };
    },
});
const MeterBar = present.part("meter-bar", {
    tag: "div",
    displayName: "MeterBar",
    className: "fs-bar app-meterrow__bar",
    use: (summary, props) => {
        const view = useMeterRow(summary, "MeterBar");
        if (!view?.hasQuota || summary.pending)
            return null;
        return {
            state: { tone: view.tone },
            children: props.children ?? (_jsx("div", { className: `fs-bar-fill fs-bar-fill--${view.tone}`, style: { "--fs-bar-pct": `${view.pct}%` } })),
        };
    },
});
const MeterPct = present.part("meter-pct", {
    tag: "div",
    displayName: "MeterPct",
    className: "app-meterrow__pct",
    use: (summary, props) => {
        const view = useMeterRow(summary, "MeterPct");
        if (!view?.hasQuota || summary.pending)
            return null;
        return { children: props.children ?? summary.copy.usedPct(view.pct) };
    },
});
const Breakdown = present.part("breakdown", {
    tag: "div",
    displayName: "Breakdown",
    className: "app-meterrow__breakdown fs-muted",
    use: ({ rows, pending }, props) => {
        if (pending)
            return null;
        const { breakdown } = meterRowsLayout(rows);
        return breakdown ? { children: props.children ?? breakdown } : null;
    },
});
const table = createPartFamily({
    displayName: "Usage",
    definition: usageParts,
    tops: ["Events"],
});
const EventsElement = table.part("events", {
    tag: "div",
    displayName: "Events",
    className: "app-usageevents",
    use: ({ pending, range }, props) => ({
        state: { pending, range },
        children: props.children,
    }),
});
const EventsInner = forwardRef(function EventsInner({ events, limit, ariaLabel, emptyState = null, showControls = false, range = "period", onRangeChange, periodStart, periodEnd, exportFilenamePrefix = "usage", pending = false, copy, ...rest }, ref) {
    const value = useMemo(() => {
        const rows = events ?? [];
        const resolved = resolveUsageCopy(copy);
        return {
            copy: resolved,
            events: rows,
            visible: typeof limit === "number" ? rows.slice(0, limit) : rows,
            ariaLabel: ariaLabel ?? resolved.eventsLabel,
            emptyState,
            showControls,
            range,
            onRangeChange,
            periodStart,
            periodEnd,
            exportFilenamePrefix,
            pending,
            pendingLines: Math.min(typeof limit === "number" ? limit : 5, 5),
        };
    }, [
        events,
        limit,
        ariaLabel,
        emptyState,
        showControls,
        range,
        onRangeChange,
        periodStart,
        periodEnd,
        exportFilenamePrefix,
        pending,
        copy,
    ]);
    return (_jsx(table.Provider, { value: value, children: _jsx(EventsElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a usage events table over events you pass in. Inside a
 * contained-failure boundary and the `usage_card` access check.
 */
const Events = forwardRef(function Events({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Usage events", renderError: crashed, children: _jsx(PermissionGate, { component: "usage_card", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(EventsInner, { ref: ref, ...rest }) }) }));
});
Events.displayName = "Usage.Events";
const EventsControls = table.part("events-controls", {
    tag: "div",
    displayName: "EventsControls",
    className: "app-usageevents__controls",
    use: ({ showControls }, props) => showControls
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RangeBar, {}), _jsx(ExportButton, {})] })),
        }
        : null,
});
const RangeBar = table.part("range-bar", {
    tag: "div",
    displayName: "RangeBar",
    className: "app-rangebar",
    use: (_events, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RangeLabel, {}), _jsx(RangeTabs, {})] })),
    }),
});
const RangeLabel = table.part("range-label", {
    tag: "span",
    displayName: "RangeLabel",
    className: "app-rangebar__label",
    use: ({ range, periodStart, periodEnd, copy }, props) => ({
        children: props.children ?? usageRangeLabel(range, periodStart, periodEnd, copy),
    }),
});
const RangeTabs = table.part("range-tabs", {
    tag: "div",
    displayName: "RangeTabs",
    className: "app-segment",
    use: ({ copy }, props) => ({
        // A set of toggle buttons, not tabs: there are no panels to switch, so
        // each is a plain button in a named group (WCAG 4.1.2, M4).
        props: { role: "group", "aria-label": copy.timeRange },
        children: props.children ??
            USAGE_TIME_RANGES.map((value) => _jsx(RangeTab, { value: value }, value)),
    }),
});
const RangeTab = table.part("range-tab", {
    tag: "button",
    displayName: "RangeTab",
    className: "app-segment__tab",
    own: ["value"],
    use: ({ range, onRangeChange, copy }, props) => {
        const isActive = props.value === range;
        return {
            state: { range: props.value, selected: isActive },
            className: isActive ? "app-segment__tab--active" : undefined,
            props: {
                type: "button",
                "aria-pressed": isActive,
                onClick: () => onRangeChange?.(props.value),
            },
            children: props.children ?? copy.ranges[props.value],
        };
    },
});
const ExportButton = table.part("export-button", {
    tag: "button",
    displayName: "ExportButton",
    className: "app-exportbtn",
    use: ({ events, exportFilenamePrefix, copy }, props) => ({
        state: { disabled: events.length === 0 },
        props: {
            type: "button",
            disabled: events.length === 0,
            onClick: () => {
                const date = new Date().toISOString().slice(0, 10);
                downloadCsv(usageToCsv([...events]), `${exportFilenamePrefix}-${date}.csv`);
            },
        },
        children: props.children ?? copy.exportCsv,
    }),
});
const EventsLoading = table.part("events-loading", {
    tag: "div",
    displayName: "EventsLoading",
    className: "fs-skeleton-group app-tablewrap app-usageevents__pending",
    use: ({ pending, events, pendingLines, copy }, props) => pending && events.length === 0
        ? {
            props: {
                role: "status",
                "aria-label": copy.loadingActivity,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loadingActivity }), props.children ??
                        Array.from({ length: pendingLines }, (_, i) => (_jsx(FsSkeleton, { variant: "line" }, i)))] })),
        }
        : null,
});
/**
 * Shows `children` (by default the top's `emptyState`) once the events have
 * loaded and there are none. Adds no element of its own.
 */
function EventsEmpty({ children }) {
    const { pending, events, emptyState } = table.useFamily("EventsEmpty");
    if (events.length > 0 || pending)
        return null;
    return _jsx(_Fragment, { children: children ?? emptyState });
}
EventsEmpty.displayName = "Usage.EventsEmpty";
const EventsTable = table.part("events-table", {
    tag: "div",
    displayName: "EventsTable",
    className: "app-tablewrap app-tablewrap--xl",
    use: ({ events, visible, ariaLabel, copy }, props) => {
        if (events.length === 0)
            return null;
        return {
            children: props.children ?? (_jsx("div", { className: "app-tablescroll", children: _jsxs("table", { className: "app-table", "aria-label": ariaLabel, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { className: "app-table__th app-table__th--wide", children: copy.columns.date }), _jsx("th", { className: "app-table__th app-table__th--wide", children: copy.columns.apiKey }), _jsx("th", { className: "app-table__th app-table__th--wide", children: copy.columns.operation }), _jsx("th", { className: "app-table__th app-table__th--wide", children: copy.columns.type }), _jsx("th", { className: "app-table__th app-table__th--wide app-table__th--right", children: copy.columns.status })] }) }), _jsx("tbody", { children: visible.map((item, i) => (_jsx(EventRow, { index: i }, item.id ?? `${item.timestamp ?? "ts"}-${i}`))) })] }) })),
        };
    },
});
const EventRowContext = createContext(null);
function useEventRow(events, partName) {
    const index = useContext(EventRowContext);
    if (index === null)
        throw rowConfigError(partName, "EventRow");
    return events.visible[index] ?? null;
}
const eventStatus = (item) => (item.status ?? "unknown").toLowerCase();
const EventRow = table.part("event-row", {
    tag: "tr",
    displayName: "EventRow",
    className: "app-table__row",
    own: ["index"],
    use: ({ visible }, props) => {
        const item = visible[props.index];
        if (!item)
            return null;
        return {
            state: { status: eventStatus(item) },
            children: (_jsx(EventRowContext.Provider, { value: props.index, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(EventDate, {}), _jsx(EventKey, {}), _jsx(EventOperation, {}), _jsx(EventType, {}), _jsx(EventStatus, {})] })) })),
        };
    },
});
const EventDate = table.part("event-date", {
    tag: "td",
    displayName: "EventDate",
    className: "app-table__td app-table__td--time",
    use: (events, props) => {
        const item = useEventRow(events, "EventDate");
        return (item && { children: props.children ?? formatEventTime(item.timestamp) });
    },
});
const EventKey = table.part("event-key", {
    tag: "td",
    displayName: "EventKey",
    className: "app-table__td app-table__td--ink",
    use: (events, props) => {
        const item = useEventRow(events, "EventKey");
        return item && { children: props.children ?? item.apiKeyPrefix ?? "—" };
    },
});
const EventOperation = table.part("event-operation", {
    tag: "td",
    displayName: "EventOperation",
    className: "app-table__td app-table__td--mono",
    use: (events, props) => {
        const item = useEventRow(events, "EventOperation");
        // The declared operation (method + path template) when the event has it:
        // one row per operation, not one per resource id. The concrete path stays
        // on the event and in the CSV export.
        return (item && {
            children: props.children ?? item.route ?? item.operation ?? "—",
        });
    },
});
const EventType = table.part("event-type", {
    tag: "td",
    displayName: "EventType",
    className: "app-table__td",
    use: (events, props) => {
        const item = useEventRow(events, "EventType");
        return (item && {
            children: props.children ?? (_jsxs("span", { className: "app-pill app-pill--info", children: [_jsx("span", { className: "app-pill__dot" }), item.type ?? "api"] })),
        });
    },
});
const EventStatus = table.part("event-status", {
    tag: "td",
    displayName: "EventStatus",
    className: "app-table__td app-table__td--right",
    use: (events, props) => {
        const item = useEventRow(events, "EventStatus");
        if (!item)
            return null;
        const status = eventStatus(item);
        return {
            state: { status },
            children: props.children ?? (_jsx("span", { className: `app-badge ${status === "success" ? "app-badge--success" : "app-badge--error"}`, children: status === "success" || !item.statusCode
                    ? status
                    : `${status} ${item.statusCode}` })),
        };
    },
});
/**
 * The usage surfaces as parts you arrange yourself, under one of four tops:
 *
 * - `Usage.Root` — the live usage card: reads usage itself (`Head`, `Title`,
 *   `ApproximateBadge`, `Loading`, `Error`, `Empty`, `Body`, `Period`,
 *   `Rows`, `Row`, `RowLabel`, `RowValue`, `RowBar`, `RowPct`, `EventCount`).
 * - `Usage.Summary` — a usage summary over usage you pass in (`SummaryHead`,
 *   `SummaryTitle`, `SummaryMeta`, `SummaryPeriod`, `RateLimit`,
 *   `SummaryBody`, `Funding`, `FundingRow`, `MetersLoading`, `Meters`,
 *   `Meter`, `MeterLabel`, `MeterValue`, `MeterBar`, `MeterPct`, `Breakdown`).
 * - `Usage.MeterRows` / `Usage.FundingRows` — just the meter rows or the
 *   money allowances, over data you pass in.
 * - `Usage.Events` — a usage events table over events you pass in
 *   (`EventsControls`, `RangeBar`, `RangeLabel`, `RangeTabs`, `RangeTab`,
 *   `ExportButton`, `EventsLoading`, `EventsEmpty`, `EventsTable`,
 *   `EventRow`, `EventDate`, `EventKey`, `EventOperation`, `EventType`,
 *   `EventStatus`).
 *
 * Leave a part out and that piece is simply absent. Every part takes
 * `className`, DOM props, a ref and `render` (an element, or `(props, state)
 * => node`) to swap its element, and always carries `data-slot="usage-<part>"`
 * plus its state as `data-*` attributes. `Rows` and `EventsEmpty` add no
 * element. `<UsageCard>`, `<FsUsageSummary>`, `<MeterUsageRows>` and
 * `<FsUsageEvents>` are arrangements of these parts.
 *
 * @category Usage
 * @example A usage card with custom rows
 * ```tsx
 * import { Usage } from "@farthershore/farthershore-js/components";
 *
 * export function CompactUsage() {
 *   return (
 *     <Usage.Root>
 *       <Usage.Head />
 *       <Usage.Loading />
 *       <Usage.Error />
 *       <Usage.Empty />
 *       <Usage.Body>
 *         <Usage.Rows>
 *           {(row) => (
 *             <Usage.Row rowKey={row.key}>
 *               <Usage.RowLabel />: <Usage.RowValue />
 *             </Usage.Row>
 *           )}
 *         </Usage.Rows>
 *       </Usage.Body>
 *     </Usage.Root>
 *   );
 * }
 * ```
 */
export const Usage = {
    Root,
    Head,
    Title,
    ApproximateBadge,
    Loading,
    Error: ErrorPart,
    Empty,
    Body,
    Period,
    Rows,
    Row,
    RowLabel,
    RowValue,
    RowBar,
    RowPct,
    EventCount,
    Summary,
    SummaryHead,
    SummaryTitle,
    SummaryMeta,
    SummaryPeriod,
    RateLimit,
    SummaryBody,
    Funding,
    FundingRows,
    FundingRow,
    MetersLoading,
    Meters,
    MeterRows,
    Meter,
    MeterLabel,
    MeterValue,
    MeterBar,
    MeterPct,
    Breakdown,
    Events,
    EventsControls,
    RangeBar,
    RangeLabel,
    RangeTabs,
    RangeTab,
    ExportButton,
    EventsLoading,
    EventsEmpty,
    EventsTable,
    EventRow,
    EventDate,
    EventKey,
    EventOperation,
    EventType,
    EventStatus,
};
