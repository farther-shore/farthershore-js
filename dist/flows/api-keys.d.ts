import type { FartherShoreClient } from "../client.js";
import type { ApiKey, PendingServiceAccountApproval, ServiceAccount } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowError, type FlowSnapshot } from "./kit/index.js";
/** Every action the API keys flow offers. */
export declare const apiKeysActions: Readonly<{
    readonly create: {
        readonly input: {
            readonly label: {
                readonly type: "string";
                readonly description: "A name for the key.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly description: "The member the key is for. \"\" or omitted means yourself; another member needs admin access.";
            };
            readonly restrictedPermissions: {
                readonly type: "string[]";
                readonly description: "Limit the key to these permissions. Empty means the member's full set.";
            };
        };
        readonly label: "New key";
    };
    readonly updateCreateForm: {
        readonly input: {
            readonly memberId: {
                readonly type: "string";
                readonly description: "The member the key is for. \"\" or omitted means yourself; another member needs admin access.";
            };
            readonly restrictedPermissions: {
                readonly type: "string[]";
                readonly description: "Limit the key to these permissions. Empty means the member's full set.";
            };
        };
        readonly label: "Edit new key options";
    };
    readonly rotate: {
        readonly input: {
            readonly keyId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The key's id.";
            };
        };
        readonly label: "Rotate";
        readonly destructive: true;
    };
    readonly revoke: {
        readonly input: {
            readonly keyId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The key's id.";
            };
        };
        readonly label: "Revoke";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly confirm: {
        readonly label: "Confirm";
    };
    readonly cancel: {
        readonly label: "Cancel";
    };
    readonly dismissReveal: {
        readonly label: "Done";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
    readonly rotateWithConfirm: {
        readonly input: {
            readonly keyId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The key's id.";
            };
        };
        readonly label: "Rotate";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly createServiceAccount: {
        readonly input: {
            readonly name: {
                readonly type: "string";
                readonly description: "A name for the service account.";
            };
            readonly requestedPermissions: {
                readonly type: "string[]";
                readonly description: "The permissions the account should hold. Permissions beyond your own are sent for approval.";
            };
        };
        readonly label: "Create service account";
    };
    readonly updateServiceAccountForm: {
        readonly input: {
            readonly name: {
                readonly type: "string";
                readonly description: "A name for the service account.";
            };
            readonly requestedPermissions: {
                readonly type: "string[]";
                readonly description: "The permissions the account should hold. Permissions beyond your own are sent for approval.";
            };
        };
        readonly label: "Edit new service account options";
    };
    readonly updateServiceAccount: {
        readonly input: {
            readonly requestedPermissions: {
                readonly type: "string[]";
                readonly required: true;
                readonly description: "The permissions the account should hold from now on. Permissions beyond your own are sent for approval.";
            };
            readonly serviceAccountId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The service account's id.";
            };
        };
        readonly label: "Change permissions";
    };
    readonly rotateServiceAccount: {
        readonly input: {
            readonly serviceAccountId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The service account's id.";
            };
        };
        readonly label: "Rotate";
        readonly destructive: true;
    };
    readonly revokeServiceAccount: {
        readonly input: {
            readonly serviceAccountId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The service account's id.";
            };
        };
        readonly label: "Revoke";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly approve: {
        readonly input: {
            readonly approvalId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The approval request's id.";
            };
        };
        readonly label: "Approve";
    };
    readonly deny: {
        readonly input: {
            readonly approvalId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The approval request's id.";
            };
        };
        readonly label: "Deny";
        readonly destructive: true;
    };
    readonly dismissNotice: {
        readonly label: "Dismiss";
    };
}>;
export type ApiKeysAction = ActionName<typeof apiKeysActions>;
/** Every `ApiKeys.*` part and the state attributes it emits. */
export declare const apiKeysParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly reveal: readonly [];
    readonly "reveal-value": readonly [];
    readonly "reveal-copy-button": readonly ["copied"];
    readonly "reveal-dismiss-button": readonly [];
    readonly "action-error": readonly ["code"];
    readonly section: readonly ["loading"];
    readonly heading: readonly [];
    readonly hint: readonly [];
    readonly "create-button": readonly ["disabled", "pending"];
    readonly "mint-for": readonly ["disabled"];
    readonly "permission-picker": readonly ["disabled", "selected"];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly list: readonly [];
    readonly empty: readonly [];
    readonly row: readonly ["kind", "status", "confirming", "pending"];
    readonly prefix: readonly [];
    readonly label: readonly [];
    readonly meta: readonly [];
    readonly status: readonly ["status"];
    readonly "rotate-button": readonly ["disabled", "pending", "destructive", "confirm"];
    readonly "revoke-button": readonly ["disabled", "destructive", "confirm"];
    readonly "revoke-confirm": readonly [];
    readonly "revoke-confirm-button": readonly ["destructive"];
    readonly "revoke-cancel-button": readonly [];
    readonly "service-accounts-note": readonly [];
    readonly "rotate-confirm": readonly [];
    readonly "rotate-confirm-button": readonly ["destructive"];
    readonly "rotate-cancel-button": readonly [];
    readonly notice: readonly ["code"];
    readonly "service-accounts": readonly ["loading"];
    readonly "service-accounts-heading": readonly [];
    readonly "service-accounts-hint": readonly [];
    readonly "service-account-form": readonly [];
    readonly "service-account-name-field": readonly ["disabled"];
    readonly "service-account-permission-picker": readonly ["disabled", "selected"];
    readonly "service-account-create-button": readonly ["disabled", "pending"];
    readonly "service-accounts-error": readonly ["code"];
    readonly "service-accounts-loading": readonly [];
    readonly "service-accounts-empty": readonly [];
    readonly "service-accounts-list": readonly [];
    readonly "service-account": readonly ["state", "confirming", "pending"];
    readonly "service-account-name": readonly [];
    readonly "service-account-state": readonly ["state"];
    readonly "service-account-permissions": readonly [];
    readonly "service-account-pending": readonly [];
    readonly "service-account-actions": readonly [];
    readonly "service-account-rotate-button": readonly ["disabled", "pending", "destructive"];
    readonly "service-account-revoke-button": readonly ["disabled", "destructive", "confirm"];
    readonly "service-account-revoke-confirm": readonly [];
    readonly "service-account-revoke-confirm-button": readonly ["destructive"];
    readonly "service-account-revoke-cancel-button": readonly [];
    readonly approvals: readonly [];
    readonly "approvals-list": readonly [];
    readonly approval: readonly ["operation", "pending"];
    readonly "approval-permissions": readonly [];
    readonly "approve-button": readonly ["disabled", "pending"];
    readonly "deny-button": readonly ["disabled", "pending", "destructive"];
}>;
/** Stable codes for this flow's failures. */
export type ApiKeysErrorCode = "load_failed" | "create_failed" | "rotate_failed" | "revoke_failed" | "service_accounts_load_failed" | "service_account_create_failed" | "service_account_update_failed" | "service_account_rotate_failed" | "service_account_revoke_failed" | "approve_failed" | "deny_failed";
/** Stable codes for the flow's notices (something happened, nothing failed). */
export type ApiKeysNoticeCode = "approval_requested" | "update_requested";
/** Every string the keys surface shows. Override any of them through
 *  `copy` on `<ApiKeys.Root>` or `useApiKeysFlow({ copy })`. */
