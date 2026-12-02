"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// AuditLog.* — the audit log as named parts over one flow.
//
//   <AuditLog.Root>
//     <AuditLog.Title />
//     <AuditLog.ExportButton />
//     <AuditLog.Filters />
//     <AuditLog.Loading />
//     <AuditLog.Error />
//     <AuditLog.Table>{(entry) => <AuditLog.Row entryId={entry.id} />}</AuditLog.Table>
//     <AuditLog.More />
//     <AuditLog.Empty />
//   </AuditLog.Root>
//
// Each part shows itself only when it applies (`Loading` during the first
// page, `Table` and `More` once there are entries, `Empty` when none match),
// so an arrangement lists them all and never branches. `<AuditLogTable>` is
// exactly such an arrangement. HEADLESS: stable `.fs-*` classes, `data-slot`
// and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, useId, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { AUDIT_LOG_DECISIONS, auditLogParts, } from "../../flows/audit-log.js";
import { useAuditLogFlow, } from "../../react/use-audit-log-flow.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "AuditLog",
    definition: auditLogParts,
});
const { part } = family;
const errorText = (log) => log.error
    ? (log.copy.errors[log.error.code] ??
        log.error.message)
    : null;
/** Entries are on screen: not loading the first page, no failed read. */
const listed = (log) => !log.loading && !log.error && log.data.entries.length > 0;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (log, props) => ({
        state: { status: log.status, access: log.access },
        props: {},
        children: props.children,
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, organizationId, ...rest }, ref) {
    const log = useAuditLogFlow({
        flow,
        copy,
        ...(organizationId !== undefined ? { organizationId } : {}),
    });
    // The audit log never asks for a plan, so its flow is never at `noPlan`;
    // `denied` only while the access setting is still loading or refuses.
    if (log.access === "denied" || log.access === "noPlan")
        return null;
    return (_jsx(family.Provider, { value: log, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of an `AuditLog` arrangement. It runs the audit log flow (or takes
 * one) and provides it to every part below. It also carries the two outer
 * guards of the managed table — a contained notice if a part throws, and the
 * `audit_log` access check. Each can be replaced (`crashed`, `denied`); none
 * can be removed.
 */
const Root = forwardRef(function Root({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Audit log", renderError: crashed, children: _jsx(PermissionGate, { component: "audit_log", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(RootInner, { ref: ref, ...rest }) }) }));
});
Root.displayName = "AuditLog.Root";
/* ── Head ──────────────────────────────────────────────────────── */
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
const ExportButton = part("export-button", {
    tag: "button",
    displayName: "ExportButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: ({ can, data, actions, copy }, props) => {
        const disabled = !can.exportCsv || data.entries.length === 0;
        return {
            state: { disabled },
            props: {
                disabled,
                onClick: () => void actions.exportCsv(),
            },
            children: props.children ?? copy.exportCsv,
        };
    },
});
/* ── Filters ───────────────────────────────────────────────────── */
const Filters = part("filters", {
    tag: "div",
    displayName: "Filters",
    className: "fs-audit__filters",
    use: (_log, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ActionFilter, {}), _jsx(ActorFilter, {}), _jsx(DecisionFilter, {})] })),
    }),
});
const ActionFilter = part("action-filter", {
    tag: "div",
    displayName: "ActionFilter",
    className: "fs-audit__filter",
    use: ({ filters, actions, copy }, props) => {
        const id = useId();
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { htmlFor: id, className: "fs-label", children: copy.actionFilter }), _jsx("input", { id: id, type: "text", className: "fs-input", placeholder: copy.actionPlaceholder, value: filters.action, onChange: (event) => void actions.setFilter({ action: event.target.value }) })] })),
        };
    },
});
const ActorFilter = part("actor-filter", {
    tag: "div",
    displayName: "ActorFilter",
    className: "fs-audit__filter",
    use: ({ filters, actions, copy }, props) => {
        const id = useId();
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { htmlFor: id, className: "fs-label", children: copy.actorFilter }), _jsx("input", { id: id, type: "text", className: "fs-input", placeholder: copy.actorPlaceholder, value: filters.actorUserId, onChange: (event) => void actions.setFilter({ actorUserId: event.target.value }) })] })),
        };
    },
});
const DecisionFilter = part("decision-filter", {
    tag: "div",
    displayName: "DecisionFilter",
    className: "fs-audit__filter",
    use: ({ filters, copy }, props) => ({
        state: { decision: filters.decision },
        props: {
            // Toggle buttons in a named group: a radiogroup promises arrow keys
            // (WCAG 4.1.2, 2.1.1, M5).
            role: "group",
            "aria-label": copy.decisionGroup,
        },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-label", "aria-hidden": "true", children: copy.decisionFilter }), _jsx("div", { className: "fs-audit__chips", children: AUDIT_LOG_DECISIONS.map((decision) => (_jsx(DecisionChip, { decision: decision }, decision))) })] })),
    }),
});
const DecisionChip = part("decision-chip", {
    tag: "button",
    displayName: "DecisionChip",
    className: "fs-tag",
    own: ["decision"],
    use: ({ filters, actions, copy }, props) => {
        const checked = filters.decision === props.decision;
        return {
            state: { checked, decision: props.decision },
            props: {
                "aria-pressed": checked,
                onClick: () => void actions.setFilter({ decision: props.decision }),
            },
            className: `${checked ? "fs-tag--info" : "fs-tag--muted"} fs-audit__chip`,
            children: props.children ?? copy.decisionLabel(props.decision),
        };
    },
});
/* ── States ────────────────────────────────────────────────────── */
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: ({ loading, copy }, props) => loading
        ? {
            props: {
                role: "status",
                "aria-label": copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: (log, props) => !log.loading && log.error
        ? {
            state: { code: log.error.code },
            children: props.children ?? errorText(log),
        }
        : null,
});
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: (log, props) => !log.loading && !log.error && log.data.entries.length === 0
        ? { children: props.children ?? log.copy.empty }
        : null,
});
const TableElement = part("table", {
    tag: "table",
    displayName: "Table",
    className: "fs-table fs-audit__table",
    use: (log, props) => {
        if (!listed(log))
            return null;
        const renderEntry = props.children;
        const { copy } = log;
        return {
            children: (_jsxs(_Fragment, { children: [_jsx("caption", { className: "fs-sr-only", children: copy.caption }), _jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: copy.timeColumn }), _jsx("th", { scope: "col", children: copy.actorColumn }), _jsx("th", { scope: "col", children: copy.actionColumn }), _jsx("th", { scope: "col", children: copy.decisionColumn }), _jsx("th", { scope: "col", children: copy.matchedRoleColumn })] }) }), _jsx("tbody", { children: log.data.entries.map((entry) => (_jsx(Fragment, { children: renderEntry ? renderEntry(entry) : _jsx(Row, { entryId: entry.id }) }, entry.id))) })] })),
        };
    },
});
const Table = TableElement;
const RowContext = createContext(null);
/** The entry of the surrounding `<AuditLog.Row>`, for a cell part. */
function useRowEntry(log, partName) {
    const entryId = useContext(RowContext);
    if (entryId === null) {
        throw new FartherShoreConfigError(`<AuditLog.${partName}> must be used inside <AuditLog.Row>.`);
    }
    return log.data.entries.find((entry) => entry.id === entryId) ?? null;
}
const Row = part("row", {
    tag: "tr",
    displayName: "Row",
    own: ["entryId"],
    use: (log, props) => {
        const entry = log.data.entries.find((e) => e.id === props.entryId);
        if (!entry)
            return null;
        return {
            state: { decision: entry.decision ?? null },
            children: (_jsx(RowContext.Provider, { value: entry.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(TimeCell, {}), _jsx(ActorCell, {}), _jsx(ActionCell, {}), _jsx(DecisionCell, {}), _jsx(MatchedRoleCell, {})] })) })),
        };
    },
});
const TimeCell = part("time-cell", {
    tag: "td",
    displayName: "TimeCell",
    use: (log, props) => {
        const entry = useRowEntry(log, "TimeCell");
        return entry && { children: props.children ?? entry.displayTime };
    },
});
const ActorCell = part("actor-cell", {
    tag: "td",
    displayName: "ActorCell",
    use: (log, props) => {
        const entry = useRowEntry(log, "ActorCell");
        return entry && { children: props.children ?? entry.actorLabel };
    },
});
const ActionCell = part("action-cell", {
    tag: "td",
    displayName: "ActionCell",
    use: (log, props) => {
        const entry = useRowEntry(log, "ActionCell");
        return entry && { children: props.children ?? entry.action };
    },
});
const DecisionCell = part("decision-cell", {
    tag: "td",
    displayName: "DecisionCell",
    use: (log, props) => {
        const entry = useRowEntry(log, "DecisionCell");
        return (entry && {
            children: props.children ??
                (entry.decision ? (_jsx("span", { className: entry.decision === "ALLOW"
                        ? "fs-tag fs-tag--ok"
                        : "fs-tag fs-tag--err", children: entry.decision })) : (_jsx("span", { className: "fs-muted", children: log.copy.none }))),
        });
    },
});
const MatchedRoleCell = part("matched-role-cell", {
    tag: "td",
    displayName: "MatchedRoleCell",
    use: (log, props) => {
        const entry = useRowEntry(log, "MatchedRoleCell");
        return (entry && {
            children: props.children ?? entry.matchedRole ?? log.copy.none,
        });
    },
});
/* ── Paging ────────────────────────────────────────────────────── */
const More = part("more", {
    tag: "div",
    displayName: "More",
    className: "fs-card__actions",
    use: (log, props) => listed(log)
        ? {
            props: { "aria-live": "polite" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(LoadMoreButton, {}), _jsx(End, {})] })),
        }
        : null,
});
const LoadMoreButton = part("load-more-button", {
    tag: "button",
    displayName: "LoadMoreButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: ({ data, can, loadingMore, actions, copy }, props) => {
        if (!data.hasMore)
            return null;
        const disabled = loadingMore || !can.loadMore;
        return {
            state: { disabled, pending: loadingMore },
            props: {
                disabled,
                onClick: () => void actions.loadMore(),
            },
            children: props.children ?? (loadingMore ? copy.loadingMore : copy.loadMore),
        };
    },
});
const End = part("end", {
    tag: "span",
    displayName: "End",
    className: "fs-muted",
    use: ({ data, copy }, props) => data.hasMore ? null : { children: props.children ?? copy.end },
});
/**
 * The audit log as parts you arrange yourself. Put any of them under
 * `AuditLog.Root`; leave one out and that piece is simply absent. Every part
 * takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="audit-log-<part>"` plus its state as `data-*` attributes.
 *
 * `<AuditLogTable>` is itself an arrangement of these parts.
 *
 * @category Access
 * @example Denied requests, no filters
 * ```tsx
 * import { AuditLog } from "@farthershore/farthershore-js/components";
 *
 * export function RecentActivity() {
 *   return (
 *     <AuditLog.Root>
 *       <AuditLog.Title>Recent activity</AuditLog.Title>
 *       <AuditLog.Loading />
 *       <AuditLog.Error />
 *       <AuditLog.Table />
 *       <AuditLog.More />
 *       <AuditLog.Empty />
 *     </AuditLog.Root>
 *   );
 * }
 * ```
 */
export const AuditLog = {
    Root,
    Title,
    ExportButton,
    Filters,
    ActionFilter,
    ActorFilter,
    DecisionFilter,
    DecisionChip,
    Loading,
    Error: ErrorPart,
    Table,
    Row,
    TimeCell,
    ActorCell,
    ActionCell,
    DecisionCell,
    MatchedRoleCell,
    More,
    LoadMoreButton,
    End,
    Empty,
};
