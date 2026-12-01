import type { FartherShoreClient } from "../client.js";
import { type InputFlow } from "./input-flow.js";
import { type ActionName, type FlowError, type FlowSnapshot } from "./kit/index.js";
/** Every action the data erasure flow offers. */
export declare const dataErasureActions: Readonly<{
    readonly erase: {
        readonly input: {
            readonly scope: {
                readonly type: "string";
                readonly description: "\"self\" (the default) for the customer's own data, \"customer\" for the whole organization's.";
            };
        };
        readonly label: "Delete my data for this site";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly updateConfirmation: {
        readonly input: {
            readonly value: {
                readonly type: "string";
                readonly required: true;
                readonly description: "What the customer has typed as the site's name.";
            };
        };
        readonly label: "Site name";
    };
    readonly confirm: {
        readonly label: "Confirm deletion";
        readonly destructive: true;
    };
    readonly cancel: {
        readonly label: "Keep my data";
    };
}>;
export type DataErasureAction = ActionName<typeof dataErasureActions>;
/** Every `Account.Erasure.*` part and the state attributes it emits. */
export declare const dataErasureParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status"];
    readonly title: readonly [];
    readonly description: readonly [];
    readonly status: readonly ["status"];
    readonly "read-error": readonly ["code"];
    readonly refusal: readonly ["code"];
    readonly attention: readonly [];
    readonly "erase-button": readonly ["disabled", "destructive", "confirm", "scope"];
    readonly confirm: readonly ["scope"];
    readonly "confirm-dialog": readonly [];
    readonly "confirm-title": readonly [];
    readonly "confirm-help": readonly [];
    readonly "confirm-label": readonly [];
    readonly "confirm-input": readonly ["invalid"];
    readonly "confirm-error": readonly ["code"];
    readonly "confirm-button": readonly ["disabled", "destructive"];
    readonly "cancel-button": readonly ["disabled"];
    readonly error: readonly ["code"];
}>;
/** Stable codes for this flow's failures. */
export type DataErasureErrorCode = "unsettled_money" | "organization_authority" | "confirmation_mismatch" | "request_failed" | "status_unavailable" | "needs_attention" | "sign_out_failed";
/** Whose data a request deletes. */
export type DataErasureScope = "self" | "customer";
/** Every string the data erasure surface shows. */
export interface DataErasureCopy {
    /** The accessible name of the section. */
    label: string;
    title: string;
    description: string;
    noRequest: string;
    requestStatus: (status: string) => string;
    eraseSelf: string;
    /** The own-data button inside a team. */
    eraseSelfInTeam: string;
    eraseOrganization: string;
    confirmSelfTitle: string;
    confirmOrganizationTitle: string;
    confirmHelp: (siteName: string) => string;
    confirmLabel: string;
    confirm: string;
    cancel: string;
    /** Text for a failure code. */
    errors: Partial<Record<DataErasureErrorCode, string>>;
}
export declare const dataErasureCopy: DataErasureCopy;
/** The default text of every failure code. */
export declare const DATA_ERASURE_MESSAGES: Readonly<Record<DataErasureErrorCode, string>>;
/** Merge copy overrides onto the defaults. */
export declare function resolveDataErasureCopy(overrides?: Partial<DataErasureCopy>): DataErasureCopy;
/** The state of the customer's deletion request, as the platform reports it. */
export type DataErasureRequestStatus = "pending" | "running" | "completed" | "refused" | "failed";
export interface DataErasureData {
    /** The latest request for the current scope, or `null` when none exists. */
    readonly request: {
        readonly status: DataErasureRequestStatus;
    } | null;
    /** Why the latest request was refused, when it was. */
    readonly refusal: FlowError | null;
    /** The name the customer must type to confirm. */
    readonly siteName: string;
    /** The customer is a member of a team (so "my data" is one seat's). */
    readonly team: boolean;
    /** The deletions on offer, and whether each can be started now. */
    readonly scopes: ReadonlyArray<{
        readonly scope: DataErasureScope;
        readonly available: boolean;
    }>;
    /** The request completed and the customer was signed out. */
    readonly signedOut: boolean;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (signed out, or no customer record), `submitting`, `confirming`,
 * `processing` (a request is pending or running), `completed`,
 * `needsAttention` (the request failed), `idle`.
 */
export type DataErasureStatus = "closed" | "submitting" | "confirming" | "processing" | "completed" | "needsAttention" | "idle";
export interface DataErasureSnapshot extends FlowSnapshot<DataErasureStatus, DataErasureData, DataErasureAction> {
    /** The confirm step: what is being deleted and what was typed. */
    readonly confirmation: {
        readonly scope: DataErasureScope;
        readonly value: string;
        /** The typed name matches (case and spacing aside). */
        readonly matches: boolean;
    };
}
/** What the host tells the flow. */
export interface DataErasureInput {
    signedIn: boolean;
    /** The signed-in person has a customer record for this site. */
    hasCustomer: boolean;
    /** The site's public name, typed to confirm. */
    siteName: string;
    team: boolean;
    /** The customer may erase the whole organization's data. */
    canEraseOrganization: boolean;
    /** The customer's organizations are still loading. */
    organizationsLoading: boolean;
    /** The active organization; a change re-reads the request. */
    organizationId: string | null;
}
export type DataErasureFlow = InputFlow<DataErasureSnapshot, DataErasureInput, typeof dataErasureActions>;
export interface CreateDataErasureFlowOptions {
    fs: Pick<FartherShoreClient, "core" | "context">;
    /** Sign the customer out once their request has completed. */
    signOut: () => Promise<void>;
    /** The starting input. Push later changes with `setInput()`. */
    input?: Partial<DataErasureInput>;
}
/** How often an admitted request is re-read. */
export declare const DATA_ERASURE_POLL_MS = 5000;
/**
 * Create the data erasure flow.
 *
 * ```ts
 * const flow = createDataErasureFlow({ fs, signOut, input });
 * await flow.actions.erase();                       // opens the confirm step
 * await flow.actions.updateConfirmation({ value: "Acme" });
 * await flow.actions.confirm();                     // sends the request
 * ```
 *
 * In React use `useDataErasureFlow()`.
 */
export declare function createDataErasureFlow(options: CreateDataErasureFlowOptions): DataErasureFlow;
