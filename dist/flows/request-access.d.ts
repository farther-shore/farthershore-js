import type { FartherShoreClient } from "../client.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the request access flow offers. */
export declare const requestAccessActions: Readonly<{
    readonly updateForm: {
        readonly input: {
            readonly permission: {
                readonly type: "string";
                readonly description: "The permission to ask for, from the business's list.";
            };
            readonly note: {
                readonly type: "string";
                readonly description: "Why you need it. Optional.";
            };
        };
        readonly label: "Edit the request";
    };
    readonly submit: {
        readonly input: {
            readonly permission: {
                readonly type: "string";
                readonly description: "The permission to ask for, from the business's list.";
            };
            readonly note: {
                readonly type: "string";
                readonly description: "Why you need it. Optional.";
            };
        };
        readonly label: "Request access";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type RequestAccessAction = ActionName<typeof requestAccessActions>;
/** Every `RequestAccess.*` part and the state attributes it emits. */
export declare const requestAccessParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly "load-error": readonly ["code"];
    readonly header: readonly [];
    readonly title: readonly [];
    readonly description: readonly [];
    readonly "action-error": readonly ["code"];
    readonly form: readonly [];
    readonly "permission-field": readonly ["disabled"];
    readonly "note-field": readonly ["disabled"];
    readonly "submit-button": readonly ["disabled", "pending"];
    readonly "my-requests": readonly [];
    readonly "my-request": readonly ["status"];
}>;
/** Stable codes for this flow's failures. */
export type RequestAccessErrorCode = "load_failed" | "submit_failed";
/** Every string the request form shows. Override any of them through `copy`
 *  on `<RequestAccess.Root>` or `useRequestAccessFlow({ copy })`. */
export interface RequestAccessCopy {
    title: string;
    description: string;
    permission: string;
    choosePermission: string;
    note: string;
    notePlaceholder: string;
    submit: string;
    submitting: string;
    loadError: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<RequestAccessErrorCode, string>>;
}
export declare const requestAccessCopy: RequestAccessCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveRequestAccessCopy(overrides?: Partial<RequestAccessCopy>): RequestAccessCopy;
/** One of the viewer's own requests. */
export interface OwnAccessRequest {
    readonly id: string;
    readonly permission: string;
    /** `PENDING`, `APPROVED` or `DENIED`. */
    readonly status: string;
}
export interface RequestAccessData {
    /** Every permission the business makes grantable, in catalog order. */
    readonly permissions: readonly string[];
    /** The viewer's own requests. Empty while the viewer is unknown. */
    readonly myRequests: readonly OwnAccessRequest[];
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), `loading`, `hidden` (the business does not use
 * roles), `error` (the permission list could not be read), `submitting`,
 * `ready`.
 */
export type RequestAccessStatus = "closed" | "loading" | "hidden" | "error" | "submitting" | "ready";
export interface RequestAccessSnapshot extends FlowSnapshot<RequestAccessStatus, RequestAccessData, RequestAccessAction> {
    /** The request being written. */
    readonly form: {
        readonly permission: string;
        readonly note: string;
    };
}
export type RequestAccessFlow = Flow<RequestAccessSnapshot, typeof requestAccessActions>;
export interface CreateRequestAccessFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * Create the request access flow for one client and scope.
 *
 * ```ts
 * const flow = createRequestAccessFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.submit({ permission: "reports:read", note: "Quarterly" });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useRequestAccessFlow()`.
 */
export declare function createRequestAccessFlow(options: CreateRequestAccessFlowOptions): RequestAccessFlow;
