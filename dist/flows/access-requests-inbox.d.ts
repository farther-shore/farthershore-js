import type { FartherShoreClient } from "../client.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the access requests inbox offers. */
export declare const accessRequestsInboxActions: Readonly<{
    readonly approve: {
        readonly input: {
            readonly requestId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The pending request's id.";
            };
        };
        readonly label: "Approve";
    };
    readonly deny: {
        readonly input: {
            readonly requestId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The pending request's id.";
            };
        };
        readonly label: "Deny";
        readonly destructive: true;
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type AccessRequestsInboxAction = ActionName<typeof accessRequestsInboxActions>;
/** Every `AccessRequests.*` part and the state attributes it emits. */
export declare const accessRequestsInboxParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly "load-error": readonly ["code"];
    readonly header: readonly [];
    readonly title: readonly [];
    readonly "action-error": readonly ["code"];
    readonly empty: readonly [];
    readonly list: readonly [];
    readonly request: readonly ["pending"];
    readonly "request-summary": readonly [];
    readonly "request-actions": readonly [];
    readonly "approve-button": readonly ["disabled", "pending"];
    readonly "deny-button": readonly ["disabled", "pending", "destructive"];
}>;
/** Stable codes for this flow's failures. */
export type AccessRequestsInboxErrorCode = "load_failed" | "resolve_failed";
/** Every string the inbox shows. Override any of them through `copy` on
 *  `<AccessRequests.Root>` or `useAccessRequestsInboxFlow({ copy })`. */
export interface AccessRequestsInboxCopy {
    title: string;
    empty: string;
    /** The word between who asked and what they asked for. */
    wants: string;
    approve: string;
    deny: string;
    loadError: string;
    errors: Partial<Record<AccessRequestsInboxErrorCode, string>>;
}
export declare const accessRequestsInboxCopy: AccessRequestsInboxCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveAccessRequestsInboxCopy(overrides?: Partial<AccessRequestsInboxCopy>): AccessRequestsInboxCopy;
/** One pending request. */
export interface PendingAccessRequest {
    readonly id: string;
    /** Who asked: their user id. */
    readonly requestedBy: string;
    /** Who asked, for people: their name, else their email, else a short id. */
    readonly requesterLabel: string;
    /** Their email, when known. */
    readonly requesterEmail: string | null;
    readonly permission: string;
    readonly note: string | null;
}
export interface AccessRequestsInboxData {
    /** The requests still waiting for a decision. */
    readonly pending: readonly PendingAccessRequest[];
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), `hidden` (not offered, the business does not use
 * roles, or the platform refused the list), `loading`, `error` (the list
 * could not be read), `resolving` (an approve or deny in flight), `ready`.
 */
export type AccessRequestsInboxStatus = "closed" | "hidden" | "loading" | "error" | "resolving" | "ready";
export type AccessRequestsInboxSnapshot = FlowSnapshot<AccessRequestsInboxStatus, AccessRequestsInboxData, AccessRequestsInboxAction>;
/** What the host decides for the flow. */
export interface AccessRequestsInboxFlowOptions {
    /** Whether the inbox is offered at all. @default false */
    canManage?: boolean;
}
export type AccessRequestsInboxFlow = Flow<AccessRequestsInboxSnapshot, typeof accessRequestsInboxActions> & {
    /** Replace the host's options. */
    setOptions(options: AccessRequestsInboxFlowOptions): void;
};
export interface CreateAccessRequestsInboxFlowOptions extends AccessRequestsInboxFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * Create the access requests inbox flow for one client and scope.
 *
 * ```ts
 * const flow = createAccessRequestsInboxFlow({
 *   fs, businessId, organizationId, access, canManage: true,
 * });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.approve({ requestId });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use
 * `useAccessRequestsInboxFlow()`.
 */
export declare function createAccessRequestsInboxFlow(input: CreateAccessRequestsInboxFlowOptions): AccessRequestsInboxFlow;
