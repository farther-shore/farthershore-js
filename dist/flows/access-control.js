// The access control flow: an organization's roles, with no markup.
//
// Covers turning role-based access on and off, the default role, the role
// list, and creating, editing and deleting a role (delete waits for a confirm
// step). Two kinds of role appear: the roles your business defines (their
// permissions come from the business's permission catalog) and account roles,
// whose permissions can be narrowed or restored but whose identity is fixed.
// The Owner role is never editable: owners always hold every permission.
//
// The member roster and access requests are separate flows
// (./member-roles.ts, ./request-access.ts, ./access-requests-inbox.ts): each
// was a separate component with its own reads, and none needs another's
// state. They stay in step through resource signals (./access-shared.ts).
// Inviting and accepting an invitation are the team flow's (./team.ts).
import { toPublicMessage } from "../errors/index.js";
import { ACCESS_ROLES_RESOURCE, callerAuthority, callerCan, canGrantAll, createMutations, isForbidden, isRolesUnused, MANAGE_ACCESS_PERMISSION, sameOptions, teamRoleErrorMessage, } from "./access-shared.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, holds, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const roleKey = {
    roleKey: { type: "string", required: true, description: "The role's key." },
};
/** Every action the access control flow offers. */
export const accessControlActions = defineActions({
    setEnabled: {
        input: {
            enabled: {
                type: "boolean",
                required: true,
                description: "Whether role permissions are enforced.",
            },
        },
        label: "Enable role-based access",
    },
    setDefaultRole: {
        input: {
            roleKey: {
                type: "string",
                description: 'The role given to members with none assigned. "" or omitted means no default.',
            },
        },
        label: "Set the default role",
    },
    newRole: { label: "New role" },
    editRole: { input: roleKey, label: "Edit" },
    updateDraft: {
        input: {
            roleKey: { type: "string", description: "The new role's key." },
            name: { type: "string", description: "The role's display name." },
            fullAccess: {
                type: "boolean",
                description: "Grant every permission, including future ones.",
            },
        },
        label: "Edit role details",
    },
    toggleDraftPermission: {
        input: {
            permission: {
                type: "string",
                required: true,
                description: "The permission to add or remove.",
            },
        },
        label: "Toggle a permission",
    },
    saveRole: { label: "Save changes" },
    cancelEdit: { label: "Cancel" },
    deleteRole: {
        input: roleKey,
        label: "Delete",
        destructive: true,
        confirm: true,
    },
    confirm: { label: "Confirm" },
    cancel: { label: "Cancel" },
    dismissError: { label: "Dismiss" },
});
/**
 * The permission each action needs. `team:manage_rbac` is what the platform
 * enforces on every role write; the flow also accepts a successful read of
 * the role settings as proof of it (that read is gated on the same
 * permission), and the host may decide it outright with `canManage`. Editing
 * the open draft sends nothing, so it only needs an open flow.
 */
