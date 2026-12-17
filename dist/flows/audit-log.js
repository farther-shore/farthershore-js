// The audit log flow: the customer's audit entries, filtered and paged, with
// no markup.
//
// Covers the three filters (action, actor, decision), loading older entries
// (each page is APPENDED, an entry already shown is not repeated), and
// exporting the loaded entries as CSV. A filter change starts again from the
// first page; a read that a later one replaced is dropped. Reading the log
// changes nothing, so every action only needs the flow to be open: what the
// viewer may see is decided by the `audit_log` access setting before the flow
// opens.
import { onReadChanged } from "./kit/resource-signal.js";
import { downloadCsv, rowsToCsv } from "../csv.js";
import { toPublicMessage } from "../errors/index.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the audit log flow offers. */
export const auditLogActions = defineActions({
    setFilter: {
        input: {
            action: {
                type: "string",
                description: "Only entries for this action, e.g. key.create.",
            },
            actorUserId: {
                type: "string",
                description: "Only entries made by this user id.",
            },
            decision: {
                type: "string",
                description: "ALL, ALLOW or DENY. Omitted leaves it as it is.",
            },
        },
        label: "Filter",
    },
    loadMore: { label: "Load older" },
    exportCsv: { label: "Export CSV" },
});
/** Nothing here changes the platform: each action needs only an open flow. */
const ACTION_PERMISSIONS = {
    setFilter: "always",
    loadMore: "always",
    exportCsv: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `AuditLog.*` part and the state attributes it emits. */
export const auditLogParts = defineParts("audit-log", {
    root: ["status", "access"],
    title: [],
    "export-button": ["disabled"],
    filters: [],
    "action-filter": [],
    "actor-filter": [],
    "decision-filter": ["decision"],
    "decision-chip": ["checked", "decision"],
    loading: [],
    error: ["code"],
    table: [],
    row: ["decision"],
    "time-cell": [],
    "actor-cell": [],
    "action-cell": [],
    "decision-cell": [],
    "matched-role-cell": [],
    more: [],
    "load-more-button": ["disabled", "pending"],
    end: [],
    empty: [],
});
export const auditLogCopy = Object.freeze({
    title: "Audit log",
    exportCsv: "Export CSV",
    actionFilter: "Action",
    actionPlaceholder: "e.g. key.create",
    actorFilter: "Actor",
    actorPlaceholder: "user id",
    decisionFilter: "Decision",
    decisionGroup: "Filter by decision",
    decisionLabel: (decision) => decision === "ALL" ? "All" : decision,
    loading: "Loading",
    caption: "Audit log entries",
    timeColumn: "Time",
    actorColumn: "Actor",
    actionColumn: "Action",
    decisionColumn: "Decision",
    matchedRoleColumn: "Matched role",
    none: "—",
    loadMore: "Load older",
    loadingMore: "Loading…",
    end: "No more entries.",
    empty: "No audit entries match these filters.",
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    load_failed: "We couldn't load the audit log. Please try again.",
};
/** Merge copy overrides onto the defaults. */
export function resolveAuditLogCopy(overrides) {
    if (!overrides)
        return auditLogCopy;
    return {
        ...auditLogCopy,
        ...overrides,
        errors: { ...auditLogCopy.errors, ...overrides.errors },
    };
}
/* ── Entries in the viewer's terms ─────────────────────────────── */
/** The role the decision matched, from the entry's payload (the wire carries
 *  it in `payloadJson`, not as a first-class column). */
export function auditMatchedRole(entry) {
    const payload = entry.payloadJson ?? {};
    return typeof payload.matchedRole === "string" ? payload.matchedRole : null;
}
/** A gateway row whose actor is the API key that made the request. */
function isGatewayCredentialRow(entry) {
    const payload = entry.payloadJson ?? {};
    return payload.source === "gateway";
}
/**
 * Who did it, in the visitor's terms, for the table and the CSV alike: a
 * person reads as their name; an API key as its name and prefix; an access
 * token as its last four characters. Without a resolved handle a teammate
 * keeps the user id the Actor filter accepts, a credential still reads as its
 * kind, a business-side person reads as the business, and the platform's own
 * services read as an automated platform action — never an internal id.
 */
export function auditActorLabel(entry) {
    if (entry.actorName)
        return entry.actorName;
    const credential = entry.actorCredential;
    if (credential?.kind === "api_key") {
        return credential.name
            ? `API key "${credential.name}" (${credential.keyPrefix}…)`
            : `API key ${credential.keyPrefix}…`;
    }
    if (credential?.kind === "maker_token") {
        return credential.lastFour
            ? `Access token ••••${credential.lastFour}`
            : "Access token";
    }
    const type = entry.actorType ?? null;
    if (isGatewayCredentialRow(entry)) {
        return entry.actorUserId === "anonymous"
            ? "Unauthenticated request"
            : "API key";
    }
    if (type === "maker")
        return "Access token";
    if (type === null || type === "subscriber")
        return entry.actorUserId || "—";
    if (type === "builder")
        return "Business team";
    return "Automated platform action";
}
function formatTime(iso) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}
const CSV_HEADER = ["time", "actor", "action", "decision", "matched_role"];
/** The CSV of these entries (cells guarded against formula injection). */
export function auditLogCsv(entries) {
    return rowsToCsv(CSV_HEADER, entries.map((entry) => [
        entry.createdAt,
        auditActorLabel(entry),
        entry.action,
        entry.decision ?? "",
        auditMatchedRole(entry) ?? "",
    ]));
}
/** The decision chips, in order. */
export const AUDIT_LOG_DECISIONS = Object.freeze(["ALL", "ALLOW", "DENY"]);
const initial = () => ({
    action: "",
    actorUserId: "",
    decision: "ALL",
    pages: [],
    loading: true,
    loadingMore: false,
    error: null,
});
function entries(pages) {
    const byId = new Map();
    for (const page of pages)
        for (const item of page.items)
            if (!byId.has(item.id))
                byId.set(item.id, item);
    return [...byId.values()];
}
function lastCursor(pages) {
    return pages.length ? (pages[pages.length - 1]?.nextCursor ?? null) : null;
}
const isDecision = (value) => value === "ALL" || value === "ALLOW" || value === "DENY";
function derive(state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    const exhausted = state.pages.length > 0 && lastCursor(state.pages) === null;
    const status = !open
        ? "closed"
        : state.loading
            ? "loading"
            : state.loadingMore
                ? "loadingMore"
                : state.error
                    ? "error"
                    : "ready";
    return {
        status,
        data: {
            entries: open
                ? entries(state.pages).map((entry) => ({
                    ...entry,
                    displayTime: formatTime(entry.createdAt),
                    actorLabel: auditActorLabel(entry),
                    matchedRole: auditMatchedRole(entry),
                }))
                : [],
            hasMore: open && !exhausted,
        },
        loading: open ? state.loading : unsettled,
        loadingMore: open && state.loadingMore,
        error: open ? state.error : null,
        pending: null,
        confirming: null,
        errors: { action: null, fields: {} },
        can: resolveCan(view.access, ACTION_PERMISSIONS),
        access: view.level,
        filters: {
            action: open ? state.action : "",
            actorUserId: open ? state.actorUserId : "",
            decision: open ? state.decision : "ALL",
        },
    };
}
/** The read the filters ask for: trimmed, blank meaning any. */
function query(state) {
    return {
        action: state.action.trim() || undefined,
        actorUserId: state.actorUserId.trim() || undefined,
        decision: state.decision === "ALL" ? undefined : state.decision,
    };
}
/**
 * Create the audit log flow for one client and scope.
 *
 * ```ts
 * const flow = createAuditLogFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.setFilter({ decision: "DENY" });
 * await flow.actions.loadMore();
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useAuditLogFlow()`.
 */
export function createAuditLogFlow(options, internals = {}) {
    const { fs } = options;
    const download = internals.download ?? downloadCsv;
    let requestOrganizationId = options.requestOrganizationId;
    /** One read for both the first page and an older one: a later read of
     *  either kind replaces an earlier one. */
    const fetchPage = (rt, cursor) => {
        const append = cursor !== undefined;
        rt.update(append
            ? { loadingMore: true, error: null }
            : { loading: true, error: null });
        const filters = query(rt.state());
        return rt.read("page", (signal) => fs.auditLogs.list({
            ...filters,
            organizationId: requestOrganizationId,
            cursor,
            signal,
        }), (page) => ({
            pages: append ? [...rt.state().pages, page] : [page],
            loading: false,
            loadingMore: false,
        }), (error) => ({
            loading: false,
            loadingMore: false,
            error: {
                code: "load_failed",
                message: toPublicMessage(error, ERROR_FALLBACK.load_failed),
            },
        }));
    };
    /** The filters (or organization) changed: start again from page one. */
    const restart = (rt) => {
        rt.update({ pages: [] });
        if (rt.isActive())
            void fetchPage(rt, undefined);
    };
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        load(runtime) {
            runtime.update({ pages: [] });
            void fetchPage(runtime, undefined);
        },
        // What is read is one organization's: under another it is dropped and
        // read again, and an answer still on its way is never shown.
        scope: () => clientScope(fs),
    });
    const stop = onReadChanged(fs.context, "auditLogs", () => {
        if (rt.isActive())
            restart(rt);
    });
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        return null;
    }
    const actions = {
        async setFilter(next = {}) {
            const refused = refuse("setFilter");
            if (refused)
                return refused;
            if (next.decision !== undefined && !isDecision(next.decision))
                return failed(FLOW_ERRORS.notApplicable);
            const before = JSON.stringify(query(rt.state()));
            rt.update({
                ...(next.action !== undefined ? { action: next.action } : {}),
                ...(next.actorUserId !== undefined
                    ? { actorUserId: next.actorUserId }
                    : {}),
                ...(next.decision !== undefined
                    ? { decision: next.decision }
                    : {}),
            });
            // Only a change in what is read starts over (a trailing space does not).
            if (JSON.stringify(query(rt.state())) !== before)
                restart(rt);
            return succeeded;
        },
        async loadMore() {
            const refused = refuse("loadMore");
            if (refused)
                return refused;
            const state = rt.state();
            const cursor = lastCursor(state.pages);
            if (state.loading || state.loadingMore || cursor === null)
                return failed(FLOW_ERRORS.notApplicable);
            await fetchPage(rt, cursor);
            const error = rt.state().error;
            return error && rt.view().open ? failed(error) : succeeded;
        },
        async exportCsv() {
            const refused = refuse("exportCsv");
            if (refused)
                return refused;
            const loaded = rt.getSnapshot().data.entries;
            if (loaded.length === 0)
                return failed(FLOW_ERRORS.notApplicable);
            download(auditLogCsv(loaded), `audit-log-${new Date().toISOString().slice(0, 10)}.csv`);
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        setOptions(next) {
            if (Object.is(next.requestOrganizationId, requestOrganizationId))
                return;
            requestOrganizationId = next.requestOrganizationId;
            restart(rt);
        },
        dispose() {
            stop();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
