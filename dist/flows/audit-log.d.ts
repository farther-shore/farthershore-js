import type { FartherShoreClient } from "../client.js";
import type { AuditLogEntry } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the audit log flow offers. */
export declare const auditLogActions: Readonly<{
    readonly setFilter: {
        readonly input: {
            readonly action: {
                readonly type: "string";
                readonly description: "Only entries for this action, e.g. key.create.";
            };
            readonly actorUserId: {
                readonly type: "string";
                readonly description: "Only entries made by this user id.";
            };
            readonly decision: {
                readonly type: "string";
                readonly description: "ALL, ALLOW or DENY. Omitted leaves it as it is.";
            };
        };
        readonly label: "Filter";
    };
    readonly loadMore: {
        readonly label: "Load older";
    };
    readonly exportCsv: {
        readonly label: "Export CSV";
    };
}>;
export type AuditLogAction = ActionName<typeof auditLogActions>;
/** Every `AuditLog.*` part and the state attributes it emits. */
export declare const auditLogParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly title: readonly [];
    readonly "export-button": readonly ["disabled"];
    readonly filters: readonly [];
    readonly "action-filter": readonly [];
    readonly "actor-filter": readonly [];
    readonly "decision-filter": readonly ["decision"];
    readonly "decision-chip": readonly ["checked", "decision"];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly table: readonly [];
    readonly row: readonly ["decision"];
    readonly "time-cell": readonly [];
    readonly "actor-cell": readonly [];
    readonly "action-cell": readonly [];
    readonly "decision-cell": readonly [];
    readonly "matched-role-cell": readonly [];
    readonly more: readonly [];
    readonly "load-more-button": readonly ["disabled", "pending"];
    readonly end: readonly [];
    readonly empty: readonly [];
}>;
/** Stable codes for this flow's failures. */
export type AuditLogErrorCode = "load_failed";
/** Every string the audit log shows. Override any of them through `copy` on
 *  `<AuditLog.Root>` or `useAuditLogFlow({ copy })`. */
export interface AuditLogCopy {
    title: string;
    exportCsv: string;
    actionFilter: string;
    actionPlaceholder: string;
    actorFilter: string;
    actorPlaceholder: string;
    decisionFilter: string;
    decisionGroup: string;
    /** The label of each decision chip. */
    decisionLabel: (decision: AuditLogDecisionFilter) => string;
    loading: string;
    caption: string;
    timeColumn: string;
    actorColumn: string;
    actionColumn: string;
    decisionColumn: string;
    matchedRoleColumn: string;
    none: string;
    loadMore: string;
    loadingMore: string;
    end: string;
    empty: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<AuditLogErrorCode, string>>;
}
export declare const auditLogCopy: AuditLogCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveAuditLogCopy(overrides?: Partial<AuditLogCopy>): AuditLogCopy;
/** The role the decision matched, from the entry's payload (the wire carries
 *  it in `payloadJson`, not as a first-class column). */
export declare function auditMatchedRole(entry: AuditLogEntry): string | null;
/**
 * Who did it, in the visitor's terms, for the table and the CSV alike: a
 * person reads as their name; an API key as its name and prefix; an access
 * token as its last four characters. Without a resolved handle a teammate
 * keeps the user id the Actor filter accepts, a credential still reads as its
 * kind, a business-side person reads as the business, and the platform's own
 * services read as an automated platform action — never an internal id.
 */
export declare function auditActorLabel(entry: AuditLogEntry): string;
/** The CSV of these entries (cells guarded against formula injection). */
export declare function auditLogCsv(entries: readonly AuditLogEntry[]): string;
export type AuditLogDecisionFilter = "ALL" | "ALLOW" | "DENY";
/** The decision chips, in order. */
export declare const AUDIT_LOG_DECISIONS: readonly AuditLogDecisionFilter[];
/** One entry, with what the table shows worked out. */
export interface AuditLogRowEntry extends AuditLogEntry {
    /** `createdAt` in the viewer's locale, or as sent when it is not a date. */
    readonly displayTime: string;
    readonly actorLabel: string;
    readonly matchedRole: string | null;
}
export interface AuditLogData {
    /** Every entry loaded so far, oldest pages last, each once. */
    readonly entries: readonly AuditLogRowEntry[];
    /** `loadMore()` would fetch more. True until a page reports no next one. */
    readonly hasMore: boolean;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), `loading` (the first page of the current filters),
 * `loadingMore` (an older page), `error` (the last read failed), `ready`.
 */
export type AuditLogStatus = "closed" | "loading" | "loadingMore" | "error" | "ready";
export interface AuditLogSnapshot extends FlowSnapshot<AuditLogStatus, AuditLogData, AuditLogAction> {
    /** The filters as typed. The read uses them trimmed; blank means any. */
    readonly filters: {
        readonly action: string;
        readonly actorUserId: string;
        readonly decision: AuditLogDecisionFilter;
    };
    /** An older page is being read. */
    readonly loadingMore: boolean;
}
/** What the host decides for the flow. */
export interface AuditLogFlowOptions {
    /** Read another organization's log without changing the selected one.
     *  `null` reads the customer's default subscription; omit it to use the
     *  flow's own organization. */
    requestOrganizationId?: string | null;
}
export type AuditLogFlow = Flow<AuditLogSnapshot, typeof auditLogActions> & {
    /** Replace the host's options. Changing the organization reads again from
     *  the first page. */
    setOptions(options: AuditLogFlowOptions): void;
};
export interface CreateAuditLogFlowOptions extends AuditLogFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/** Test seam: where an export goes. Defaults to a browser download. */
export interface AuditLogFlowInternals {
    download?: (csv: string, filename: string) => void;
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
export declare function createAuditLogFlow(options: CreateAuditLogFlowOptions, internals?: AuditLogFlowInternals): AuditLogFlow;
