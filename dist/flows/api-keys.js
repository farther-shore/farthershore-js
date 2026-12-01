// The API keys flow: everything the keys surface does, with no markup.
//
// PERSONAL keys: list, create (for yourself, or — as an admin — for another
// member, optionally limited to a permission subset), the one-time secret
// reveal, rotate (at once, or behind a confirm step), and revoke behind a
// confirm step.
//
// SERVICE ACCOUNTS (organization-owned machine identities): list, create from
// a name and a set of requested permissions, change those permissions, rotate,
// revoke behind a confirm step, and the approval requests the viewer may
// decide (approve / deny). They are read only by a viewer who may see them.
//
// Both halves share `revealed`, `pending`, `confirming` and `errors`: one
// secret on screen, one action in flight, one confirmation at a time.
import { toPublicMessage } from "../errors/index.js";
import { memberLabel, shortId } from "../member-label.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, holds, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const keyId = {
    keyId: { type: "string", required: true, description: "The key's id." },
};
const createFormFields = {
    memberId: {
        type: "string",
        description: 'The member the key is for. "" or omitted means yourself; another member needs admin access.',
    },
    restrictedPermissions: {
        type: "string[]",
        description: "Limit the key to these permissions. Empty means the member's full set.",
    },
};
const serviceAccountId = {
    serviceAccountId: {
        type: "string",
        required: true,
        description: "The service account's id.",
    },
};
const approvalId = {
    approvalId: {
        type: "string",
        required: true,
        description: "The approval request's id.",
    },
};
const serviceAccountFormFields = {
    name: { type: "string", description: "A name for the service account." },
    requestedPermissions: {
        type: "string[]",
        description: "The permissions the account should hold. Permissions beyond your own are sent for approval.",
    },
};
/** Every action the API keys flow offers. */
export const apiKeysActions = defineActions({
    create: {
        input: {
            ...createFormFields,
            label: { type: "string", description: "A name for the key." },
        },
        label: "New key",
    },
    updateCreateForm: { input: createFormFields, label: "Edit new key options" },
    rotate: { input: keyId, label: "Rotate", destructive: true },
    revoke: { input: keyId, label: "Revoke", destructive: true, confirm: true },
    confirm: { label: "Confirm" },
    cancel: { label: "Cancel" },
    dismissReveal: { label: "Done" },
    dismissError: { label: "Dismiss" },
    rotateWithConfirm: {
        input: keyId,
        label: "Rotate",
        destructive: true,
        confirm: true,
    },
    createServiceAccount: {
        input: serviceAccountFormFields,
        label: "Create service account",
    },
    updateServiceAccountForm: {
        input: serviceAccountFormFields,
        label: "Edit new service account options",
    },
    updateServiceAccount: {
        input: {
            ...serviceAccountId,
            requestedPermissions: {
                type: "string[]",
                required: true,
                description: "The permissions the account should hold from now on. Permissions beyond your own are sent for approval.",
            },
        },
        label: "Change permissions",
    },
    rotateServiceAccount: {
        input: serviceAccountId,
        label: "Rotate",
        destructive: true,
    },
    revokeServiceAccount: {
        input: serviceAccountId,
        label: "Revoke",
        destructive: true,
        confirm: true,
    },
    approve: { input: approvalId, label: "Approve" },
    deny: { input: approvalId, label: "Deny", destructive: true },
    dismissNotice: { label: "Dismiss" },
});
/** The permission each action needs. `api_keys_panel` is the panel's write
 *  permission as its access policy resolves it (`apikey:create` by default). */