export interface ApiKeysCopy {
    title: string;
    kicker: string;
    hint: string;
    newKey: string;
    createForMember: string;
    creating: string;
    mintFor: string;
    mintForSelf: string;
    restrictPermissions: string;
    restrictPermissionsHint: string;
    /** Appended to the picker summary when permissions are selected. */
    selectedCount: (count: number) => string;
    empty: string;
    serviceAccountsNote: string;
    loading: string;
    rotate: string;
    revoke: string;
    rotateKey: (keyLabel: string) => string;
    revokeKey: (keyLabel: string) => string;
    revokeQuestion: string;
    confirmRevokeGroup: string;
    confirm: string;
    confirmRevokeKey: (keyLabel: string) => string;
    cancel: string;
    /** Announced once a key is revoked. */
    keyRevoked: (keyLabel: string) => string;
    /** Announced once a key is rotated. */
    keyRotated: (keyLabel: string) => string;
    forMember: (memberLabel: string) => string;
    addedBy: (memberLabel: string) => string;
    /** The words before the key prefix in the one-time reveal. */
    revealIntro: string;
    /** The words after the key prefix (and optional label) in the reveal. */
    revealWarning: string;
    copy: string;
    copied: string;
    done: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<ApiKeysErrorCode, string>>;
    rotateQuestion: string;
    confirmRotateGroup: string;
    confirmRotateKey: (keyLabel: string) => string;
    serviceAccountsTitle: string;
    serviceAccountsKicker: string;
    serviceAccountsHint: string;
    newServiceAccount: string;
    serviceAccountNamePlaceholder: string;
    requestedPermissions: string;
    requestedPermissionsHint: string;
    createServiceAccount: string;
    serviceAccountsEmpty: string;
    noPermissions: string;
    serviceAccountPending: string;
    rotateServiceAccount: (accountName: string) => string;
    revokeServiceAccount: (accountName: string) => string;
    confirmRevokeServiceAccount: (accountName: string) => string;
    /** Announced once a service account is revoked. */
    serviceAccountRevoked: (accountName: string) => string;
    /** Announced once a service account's credential is rotated. */
    serviceAccountRotated: (accountName: string) => string;
    approvalsTitle: string;
    /** `operation` is `"create"` or `"update"`. */
    approvalRequest: (operation: string) => string;
    approve: string;
    deny: string;
    /** Text for each notice code, given the service account's name. */
    notices: Record<ApiKeysNoticeCode, (accountName: string) => string>;
}
export declare const apiKeysCopy: ApiKeysCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveApiKeysCopy(overrides?: Partial<ApiKeysCopy>): ApiKeysCopy;
/** One key, with who it belongs to already worked out. */
export interface ApiKeyEntry extends ApiKey {
    /** `status === "active"`: only an active key can be rotated or revoked. */
    readonly active: boolean;
    /** The key's label, or its prefix when it has none. */
    readonly displayLabel: string;
    /** Who the key acts as: the member (when the roster names them), or the
     *  service account of an organization-owned key. */
    readonly boundLabel: string | null;
    /** The key belongs to someone other than the viewer (an admin made it). */
    readonly forOther: boolean;
    /** Who created the key, only when that differs from who it belongs to. */
    readonly minterLabel: string | null;
}
/** A just-created secret. Shown once: gone after `dismissReveal`. */
export interface RevealedKey {
    readonly secret: string;
    readonly keyPrefix: string;
    readonly label: string | null;
}
/** One service account, with its display state worked out. */
export interface ServiceAccountEntry extends ServiceAccount {
    /** `REVOKED` once revoked, else the provisioning state. */
    readonly displayState: "PENDING" | "ACTIVE" | "REVOKED";
    /** Active and not revoked: only such an account can be rotated or revoked. */
    readonly manageable: boolean;
}
/** Something that happened and is worth saying, without being a failure. */
export interface ApiKeysNotice {
    readonly code: ApiKeysNoticeCode;
    /** The service account the notice is about. */
    readonly serviceAccountName: string;
}
export interface ApiKeysData {
    /** The viewer's personal keys. */
    readonly keys: readonly ApiKeyEntry[];
    /** Every key the viewer can see, personal or organization-owned. */
    readonly allKeys: readonly ApiKeyEntry[];
    /** The organization's service accounts. Empty unless
     *  `serviceAccountsVisible`. */
    readonly serviceAccounts: readonly ServiceAccountEntry[];
    /** The service-account requests the viewer may approve or deny. */
    readonly approvals: readonly PendingServiceAccountApproval[];
    /** The service-accounts read is in flight for the first time. */
    readonly serviceAccountsLoading: boolean;
    /** The service-accounts read failed. */
    readonly serviceAccountsError: FlowError | null;
    /** Members the viewer may create a key for. Empty unless they are an admin. */
    readonly mintForMembers: ReadonlyArray<{
        id: string;
        label: string;
    }>;
    /** The permission subset picker. `enabled` is false when the organization
     *  does not use roles. */
    readonly permissionOptions: {
        readonly enabled: boolean;
        readonly groups: ReadonlyArray<{
            readonly key: string;
            readonly title: string;
            readonly permissions: readonly string[];
        }>;
    };
    /** The viewer may see the organization's service accounts. */
    readonly serviceAccountsVisible: boolean;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), an action in flight (`creating` / `updating` /
 * `rotating` / `revoking` / `approving` / `denying`), `confirmingRotate` /
 * `confirmingRevoke`, `revealing`, `loading`, `idle`. `pending` and
 * `confirming` say which action and which key or account.
 */
