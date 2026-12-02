import type { FartherShoreClient } from "../client.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the access control flow offers. */
export declare const accessControlActions: Readonly<{
    readonly setEnabled: {
        readonly input: {
            readonly enabled: {
                readonly type: "boolean";
                readonly required: true;
                readonly description: "Whether role permissions are enforced.";
            };
        };
        readonly label: "Enable role-based access";
    };
    readonly setDefaultRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly description: "The role given to members with none assigned. \"\" or omitted means no default.";
            };
        };
        readonly label: "Set the default role";
    };
    readonly newRole: {
        readonly label: "New role";
    };
    readonly editRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The role's key.";
            };
        };
        readonly label: "Edit";
    };
    readonly updateDraft: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly description: "The new role's key.";
            };
            readonly name: {
                readonly type: "string";
                readonly description: "The role's display name.";
            };
            readonly fullAccess: {
                readonly type: "boolean";
                readonly description: "Grant every permission, including future ones.";
            };
        };
        readonly label: "Edit role details";
    };
    readonly toggleDraftPermission: {
        readonly input: {
            readonly permission: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The permission to add or remove.";
            };
        };
        readonly label: "Toggle a permission";
    };
    readonly saveRole: {
        readonly label: "Save changes";
    };
    readonly cancelEdit: {
        readonly label: "Cancel";
    };
    readonly deleteRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The role's key.";
            };
        };
        readonly label: "Delete";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly confirm: {
        readonly label: "Confirm";
    };
    readonly cancel: {
        readonly label: "Cancel";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type AccessControlAction = ActionName<typeof accessControlActions>;
/** Every `AccessControl.*` part and the state attributes it emits. */
export declare const accessControlParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly "load-error": readonly ["code"];
    readonly header: readonly [];
    readonly title: readonly [];
    readonly description: readonly [];
    readonly "enable-button": readonly ["disabled", "pending", "enabled"];
    readonly "action-error": readonly ["code"];
    readonly body: readonly [];
    readonly "default-role": readonly ["disabled"];
    readonly "roles-heading": readonly [];
    readonly "new-role-button": readonly ["disabled"];
    readonly empty: readonly [];
    readonly "role-list": readonly [];
    readonly role: readonly ["kind", "confirming", "pending"];
    readonly "role-summary": readonly [];
    readonly "role-owner-note": readonly [];
    readonly "role-actions": readonly [];
    readonly "role-kind": readonly [];
    readonly "edit-role-button": readonly ["disabled"];
    readonly "delete-role-button": readonly ["disabled", "destructive", "confirm"];
    readonly "delete-role-confirm": readonly [];
    readonly "delete-role-confirm-button": readonly ["destructive"];
    readonly "delete-role-cancel-button": readonly [];
    readonly editor: readonly ["mode", "kind"];
    readonly "editor-title": readonly [];
    readonly "role-key-field": readonly [];
    readonly "role-name-field": readonly ["disabled"];
    readonly "full-access": readonly ["checked"];
    readonly "account-permissions": readonly [];
    readonly "permission-group": readonly [];
    readonly "save-button": readonly ["disabled", "pending"];
    readonly "save-hint": readonly ["problem"];
    readonly "cancel-edit-button": readonly ["disabled"];
}>;
/** Stable codes for this flow's failures. */
export type AccessControlErrorCode = "load_failed" | "settings_failed" | "save_failed" | "delete_failed";
/** Every string the role editor shows. Override any of them through `copy`
 *  on `<AccessControl.Root>` or `useAccessControlFlow({ copy })`. */
