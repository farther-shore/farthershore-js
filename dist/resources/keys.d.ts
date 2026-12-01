import { type ClientContext } from "../config.js";
import type { ApiKey, ApproveServiceAccountInput, CreateServiceAccountInput, CreatedApiKey, PendingServiceAccountApproval, OffsetPage, ServiceAccount, ServiceAccountApprovalResponse, ServiceAccountCreateResponse, ServiceAccountDenyResponse, ServiceAccountRotationResponse, ServiceAccountUpdateResponse, UpdateServiceAccountInput } from "../types.js";
export interface KeysResource {
    /** The consumer's API keys for this product (secrets are never returned). */
    list(opts?: {
        signal?: AbortSignal;
    }): Promise<ApiKey[]>;
    /**
     * Create a key. The returned `secret` is shown ONCE.
     *
     * Consumer-principal (D2): this generic route creates PERSONAL member keys.
     * Managed service credentials use the canonical `serviceAccounts` lifecycle,
     * which can return PENDING without creating a secret.
     *
     * `roleKeys` binds the key to org RBAC roles (live-bound: a role edit reaches
     * the key without reprovisioning); `restrictedPermissions` optionally narrows
     * the bound roles to an explicit permission subset. Both are grantable only within
     * the creator's own permissions — the backend 403s an over-reaching binding.
     * (PERSONAL keys ignore `roleKeys` — their perms track the bound member.)
     */
    create(input?: {
        label?: string;
        scopes?: string[];
        roleKeys?: string[];
        restrictedPermissions?: string[];
        kind?: "PERSONAL";
        /** PERSONAL — mint FOR this member (their `Membership.id`); admin-gated. */
        memberId?: string;
    }): Promise<CreatedApiKey>;
    /** Permanently revoke a key by id. */
    revoke(keyId: string): Promise<void>;
    /** Rotate a key — revokes the old and returns a new `secret` (shown once). */
    rotate(keyId: string): Promise<CreatedApiKey>;
    /** Canonical managed service-account provisioning and approval lifecycle. */
    readonly serviceAccounts: ServiceAccountsResource;
}
export interface ServiceAccountApprovalsResource {
    /** Approval requests this signed-in member is currently eligible to decide. */
    list(opts?: {
        signal?: AbortSignal;
        limit?: number;
        offset?: number;
    }): Promise<OffsetPage<PendingServiceAccountApproval>>;
    /** Approve the complete request or an explicitly trimmed subset. */
    approve(approvalId: string, input?: ApproveServiceAccountInput): Promise<ServiceAccountApprovalResponse>;
    /** Deny a pending request without minting or widening any credential. */
    deny(approvalId: string): Promise<ServiceAccountDenyResponse>;
}
export interface ServiceAccountsResource {
    /** List managed accounts, including PENDING rows with no credential material. */
    list(opts?: {
        signal?: AbortSignal;
        limit?: number;
        offset?: number;
    }): Promise<OffsetPage<ServiceAccount>>;
    /**
     * Create immediately when covered, otherwise return a strict PENDING
     * response. Repeating the same request lands on the pending approval it
     * already opened, or resumes a still-pending activation of that name; it
     * never mints a second credential.
     */
    create(input: CreateServiceAccountInput): Promise<ServiceAccountCreateResponse>;
    /** Replace the frozen grant snapshot or create a pending UPDATE request. */
    update(serviceAccountId: string, input: UpdateServiceAccountInput): Promise<ServiceAccountUpdateResponse>;
    /** Rotate the account credential and return the replacement secret once. */
    rotate(serviceAccountId: string): Promise<ServiceAccountRotationResponse>;
    /** Revoke the account and every active credential attached to it. */
    revoke(serviceAccountId: string): Promise<void>;
    readonly approvals: ServiceAccountApprovalsResource;
}
export declare function createKeysResource(ctx: ClientContext): KeysResource;