export type ApiKeysStatus = "closed" | "creating" | "updating" | "rotating" | "revoking" | "approving" | "denying" | "confirmingRotate" | "confirmingRevoke" | "revealing" | "loading" | "idle";
export interface ApiKeysSnapshot extends FlowSnapshot<ApiKeysStatus, ApiKeysData, ApiKeysAction> {
    /** The one-time secret, until dismissed. */
    readonly revealed: RevealedKey | null;
    /** The options the next `create()` uses. */
    readonly createForm: {
        /** `""` means the viewer themselves. */
        readonly memberId: string;
        readonly restrictedPermissions: readonly string[];
    };
    /** The action that produced `revealed` (`create`, `rotate`,
     *  `createServiceAccount`, `rotateServiceAccount` or `approve`). */
    readonly revealSource: ApiKeysAction | null;
    /** The last notice (an approval was requested), until dismissed or the
     *  next service-account create. */
    readonly notice: ApiKeysNotice | null;
    /** The options the next `createServiceAccount()` uses. */
    readonly serviceAccountForm: {
        readonly name: string;
        readonly requestedPermissions: readonly string[];
        /** The form can be submitted: it has a name, and — when the organization
         *  uses roles — at least one permission. False until that is known. */
        readonly ready: boolean;
    };
}
export type ApiKeysFlow = Flow<ApiKeysSnapshot, typeof apiKeysActions>;
export interface CreateApiKeysFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/** The resource name readers of the key list share (see kit/resource-signal). */
export declare const API_KEYS_RESOURCE = "apiKeys";
/**
 * Create the API keys flow for one client and scope.
 *
 * ```ts
 * const flow = createApiKeysFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.create();
 * flow.getSnapshot().revealed?.secret; // shown once
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useApiKeysFlow()`.
 */
export declare function createApiKeysFlow(options: CreateApiKeysFlowOptions): ApiKeysFlow;