export interface AccessControlCopy {
    title: string;
    description: string;
    enable: string;
    disable: string;
    defaultRole: string;
    noDefaultRole: string;
    roles: string;
    newRole: string;
    empty: string;
    fullAccessSummary: string;
    noPermissions: string;
    ownerNote: string;
    accountRole: string;
    edit: string;
    delete: string;
    deleteQuestion: (roleKey: string) => string;
    confirmDeleteGroup: string;
    confirm: string;
    confirmDeleteRole: (roleName: string) => string;
    cancel: string;
    /** Announced once a role is deleted. */
    roleDeleted: (roleName: string) => string;
    newRoleTitle: string;
    editRoleTitle: (roleKey: string) => string;
    roleKey: string;
    roleKeyPlaceholder: string;
    roleKeyHint: string;
    /** Shown next to Save while the draft cannot be saved, one per reason. */
    draftProblems: Readonly<Record<AccessRoleDraftProblem, string>>;
    roleName: string;
    roleNamePlaceholder: string;
    accountRoleNameHint: string;
    fullAccess: string;
    accountPermissions: string;
    saving: string;
    createRole: string;
    saveChanges: string;
    loadError: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<AccessControlErrorCode, string>>;
}
export declare const accessControlCopy: AccessControlCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveAccessControlCopy(overrides?: Partial<AccessControlCopy>): AccessControlCopy;
/** One role in the list, with what the viewer may do to it worked out. */
export interface AccessRoleEntry {
    readonly roleKey: string;
    readonly name: string;
    readonly permissions: readonly string[];
    /** `owner`: immutable. `account`: permissions only. `custom`: everything. */
    readonly kind: "owner" | "account" | "custom";
    /** The role holds the `*` claim. */
    readonly fullAccess: boolean;
    /** The viewer may open this role in the editor. Never true for Owner. */
    readonly canEdit: boolean;
    /** The viewer may delete this role. Never true for Owner or account roles. */
    readonly canDelete: boolean;
}
/** One permission checkbox of an account role being edited. */
export interface AccountPermissionOption {
    readonly permission: string;
    readonly checked: boolean;
    /** The viewer may not change this one (they cannot grant it, or may not
     *  edit account roles at all). */
    readonly locked: boolean;
}
/** The role open in the editor. */
export interface AccessRoleDraft {
    readonly mode: "create" | "edit";
    readonly roleKey: string;
    readonly name: string;
    /** The ticked permissions, sorted. */
    readonly permissions: readonly string[];
    readonly fullAccess: boolean;
    /** Editing an account role: its name is fixed and only permissions save. */
    readonly account: boolean;
    /** The checkboxes of an account role. Empty for any other role. */
    readonly accountOptions: readonly AccountPermissionOption[];
    /** The draft can be saved as it stands. */
    readonly valid: boolean;
    /** Why the draft cannot be saved yet; `null` when it can. */
    readonly problem: AccessRoleDraftProblem | null;
}
/** Why a role draft cannot be saved: the first unmet requirement. */
export type AccessRoleDraftProblem = "role_key" | "name" | "permissions" | "authority";
export interface AccessControlData {
    readonly settings: {
        readonly enabled: boolean;
        readonly defaultRoleKey: string | null;
    };
    /** The roles to list: all of them while enforcement is on, otherwise only
     *  account roles (which apply either way). */
    readonly roles: readonly AccessRoleEntry[];
    /** The roles that can be the default (never an account role). */
    readonly defaultRoleOptions: ReadonlyArray<{
        readonly roleKey: string;
        readonly name: string;
    }>;
    /** The permissions your business makes grantable, grouped by subject. */
    readonly catalog: ReadonlyArray<{
        readonly subject: string;
        readonly title: string;
        readonly permissions: readonly string[];
    }>;
    /** The business does not use roles: only account roles are shown, and
     *  there is no on/off switch, default role or new role. */
    readonly accountOnly: boolean;
    /** Enforcement is on and the business uses roles: the default-role picker
     *  and "New role" apply. */
    readonly fullEditor: boolean;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), `loading`, `hidden` (the business does not use roles
 * or the viewer may not see them), `error` (the read failed), an action in
 * flight (`savingSettings` / `savingRole` / `deletingRole`),
 * `confirmingDelete`, `editing` (a role is open in the editor), `ready`.
 */
export type AccessControlStatus = "closed" | "loading" | "hidden" | "error" | "savingSettings" | "savingRole" | "deletingRole" | "confirmingDelete" | "editing" | "ready";
export interface AccessControlSnapshot extends FlowSnapshot<AccessControlStatus, AccessControlData, AccessControlAction> {
    /** The role open in the editor, or null. */
    readonly draft: AccessRoleDraft | null;
}
/** What the host decides for the flow. */
export interface AccessControlFlowOptions {
    /** Whether the viewer may change settings and roles. Omit it to let the
     *  member's own `team:manage_rbac` decide. */
    canManage?: boolean;
    /** Called after any role or settings change. */
    onChanged?: () => void;
}
export type AccessControlFlow = Flow<AccessControlSnapshot, typeof accessControlActions> & {
    /** Replace the host's options. */
    setOptions(options: AccessControlFlowOptions): void;
};
export interface CreateAccessControlFlowOptions extends AccessControlFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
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
export declare function createAccessControlFlow(input: CreateAccessControlFlowOptions): AccessControlFlow;