const ACTION_PERMISSIONS = {
    setEnabled: MANAGE_ACCESS_PERMISSION,
    setDefaultRole: MANAGE_ACCESS_PERMISSION,
    newRole: MANAGE_ACCESS_PERMISSION,
    editRole: MANAGE_ACCESS_PERMISSION,
    updateDraft: "always",
    toggleDraftPermission: "always",
    saveRole: MANAGE_ACCESS_PERMISSION,
    cancelEdit: "always",
    deleteRole: MANAGE_ACCESS_PERMISSION,
    confirm: MANAGE_ACCESS_PERMISSION,
    cancel: "always",
    dismissError: "always",
};
const MANAGE_ACTIONS = Object.keys(ACTION_PERMISSIONS).filter((action) => ACTION_PERMISSIONS[action] !== "always");
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `AccessControl.*` part and the state attributes it emits. */
export const accessControlParts = defineParts("access-control", {
    root: ["status", "access"],
    "load-error": ["code"],
    header: [],
    title: [],
    description: [],
    "enable-button": ["disabled", "pending", "enabled"],
    "action-error": ["code"],
    body: [],
    "default-role": ["disabled"],
    "roles-heading": [],
    "new-role-button": ["disabled"],
    empty: [],
    "role-list": [],
    role: ["kind", "confirming", "pending"],
    "role-summary": [],
    "role-owner-note": [],
    "role-actions": [],
    "role-kind": [],
    "edit-role-button": ["disabled"],
    "delete-role-button": ["disabled", "destructive", "confirm"],
    "delete-role-confirm": [],
    "delete-role-confirm-button": ["destructive"],
    "delete-role-cancel-button": [],
    editor: ["mode", "kind"],
    "editor-title": [],
    "role-key-field": [],
    "role-name-field": ["disabled"],
    "full-access": ["checked"],
    "account-permissions": [],
    "permission-group": [],
    "save-button": ["disabled", "pending"],
    "save-hint": ["problem"],
    "cancel-edit-button": ["disabled"],
});
export const accessControlCopy = Object.freeze({
    title: "Access control",
    description: "Role-based access for this subscription's members. Product roles limit which of the product's API routes a member's access can call; account roles set what a member can do in this account.",
    enable: "Enable role-based access",
    disable: "Disable",
    defaultRole: "Default role for unassigned members",
    noDefaultRole: "No default (unassigned members locked out)",
    roles: "Roles",
    newRole: "New role",
    empty: "No roles yet.",
    fullAccessSummary: "Full access",
    noPermissions: "—",
    ownerNote: "Owner — always full access, not editable",
    accountRole: "Account role",
    edit: "Edit",
    delete: "Delete",
    deleteQuestion: (key) => `Delete the "${key}" role? Members assigned to it lose it immediately.`,
    confirmDeleteGroup: "Confirm delete",
    confirm: "Confirm",
    confirmDeleteRole: (name) => `Confirm deleting role ${name}`,
    cancel: "Cancel",
    roleDeleted: (name) => `Role ${name} deleted`,
    newRoleTitle: "New role",
    editRoleTitle: (key) => `Edit role: ${key}`,
    roleKey: "Role key",
    roleKeyPlaceholder: "e.g. analyst",
    roleKeyHint: "Up to 64 lowercase letters, digits, hyphens or underscores, starting with a letter or digit.",
    draftProblems: Object.freeze({
        role_key: "Enter a role key of up to 64 lowercase letters, digits, hyphens or underscores, starting with a letter or digit.",
        name: "Enter a display name.",
        permissions: "Select at least one permission, or full access.",
        authority: "You can only grant permissions you hold yourself.",
    }),
    roleName: "Display name",
    roleNamePlaceholder: "e.g. Analyst",
    accountRoleNameHint: "Account roles keep their name — only their permissions can be narrowed or restored.",
    fullAccess: "Full access (every route, including future ones)",
    accountPermissions: "Account permissions",
    saving: "Saving…",
    createRole: "Create role",
    saveChanges: "Save changes",
    loadError: "Access control settings could not be loaded. Refresh to retry.",
    errors: Object.freeze({}),
});
/** The default messages behind each failure code. */
const ERROR_FALLBACK = {
    load_failed: accessControlCopy.loadError,
    settings_failed: "Failed to update access control settings",
    save_failed: "Failed to save role",
    delete_failed: "Failed to delete role",
};
/** Merge copy overrides onto the defaults. */
export function resolveAccessControlCopy(overrides) {
    if (!overrides)
        return accessControlCopy;
    return {
        ...accessControlCopy,
        ...overrides,
        errors: { ...accessControlCopy.errors, ...overrides.errors },
        draftProblems: {
            ...accessControlCopy.draftProblems,
            ...overrides.draftProblems,
        },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
const initial = () => ({
    load: "loading",
    loadError: null,
    settings: { enabled: false },
    roles: [],
    catalog: [],
    accountOnly: false,
    serverCanManage: false,
    teamRoles: null,
    draft: null,
    pending: null,
    confirming: null,
    actionError: null,
});
const ROLE_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const OWNER_ROLE_KEY = "owner";
const draftPermissions = (draft) => draft.fullAccess ? ["*"] : [...draft.permissions].sort();
const PENDING_STATUS = {
    setEnabled: "savingSettings",
    setDefaultRole: "savingSettings",
    saveRole: "savingRole",
    deleteRole: "deletingRole",
};
/**
 * Create the access control flow for one client and scope.
 *
 * ```ts
 * const flow = createAccessControlFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.newRole();
 * await flow.actions.updateDraft({ roleKey: "analyst", name: "Analyst" });
 * await flow.actions.toggleDraftPermission({ permission: "reports:read" });
 * await flow.actions.saveRole();
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useAccessControlFlow()`.
 */
export function createAccessControlFlow(input) {
    const { fs } = input;
    let options = {
        canManage: input.canManage,
        onChanged: input.onChanged,
    };
    /** May the viewer manage roles, and account roles in particular. */
    function authority(state, view) {
        const base = resolveCan(view.access, ACTION_PERMISSIONS);
        const manage = view.level === "granted" &&
            (options.canManage ?? (base.saveRole || state.serverCanManage));
        return {
            base,
            manage,
            account: manage && callerCan(state.teamRoles, MANAGE_ACCESS_PERMISSION),
            grant: callerAuthority(state.teamRoles),
        };
    }
    function draftProblem(draft, account, state) {
        if (draft.mode === "create" && !ROLE_KEY_PATTERN.test(draft.roleKey))
            return "role_key";
        if (draft.name.trim().length === 0)
            return "name";
        // An account role may be narrowed to nothing; any other role needs at
        // least one permission (or full access) to mean anything.
        if (!draft.fullAccess && !draft.account && draft.permissions.length === 0)
            return "permissions";
        if (draft.account &&
            !(account &&
                canGrantAll(callerAuthority(state.teamRoles), draftPermissions(draft))))
            return "authority";
        return null;
    }
    function derive(state, view) {
        const { open } = view;
        const ready = open && state.load === "ready";
        const who = authority(state, view);
        const fullEditor = ready && state.settings.enabled && !state.accountOnly;
        const visible = !ready
            ? []
            : fullEditor
                ? state.roles
                : state.roles.filter((role) => role.kind === "ACCOUNT");
        const can = { ...who.base };
        for (const action of MANAGE_ACTIONS)
            can[action] = who.manage;
        const draft = ready ? state.draft : null;
        const problem = draft ? draftProblem(draft, who.account, state) : null;
        const status = !open
            ? "closed"
            : state.load !== "ready"
                ? state.load
                : state.pending
                    ? (PENDING_STATUS[state.pending.action] ?? "ready")
                    : state.confirming
                        ? "confirmingDelete"
                        : draft
                            ? "editing"
                            : "ready";
        return {
            status,
            data: {
                settings: {
                    enabled: ready && state.settings.enabled,
                    defaultRoleKey: ready
                        ? (state.settings.defaultRoleKey ?? null)
                        : null,
                },
                roles: visible.map((role) => {
                    const owner = role.roleKey === OWNER_ROLE_KEY;
                    const account = role.kind === "ACCOUNT";
                    return {
                        roleKey: role.roleKey,
                        name: role.name,
                        permissions: [...role.permissions],
                        kind: owner ? "owner" : account ? "account" : "custom",
                        fullAccess: role.permissions.includes("*"),
                        // Owner is immutable: never editable, never deletable.
                        canEdit: !owner && who.manage && (!account || who.account),
                        canDelete: !owner && !account && who.manage,
                    };
                }),
                defaultRoleOptions: ready
                    ? state.roles
                        .filter((role) => role.kind !== "ACCOUNT")
                        .map((role) => ({ roleKey: role.roleKey, name: role.name }))
                    : [],
                catalog: ready
                    ? state.catalog.map((entry) => ({
                        subject: entry.subject,
                        title: entry.title ?? entry.subject,
                        permissions: [...entry.permissions],
                    }))
                    : [],
                accountOnly: ready && state.accountOnly,
                fullEditor,
            },
            loading: open ? state.load === "loading" : false,
            error: open ? state.loadError : null,
            pending: open ? state.pending : null,
            confirming: open ? state.confirming : null,
            errors: { action: open ? state.actionError : null, fields: {} },
            can,
            access: view.level,
            draft: draft && {
                mode: draft.mode,
                roleKey: draft.roleKey,
                name: draft.name,
                permissions: [...draft.permissions].sort(),
                fullAccess: draft.fullAccess,
                account: draft.account,
                accountOptions: draft.account
                    ? (draft.vocabulary ?? [...draft.permissions].sort()).map((permission) => {
                        const checked = draft.permissions.includes(permission);
                        return {
                            permission,
                            checked,
                            // A permission the viewer does not hold can be removed
                            // but never added.
                            locked: !who.account ||
                                (!checked && who.grant?.(permission) !== true),
                        };
                    })
                    : [],
                valid: problem === null,
                problem,
            },
        };
    }
    /** Settings first: its answer decides whether the editor exists at all.
     *  The catalog and roles follow only when it answered. */
    async function readEditor(signal) {
        try {
            const settings = await fs.rbac.settings.get({ signal });
            const [catalog, roles] = await Promise.all([
                fs.rbac.catalog({ signal }),
                fs.rbac.roles.list({ signal }),
            ]);
            return { kind: "ready", settings, catalog, roles, accountOnly: false };
        }
        catch (error) {
            if (isRolesUnused(error)) {
                // Account roles apply to every business, so they are still listed
                // (no on/off switch, no default role, no create or delete).
                try {
                    const roles = (await fs.rbac.roles.list({ signal })).filter((role) => role.kind === "ACCOUNT");
                    if (roles.length > 0) {
                        return {
                            kind: "ready",
                            settings: { enabled: false },
                            catalog: [],
                            roles,
                            accountOnly: true,
                        };
                    }
                }
                catch {
                    // Nothing to show.
                }
                return { kind: "hidden" };
            }
            if (isForbidden(error))
                return { kind: "hidden" };
            throw error;
        }
    }
    const loadEditor = (runtime, quiet = false) => {
        if (!quiet) {
            runtime.update({
                load: "loading",
                loadError: null,
                serverCanManage: false,
            });
        }
        return runtime.read("editor", readEditor, (loaded) => loaded.kind === "hidden"
            ? { load: "hidden", loadError: null, serverCanManage: false }
            : {
                load: "ready",
                loadError: null,
                settings: loaded.settings,
                catalog: loaded.catalog,
                roles: loaded.roles,
                accountOnly: loaded.accountOnly,
                // Every read above is gated on managing roles: an answer is
                // the live proof of that permission.
                serverCanManage: true,
            }, (error) => ({
            load: "error",
            loadError: publicError("load_failed", error),
            serverCanManage: false,
        }));
    };
    const rt = createFlowRuntime({
        initial,
        access: input.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            void loadEditor(runtime);
            // Who the caller is on the team: what they may grant. A failure leaves
            // account roles locked.
            void runtime.read("caller", (signal) => fs.team.roles.list({ signal }), (teamRoles) => ({ teamRoles }), () => ({ teamRoles: null }));
        },
    });
    const { refuse, run } = createMutations(rt, () => {
        // The host withdrew managing, or the viewer lost the permission and the
        // platform refused the read that would prove it otherwise.
        const view = rt.view();
        return (options.canManage ??
            (holds(view.access, MANAGE_ACCESS_PERMISSION) ||
                rt.state().load !== "hidden"));
    });
    // Another flow changed the roles: show the fresh list, keeping any draft.
    const onOtherChange = () => {
        if (rt.isActive() && rt.state().load === "ready")
            void loadEditor(rt, true);
    };
    const stopListening = onResourceChanged(fs, ACCESS_ROLES_RESOURCE, onOtherChange);
    const changed = () => {
        notifyResourceChanged(fs, ACCESS_ROLES_RESOURCE, onOtherChange);
        options.onChanged?.();
    };
    const ready = () => rt.view().open && rt.state().load === "ready";
    const who = () => authority(rt.state(), rt.view());
    async function putSettings(action, next) {
        const refused = refuse(action);
        if (refused)
            return refused;
        if (!ready() || rt.state().accountOnly)
            return failed(FLOW_ERRORS.notApplicable);
        const result = await run({ action }, (error) => publicError("settings_failed", error), async (op) => {
            const settings = await fs.rbac.settings.update(next);
            // Nothing more is read for a run that ended meanwhile.
            if (!op.live())
                return {};
            // Turning enforcement on seeds the starter roles: read the list again.
            return { settings, roles: await fs.rbac.roles.list() };
        }, (saved) => saved);
        if (result.ok)
            changed();
        return result;
    }
    const actions = {
        setEnabled: ({ enabled }) => putSettings("setEnabled", {
            enabled,
            defaultRoleKey: rt.state().settings.defaultRoleKey ?? null,
        }),
        setDefaultRole: (next = {}) => rt.getSnapshot().data.fullEditor
            ? putSettings("setDefaultRole", {
                enabled: true,
                defaultRoleKey: next.roleKey || null,
            })
            : Promise.resolve(refuse("setDefaultRole") ?? failed(FLOW_ERRORS.notApplicable)),
        async newRole() {
            const refused = refuse("newRole");
            if (refused)
                return refused;
            if (!rt.getSnapshot().data.fullEditor || rt.state().draft)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({
                draft: {
                    mode: "create",
                    roleKey: "",
                    name: "",
                    permissions: [],
                    fullAccess: false,
                    account: false,
                    vocabulary: null,
                },
            });
            return succeeded;
        },
        async editRole(next) {
            const refused = refuse("editRole");
            if (refused)
                return refused;
            const entry = rt
                .getSnapshot()
                .data.roles.find((role) => role.roleKey === next.roleKey);
            const role = rt
                .state()
                .roles.find((candidate) => candidate.roleKey === next.roleKey);
            if (!entry || !role)
                return failed(FLOW_ERRORS.notApplicable);
            // Owner is immutable; an account role needs the caller's own authority.
            if (!entry.canEdit)
                return failed(FLOW_ERRORS.notAllowed);
            rt.update({
                draft: {
                    mode: "edit",
                    roleKey: role.roleKey,
                    name: role.name,
                    permissions: role.permissions.filter((p) => p !== "*"),
                    fullAccess: role.permissions.includes("*"),
                    account: role.kind === "ACCOUNT",
                    vocabulary: role.vocabulary ? [...role.vocabulary] : null,
                },
            });
            return succeeded;
        },
        async updateDraft(next = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const draft = rt.state().draft;
            if (!rt.getSnapshot().can.updateDraft || !ready() || !draft)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({
                draft: {
                    ...draft,
                    // A role's key is fixed once it exists; an account role's name and
                    // kind are fixed too.
                    ...(next.roleKey !== undefined && draft.mode === "create"
                        ? { roleKey: next.roleKey }
                        : {}),
                    ...(next.name !== undefined && !draft.account
                        ? { name: next.name }
                        : {}),
                    ...(next.fullAccess !== undefined && !draft.account
                        ? { fullAccess: next.fullAccess }
                        : {}),
                },
            });
            return succeeded;
        },
        async toggleDraftPermission({ permission }) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const draft = rt.state().draft;
            if (!rt.getSnapshot().can.toggleDraftPermission || !ready() || !draft)
                return failed(FLOW_ERRORS.notApplicable);
            const held = draft.permissions.includes(permission);
            if (draft.account) {
                const { account, grant } = who();
                if (!account || (!held && grant?.(permission) !== true))
                    return failed(FLOW_ERRORS.notAllowed);
            }
            rt.update({
                draft: {
                    ...draft,
                    permissions: held
                        ? draft.permissions.filter((p) => p !== permission)
                        : [...draft.permissions, permission],
                },
            });
            return succeeded;
        },
        async saveRole() {
            const refused = refuse("saveRole");
            if (refused)
                return refused;
            const draft = rt.state().draft;
            if (!ready() || !draft)
                return failed(FLOW_ERRORS.notApplicable);
            // The Owner role is never written, whatever the draft says.
            if (draft.roleKey === OWNER_ROLE_KEY)
                return failed(FLOW_ERRORS.notAllowed);
            const permissions = draftPermissions(draft);
            const { account, grant } = who();
            if (draft.account && (!account || !canGrantAll(grant, permissions)))
                return failed(FLOW_ERRORS.notAllowed);
            if (draftProblem(draft, account, rt.state()) !== null)
                return failed(FLOW_ERRORS.notApplicable);
            const result = await run({ action: "saveRole", id: draft.roleKey }, (error) => draft.account
                ? {
                    code: "save_failed",
                    message: teamRoleErrorMessage(error, "update"),
                }
                : publicError("save_failed", error), async (op) => {
                if (draft.mode === "create") {
                    await fs.rbac.roles.create({
                        roleKey: draft.roleKey.trim(),
                        name: draft.name.trim(),
                        permissions,
                    });
                }
                else if (draft.account) {
                    // Permissions only: an account role cannot be renamed.
                    await fs.rbac.roles.update(draft.roleKey, { permissions });
                }
                else {
                    await fs.rbac.roles.update(draft.roleKey, {
                        name: draft.name.trim(),
                        permissions,
                    });
                }
                // Nothing more is read for a run that ended meanwhile.
                if (!op.live())
                    return null;
                return fs.rbac.roles.list();
            }, (roles) => (roles ? { roles, draft: null } : {}));
            if (result.ok)
                changed();
            return result;
        },
        async cancelEdit() {
            if (rt.state().pending)
                return failed(FLOW_ERRORS.busy);
            rt.update({ draft: null });
            return succeeded;
        },
        async deleteRole(next) {
            const refused = refuse("deleteRole");
            if (refused)
                return refused;
            const entry = rt
                .getSnapshot()
                .data.roles.find((role) => role.roleKey === next.roleKey);
            if (!entry)
                return failed(FLOW_ERRORS.notApplicable);
            if (!entry.canDelete)
                return failed(FLOW_ERRORS.notAllowed);
            // Members holding the role lose it at once, so it waits for `confirm`.
            rt.update({ confirming: { action: "deleteRole", id: next.roleKey } });
            return succeeded;
        },
        async confirm() {
            const confirming = rt.state().confirming;
            if (!confirming?.id)
                return failed(FLOW_ERRORS.notApplicable);
            const refused = refuse("confirm");
            if (refused)
                return refused;
            const id = confirming.id;
            const entry = rt
                .getSnapshot()
                .data.roles.find((role) => role.roleKey === id);
            rt.update({ confirming: null });
            if (!entry?.canDelete)
                return failed(FLOW_ERRORS.notAllowed);
            const result = await run({ action: "deleteRole", id }, (error) => publicError("delete_failed", error), async (op) => {
                await fs.rbac.roles.remove(id);
                // Nothing more is read for a run that ended meanwhile.
                if (!op.live())
                    return {};
                const roles = await fs.rbac.roles.list();
                if (!op.live())
                    return {};
                return { roles, settings: await fs.rbac.settings.get() };
            }, (fresh) => fresh);
            if (result.ok)
                changed();
            return result;
        },
        async cancel() {
            rt.update({ confirming: null });
            return succeeded;
        },
        async dismissError() {
            rt.update({ actionError: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        setOptions(next) {
            if (sameOptions(options, next))
                return;
            options = { canManage: next.canManage, onChanged: next.onChanged };
            rt.update({});
        },
        dispose() {
            stopListening();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: input.businessId,
            organizationId: input.organizationId,
        }),
    };
}