const ACTION_PERMISSIONS = {
    create: "api_keys_panel",
    updateCreateForm: "always",
    rotate: "apikey:rotate",
    revoke: "apikey:revoke",
    confirm: "apikey:revoke",
    cancel: "always",
    dismissReveal: "always",
    dismissError: "always",
    rotateWithConfirm: "apikey:rotate",
    createServiceAccount: "service_account:create",
    updateServiceAccountForm: "always",
    updateServiceAccount: "service_account:update",
    rotateServiceAccount: "service_account:rotate",
    revokeServiceAccount: "service_account:revoke",
    // Deciding a request takes the same permission as making one.
    approve: "service_account:create",
    deny: "service_account:create",
    dismissNotice: "always",
};
const MINT_FOR_OTHERS_PERMISSION = "team:assign_product_role";
const SERVICE_ACCOUNT_READ_PERMISSION = "service_account:read";
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `ApiKeys.*` part and the state attributes it emits. */
export const apiKeysParts = defineParts("api-keys", {
    root: ["status", "access"],
    reveal: [],
    "reveal-value": [],
    "reveal-copy-button": ["copied"],
    "reveal-dismiss-button": [],
    "action-error": ["code"],
    section: ["loading"],
    heading: [],
    hint: [],
    "create-button": ["disabled", "pending"],
    "mint-for": ["disabled"],
    "permission-picker": ["disabled", "selected"],
    loading: [],
    error: ["code"],
    list: [],
    empty: [],
    row: ["kind", "status", "confirming", "pending"],
    prefix: [],
    label: [],
    meta: [],
    status: ["status"],
    "rotate-button": ["disabled", "pending", "destructive", "confirm"],
    "revoke-button": ["disabled", "destructive", "confirm"],
    "revoke-confirm": [],
    "revoke-confirm-button": ["destructive"],
    "revoke-cancel-button": [],
    "service-accounts-note": [],
    "rotate-confirm": [],
    "rotate-confirm-button": ["destructive"],
    "rotate-cancel-button": [],
    notice: ["code"],
    "service-accounts": ["loading"],
    "service-accounts-heading": [],
    "service-accounts-hint": [],
    "service-account-form": [],
    "service-account-name-field": ["disabled"],
    "service-account-permission-picker": ["disabled", "selected"],
    "service-account-create-button": ["disabled", "pending"],
    "service-accounts-error": ["code"],
    "service-accounts-loading": [],
    "service-accounts-empty": [],
    "service-accounts-list": [],
    "service-account": ["state", "confirming", "pending"],
    "service-account-name": [],
    "service-account-state": ["state"],
    "service-account-permissions": [],
    "service-account-pending": [],
    "service-account-actions": [],
    "service-account-rotate-button": ["disabled", "pending", "destructive"],
    "service-account-revoke-button": ["disabled", "destructive", "confirm"],
    "service-account-revoke-confirm": [],
    "service-account-revoke-confirm-button": ["destructive"],
    "service-account-revoke-cancel-button": [],
    approvals: [],
    "approvals-list": [],
    approval: ["operation", "pending"],
    "approval-permissions": [],
    "approve-button": ["disabled", "pending"],
    "deny-button": ["disabled", "pending", "destructive"],
});
export const apiKeysCopy = Object.freeze({
    title: "Your keys",
    kicker: "Personal · acts as you",
    hint: "Personal keys carry your identity and permissions — they act as you, and are revoked automatically if you leave this organization.",
    newKey: "New key",
    createForMember: "Create key for member",
    creating: "Creating…",
    mintFor: "Mint for",
    mintForSelf: "Myself",
    restrictPermissions: "Restrict permissions (optional)",
    restrictPermissionsHint: "Leave unchecked to grant the full set. Selecting permissions narrows the key to that subset.",
    selectedCount: (count) => ` — ${count} selected`,
    empty: "You don’t have any personal keys yet. Create one to call the API as yourself.",
    serviceAccountsNote: "Service accounts — shared, org-owned keys for CI and integrations — are managed by your organization’s admins.",
    loading: "Loading",
    rotate: "Rotate",
    revoke: "Revoke",
    rotateKey: (keyLabel) => `Rotate key ${keyLabel}`,
    revokeKey: (keyLabel) => `Revoke key ${keyLabel}`,
    revokeQuestion: "Revoke?",
    confirmRevokeGroup: "Confirm revoke",
    confirm: "Confirm",
    confirmRevokeKey: (keyLabel) => `Confirm revoking key ${keyLabel}`,
    cancel: "Cancel",
    keyRevoked: (keyLabel) => `Key ${keyLabel} revoked`,
    keyRotated: (keyLabel) => `Key ${keyLabel} rotated`,
    forMember: (label) => `For ${label}`,
    addedBy: (label) => `Added by ${label}`,
    revealIntro: "New key",
    revealWarning: "— copy it now. For security, it won’t be shown again.",
    copy: "Copy",
    copied: "Copied",
    done: "Done",
    errors: Object.freeze({}),
    rotateQuestion: "Rotate?",
    confirmRotateGroup: "Confirm rotate",
    confirmRotateKey: (keyLabel) => `Confirm rotating key ${keyLabel}`,
    serviceAccountsTitle: "Service accounts",
    serviceAccountsKicker: "Organization-owned · machine identity",
    serviceAccountsHint: "Service credentials belong to the organization, keep their approved permission snapshot when members leave, and never act as a person.",
    newServiceAccount: "New service account",
    serviceAccountNamePlaceholder: "e.g. CI pipeline",
    requestedPermissions: "Requested permissions",
    requestedPermissionsHint: "Select the frozen permissions this account should hold. Authority beyond yours is routed for approval.",
    createServiceAccount: "Create service account",
    serviceAccountsEmpty: "No service accounts yet. Create one for CI, scripts, or integrations that should keep working after people leave.",
    noPermissions: "No permissions",
    serviceAccountPending: "Awaiting approval. No credential exists yet.",
    rotateServiceAccount: (accountName) => `Rotate service account ${accountName}`,
    revokeServiceAccount: (accountName) => `Revoke service account ${accountName}`,
    confirmRevokeServiceAccount: (accountName) => `Confirm revoking ${accountName}`,
    serviceAccountRevoked: (accountName) => `Service account ${accountName} revoked`,
    serviceAccountRotated: (accountName) => `Service account ${accountName} rotated`,
    approvalsTitle: "Approval requests",
    approvalRequest: (operation) => `${operation} request`,
    approve: "Approve",
    deny: "Deny",
    notices: Object.freeze({
        approval_requested: (accountName) => `Approval requested for ${accountName}. No credential has been created yet.`,
        update_requested: (accountName) => `Approval requested for ${accountName}. Its current permissions stay in place until then.`,
    }),
});
/** The default messages behind each failure code. */
const ERROR_FALLBACK = {
    load_failed: "We couldn't load your keys. Please try again.",
    create_failed: "Could not create key. Please try again.",
    rotate_failed: "Could not rotate key. Please try again.",
    revoke_failed: "Could not revoke key. Please try again.",
    service_accounts_load_failed: "We couldn't load service accounts. Please try again.",
    service_account_create_failed: "Could not create service account. Please try again.",
    service_account_update_failed: "Could not change the account's permissions. Please try again.",
    service_account_rotate_failed: "Could not rotate account. Please try again.",
    service_account_revoke_failed: "Could not revoke account. Please try again.",
    approve_failed: "Could not approve request. Please try again.",
    deny_failed: "Could not deny request. Please try again.",
};
/** Merge copy overrides onto the defaults. */
export function resolveApiKeysCopy(overrides) {
    if (!overrides)
        return apiKeysCopy;
    return {
        ...apiKeysCopy,
        ...overrides,
        errors: { ...apiKeysCopy.errors, ...overrides.errors },
        notices: { ...apiKeysCopy.notices, ...overrides.notices },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
/* ── Implementation ────────────────────────────────────────────── */
/** The resource name readers of the key list share (see kit/resource-signal). */
export const API_KEYS_RESOURCE = "apiKeys";
const initial = () => ({
    keys: null,
    keysLoading: true,
    keysError: null,
    members: [],
    callerMembershipId: null,
    rolesEnabled: false,
    catalog: [],
    pending: null,
    confirming: null,
    revealed: null,
    actionError: null,
    memberId: "",
    restrictedPermissions: [],
    callerExternalId: null,
    rolesLoaded: false,
    serviceAccounts: null,
    approvals: [],
    serviceAccountsLoading: true,
    serviceAccountsError: null,
    serviceAccountName: "",
    requestedPermissions: [],
    revealSource: null,
    notice: null,
});
function toEntries(state) {
    const labelById = new Map();
    const labelByExternalId = new Map();
    const externalIdById = new Map();
    for (const member of state.members) {
        const label = memberLabel(member);
        labelById.set(member.id, label);
        labelByExternalId.set(member.userExternalId, label);
        externalIdById.set(member.id, member.userExternalId);
    }
    return (state.keys ?? []).map((key) => {
        if (key.kind !== "PERSONAL") {
            // An organization-owned key acts as its service account, never a person.
            return {
                ...key,
                active: key.status === "active",
                displayLabel: key.label ?? key.keyPrefix,
                boundLabel: key.serviceAccountName ??
                    (key.serviceAccountId ? shortId(key.serviceAccountId) : null),
                forOther: false,
                minterLabel: key.createdBy && key.createdBy !== state.callerExternalId
                    ? // A creator outside the roster (someone who has left, or the
                        // business's own staff) is never named by an identifier.
                        (labelByExternalId.get(key.createdBy) ?? null)
                    : null,
            };
        }
        const boundExternalId = key.memberId
            ? (externalIdById.get(key.memberId) ?? null)
            : null;
        // The creator is only worth naming when a DIFFERENT person made the key.
        const selfMinted = key.createdBy != null &&
            boundExternalId != null &&
            key.createdBy === boundExternalId;
        return {
            ...key,
            active: key.status === "active",
            displayLabel: key.label ?? key.keyPrefix,
            boundLabel: key.memberId
                ? (labelById.get(key.memberId) ?? shortId(key.memberId))
                : null,
            forOther: key.memberId != null &&
                state.callerMembershipId != null &&
                key.memberId !== state.callerMembershipId,
            minterLabel: selfMinted || !key.createdBy
                ? null
                : (labelByExternalId.get(key.createdBy) ?? null),
        };
    });
}
function toServiceAccountEntries(state) {
    return (state.serviceAccounts ?? []).map((account) => ({
        ...account,
        displayState: account.revokedAt ? "REVOKED" : account.state,
        manageable: account.state !== "PENDING" && account.revokedAt === null,
    }));
}
const PENDING_STATUS = {
    create: "creating",
    rotate: "rotating",
    confirm: "revoking",
    revoke: "revoking",
    createServiceAccount: "creating",
    updateServiceAccount: "updating",
    rotateServiceAccount: "rotating",
    revokeServiceAccount: "revoking",
    approve: "approving",
    deny: "denying",
};
function derive(state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    const status = !open
        ? "closed"
        : state.pending
            ? (PENDING_STATUS[state.pending.action] ?? "idle")
            : state.confirming
                ? state.confirming.action === "rotateWithConfirm"
                    ? "confirmingRotate"
                    : "confirmingRevoke"
                : state.revealed
                    ? "revealing"
                    : state.keysLoading
                        ? "loading"
                        : "idle";
    const mayMintForOthers = open && holds(view.access, MINT_FOR_OTHERS_PERMISSION);
    const serviceAccountsVisible = open && holds(view.access, SERVICE_ACCOUNT_READ_PERMISSION);
    const allKeys = open ? toEntries(state) : [];
    const can = resolveCan(view.access, ACTION_PERMISSIONS);
    // `confirm` needs what the action it would carry out needs.
    if (open && state.confirming)
        can.confirm = can[state.confirming.action];
    return {
        status,
        data: {
            keys: allKeys.filter((key) => key.kind === "PERSONAL"),
            allKeys,
            serviceAccounts: serviceAccountsVisible
                ? toServiceAccountEntries(state)
                : [],
            approvals: serviceAccountsVisible ? state.approvals : [],
            serviceAccountsLoading: serviceAccountsVisible && state.serviceAccountsLoading,
            serviceAccountsError: serviceAccountsVisible
                ? state.serviceAccountsError
                : null,
            mintForMembers: mayMintForOthers
                ? state.members.map((member) => ({
                    id: member.id,
                    label: memberLabel(member),
                }))
                : [],
            permissionOptions: {
                enabled: open && state.rolesEnabled,
                groups: open ? state.catalog : [],
            },
            serviceAccountsVisible,
        },
        loading: open ? state.keysLoading : unsettled,
        error: open ? state.keysError : null,
        pending: open ? state.pending : null,
        confirming: open ? state.confirming : null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can,
        access: view.level,
        revealed: open ? state.revealed : null,
        createForm: {
            memberId: open ? state.memberId : "",
            restrictedPermissions: open ? [...state.restrictedPermissions] : [],
        },
        revealSource: open && state.revealed ? state.revealSource : null,
        notice: open ? state.notice : null,
        serviceAccountForm: {
            name: open ? state.serviceAccountName : "",
            requestedPermissions: open ? [...state.requestedPermissions] : [],
            ready: open &&
                state.rolesLoaded &&
                state.serviceAccountName.trim().length > 0 &&
                (!state.rolesEnabled || state.requestedPermissions.length > 0),
        },
    };
}
function toRevealed(key) {
    return { secret: key.secret, keyPrefix: key.keyPrefix, label: key.label };
}
/** A service account's secret. It is named after its account, which also
 *  stands in for the prefix when the platform returns none. */
function toRevealedAccount(plaintext, accountName, keyPrefix) {
    return {
        secret: plaintext,
        keyPrefix: keyPrefix ?? accountName,
        label: accountName,
    };
}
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
export function createApiKeysFlow(options) {
    const { fs } = options;
    /** `quiet` refreshes the list without reporting `loading` (a change made
     *  elsewhere in this flow that may have added or removed a key). */
    const loadKeys = (rt, quiet = false) => {
        if (!quiet)
            rt.update({ keysLoading: true, keysError: null });
        return rt.read("keys", (signal) => fs.keys.list({ signal }), (keys) => ({ keys, keysLoading: false, keysError: null }), (error) => ({
            keys: null,
            keysLoading: false,
            keysError: publicError("load_failed", error),
        }));
    };
    // Service accounts are read only for a viewer who may see them, and that
    // can become true after the flow started (permissions settle, a role
    // changes), so `setAccess` below starts the read too.
    let serviceAccountsReading = false;
    const loadServiceAccounts = (rt) => {
        if (!rt.isActive())
            return;
        if (!holds(rt.view().access, SERVICE_ACCOUNT_READ_PERMISSION))
            return;
        serviceAccountsReading = true;
        rt.update((state) => ({
            serviceAccountsLoading: state.serviceAccounts === null,
            serviceAccountsError: null,
        }));
        void rt
            .read("serviceAccounts", async (signal) => {
            const [accounts, approvals] = await Promise.all([
                fs.keys.serviceAccounts.list({ signal }),
                fs.keys.serviceAccounts.approvals.list({ signal }),
            ]);
            return { accounts: accounts.data, approvals: approvals.data };
        }, ({ accounts, approvals }) => ({
            serviceAccounts: accounts,
            approvals,
            serviceAccountsLoading: false,
            serviceAccountsError: null,
        }), (error) => ({
            serviceAccountsLoading: false,
            serviceAccountsError: publicError("service_accounts_load_failed", error),
        }))
            .finally(() => {
            serviceAccountsReading = false;
        });
    };
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            void loadKeys(runtime);
            loadServiceAccounts(runtime);
            // Supporting reads: each only enriches the view, so a failure leaves
            // the plain form and raw ids rather than an error.
            void runtime.read("me", (signal) => fs.me({ signal }), (me) => ({
                callerMembershipId: me?.member?.id ?? null,
                callerExternalId: me?.member?.userExternalId ?? null,
            }));
            void runtime.read("team", (signal) => fs.team.list({ signal }), (team) => ({ members: team.members ?? [] }));
            // A failure here leaves `rolesLoaded` false, which keeps service-account
            // creation closed: an unknown answer is never treated as "no roles".
            void runtime.read("permissionOptions", async (signal) => {
                const settings = await fs.rbac.settings.get({ signal });
                if (!settings.enabled)
                    return null;
                return fs.rbac.catalog({ signal });
            }, (catalog) => ({
                rolesLoaded: true,
                rolesEnabled: catalog !== null,
                catalog: (catalog ?? []).map((entry, index) => ({
                    key: entry.subject || `${entry.title ?? "permission"}-${index}`,
                    title: entry.title ?? entry.subject,
                    permissions: [...entry.permissions],
                })),
            }));
        },
    });
    // Another flow or read hook changed a key or a service account: show the
    // fresh lists. A service account's credential is a key and a key change can
    // be an account's, so both are read (the account lists only for a viewer
    // who may see them).
    const onOtherChange = () => {
        if (!rt.isActive())
            return;
        void loadKeys(rt);
        loadServiceAccounts(rt);
    };
    const stopListening = onResourceChanged(fs, API_KEYS_RESOURCE, onOtherChange);
    const changed = () => {
        void loadKeys(rt);
        notifyResourceChanged(fs, API_KEYS_RESOURCE, onOtherChange);
    };
    /** After a service-account change: its own lists, the key list quietly
     *  (an account's credential is a key too), and every other reader on this
     *  client. */
    const serviceAccountsChanged = () => {
        loadServiceAccounts(rt);
        void loadKeys(rt, true);
        notifyResourceChanged(fs, API_KEYS_RESOURCE, onOtherChange);
    };
    /** The checks every mutating action starts with. */
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (rt.state().pending)
            return failed(FLOW_ERRORS.busy);
        return null;
    }
    /** Run one mutation: mark it pending, map a failure to public words, and
     *  drop the result unless the flow has stayed open, on the same
     *  organization, since it started. A run from an earlier stretch of access
     *  (closed and reopened since) never shows its secret, reports its failure
     *  or clears the pending flag of the run that replaced it. */
    async function run(pending, code, operation, onSuccess, refresh = changed) {
        const op = rt.operation({ requires: ACTION_PERMISSIONS[pending.action] });
        rt.update({ pending, actionError: null });
        try {
            const value = await operation();
            if (!op.live())
                return op.drop({ pending: null });
            rt.update({ ...onSuccess(value), pending: null });
            refresh();
            return succeeded;
        }
        catch (error) {
            const actionError = publicError(code, error);
            if (op.live())
                rt.update({ pending: null, actionError });
            else
                op.drop({ pending: null });
            return failed(actionError);
        }
    }
    const rotateKey = (id) => run({ action: "rotate", id }, "rotate_failed", () => fs.keys.rotate(id), (key) => ({ revealed: toRevealed(key), revealSource: "rotate" }));
    /** Put a destructive action behind `confirm` / `cancel`. */
    function ask(action, id) {
        const refused = refuse(action);
        if (refused)
            return refused;
        rt.update({ confirming: { action, id } });
        return succeeded;
    }
    const findAccount = (id) => rt.state().serviceAccounts?.find((account) => account.id === id);
    const actions = {
        async create(input = {}) {
            const refused = refuse("create");
            if (refused)
                return refused;
            const form = rt.state();
            const memberId = input.memberId ?? form.memberId;
            const restricted = input.restrictedPermissions ?? form.restrictedPermissions;
            return run({ action: "create" }, "create_failed", () => fs.keys.create({
                label: input.label ?? "portal",
                kind: "PERSONAL",
                memberId: memberId || undefined,
                // A personal key's permissions are the member's live roles; the
                // subset only narrows them.
                restrictedPermissions: restricted.length > 0 ? [...restricted] : undefined,
            }), (key) => ({
                revealed: toRevealed(key),
                revealSource: "create",
                memberId: "",
                restrictedPermissions: [],
            }));
        },
        async updateCreateForm(input = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            // Only the options for the next create: nothing is sent, so it needs
            // nothing but an open flow (the picker stays usable when read-only,
            // as it always has; `create` itself is what is gated).
            if (!rt.getSnapshot().can.updateCreateForm)
                return failed(FLOW_ERRORS.notAllowed);
            rt.update({
                ...(input.memberId !== undefined ? { memberId: input.memberId } : {}),
                ...(input.restrictedPermissions !== undefined
                    ? { restrictedPermissions: [...input.restrictedPermissions] }
                    : {}),
            });
            return succeeded;
        },
        async rotate(input) {
            const refused = refuse("rotate");
            if (refused)
                return refused;
            return rotateKey(input.keyId);
        },
        async rotateWithConfirm(input) {
            // The old key stops working at once, so this variant waits for
            // `confirm`.
            return ask("rotateWithConfirm", input.keyId);
        },
        async revoke(input) {
            // Revoking cannot be undone, so it waits for `confirm`.
            return ask("revoke", input.keyId);
        },
        async confirm() {
            const confirming = rt.state().confirming;
            if (!confirming?.id)
                return failed(FLOW_ERRORS.notApplicable);
            const refused = refuse("confirm");
            if (refused)
                return refused;
            const id = confirming.id;
            rt.update({ confirming: null });
            if (confirming.action === "rotateWithConfirm")
                return rotateKey(id);
            if (confirming.action === "revokeServiceAccount") {
                return run({ action: "revokeServiceAccount", id }, "service_account_revoke_failed", () => fs.keys.serviceAccounts.revoke(id), () => ({}), serviceAccountsChanged);
            }
            return run({ action: "revoke", id }, "revoke_failed", () => fs.keys.revoke(id), () => ({}));
        },
        async cancel() {
            rt.update({ confirming: null });
            return succeeded;
        },
        async dismissReveal() {
            rt.update({ revealed: null, revealSource: null });
            return succeeded;
        },
        async dismissError() {
            rt.update({ actionError: null });
            return succeeded;
        },
        async createServiceAccount(input = {}) {
            const refused = refuse("createServiceAccount");
            if (refused)
                return refused;
            const form = rt.state();
            const name = (input.name ?? form.serviceAccountName).trim();
            if (!name)
                return failed(FLOW_ERRORS.notApplicable);
            let requested = input.requestedPermissions;
            if (requested === undefined) {
                // Not knowing whether the organization uses roles is not "it does
                // not": creating with every permission needs a confirmed answer.
                if (!form.rolesLoaded)
                    return failed(FLOW_ERRORS.notApplicable);
                requested = form.rolesEnabled ? form.requestedPermissions : ["*"];
            }
            const [first, ...others] = requested;
            if (first === undefined)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({ notice: null });
            return run({ action: "createServiceAccount" }, "service_account_create_failed", () => fs.keys.serviceAccounts.create({
                name,
                requestedPermissions: [first, ...others],
            }), (result) => ({
                ...(result.status === "ACTIVE"
                    ? {
                        revealed: toRevealedAccount(result.plaintext, name, result.keyPrefix),
                        revealSource: "createServiceAccount",
                    }
                    : {
                        notice: {
                            code: "approval_requested",
                            serviceAccountName: name,
                        },
                    }),
                serviceAccountName: "",
                requestedPermissions: [],
            }), serviceAccountsChanged);
        },
        async updateServiceAccountForm(input = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            // Like `updateCreateForm`: only the options for the next create.
            if (!rt.getSnapshot().can.updateServiceAccountForm)
                return failed(FLOW_ERRORS.notAllowed);
            rt.update({
                ...(input.name !== undefined ? { serviceAccountName: input.name } : {}),
                ...(input.requestedPermissions !== undefined
                    ? { requestedPermissions: [...input.requestedPermissions] }
                    : {}),
            });
            return succeeded;
        },
        async updateServiceAccount(input) {
            const refused = refuse("updateServiceAccount");
            if (refused)
                return refused;
            const account = findAccount(input.serviceAccountId);
            const [first, ...others] = input.requestedPermissions;
            if (!account || first === undefined)
                return failed(FLOW_ERRORS.notApplicable);
            return run({ action: "updateServiceAccount", id: account.id }, "service_account_update_failed", () => fs.keys.serviceAccounts.update(account.id, {
                requestedPermissions: [first, ...others],
            }), (result) => result.status === "PENDING"
                ? {
                    notice: {
                        code: "update_requested",
                        serviceAccountName: account.name,
                    },
                }
                : {}, serviceAccountsChanged);
        },
        async rotateServiceAccount(input) {
            const refused = refuse("rotateServiceAccount");
            if (refused)
                return refused;
            const account = findAccount(input.serviceAccountId);
            if (!account)
                return failed(FLOW_ERRORS.notApplicable);
            return run({ action: "rotateServiceAccount", id: account.id }, "service_account_rotate_failed", () => fs.keys.serviceAccounts.rotate(account.id), (result) => ({
                revealed: toRevealedAccount(result.plaintext, account.name),
                revealSource: "rotateServiceAccount",
            }), serviceAccountsChanged);
        },
        async revokeServiceAccount(input) {
            // Revoking cannot be undone, so it waits for `confirm`.
            return ask("revokeServiceAccount", input.serviceAccountId);
        },
        async approve(input) {
            const refused = refuse("approve");
            if (refused)
                return refused;
            const approval = rt
                .state()
                .approvals.find((entry) => entry.id === input.approvalId);
            if (!approval)
                return failed(FLOW_ERRORS.notApplicable);
            return run({ action: "approve", id: approval.id }, "approve_failed", () => fs.keys.serviceAccounts.approvals.approve(approval.id), (result) => 
            // Approving a new account creates its credential; approving a
            // permission change does not.
            result.operation === "CREATE"
                ? {
                    revealed: toRevealedAccount(result.plaintext, approval.serviceAccount.name),
                    revealSource: "approve",
                }
                : {}, serviceAccountsChanged);
        },
        async deny(input) {
            const refused = refuse("deny");
            if (refused)
                return refused;
            const id = input.approvalId;
            return run({ action: "deny", id }, "deny_failed", () => fs.keys.serviceAccounts.approvals.deny(id), () => ({}), serviceAccountsChanged);
        },
        async dismissNotice() {
            rt.update({ notice: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess(access) {
            rt.setAccess(access);
            // The viewer may see service accounts now and nothing has read them.
            if (!serviceAccountsReading &&
                rt.state().serviceAccounts === null &&
                rt.state().serviceAccountsError === null)
                loadServiceAccounts(rt);
        },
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
