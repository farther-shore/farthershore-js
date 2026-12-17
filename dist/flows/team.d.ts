import type { FartherShoreClient } from "../client.js";
import type { TeamRoleKind } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowError, type FlowPending, type FlowSnapshot } from "./kit/index.js";
import { type SeatActions } from "./team-rules.js";
/** Every action the team flow offers. */
export declare const teamActions: Readonly<{
    readonly updateInviteForm: {
        readonly input: {
            readonly email: {
                readonly type: "string";
                readonly description: "The invitee's email address.";
            };
            readonly teamRole: {
                readonly type: "string";
                readonly description: "The team role the invitee joins with.";
            };
            readonly productRoleKeys: {
                readonly type: "string[]";
                readonly description: "Product roles granted when the invitation is accepted.";
            };
        };
        readonly label: "Edit invitation";
    };
    readonly invite: {
        readonly label: "Send invite";
    };
    readonly revokeInvite: {
        readonly input: {
            readonly inviteId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The invitation's id.";
            };
            readonly confirmed: {
                readonly type: "boolean";
                readonly description: "Skip the confirm step because the member was already asked.";
            };
        };
        readonly label: "Revoke";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly changeMemberRole: {
        readonly input: {
            readonly teamRole: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The team role to give the member.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id.";
            };
        };
        readonly label: "Change role";
    };
    readonly setMemberProductRoles: {
        readonly input: {
            readonly roleKeys: {
                readonly type: "string[]";
                readonly required: true;
                readonly description: "Every product role the member should hold.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id.";
            };
        };
        readonly label: "Change product roles";
    };
    readonly removeMember: {
        readonly input: {
            readonly confirmed: {
                readonly type: "boolean";
                readonly description: "Skip the confirm step because the member was already asked.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id.";
            };
        };
        readonly label: "Remove";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly openRoleCreate: {
        readonly input: {
            readonly scope: {
                readonly type: "string";
                readonly required: true;
                readonly description: "\"team\" for a team role (what a member can do in the account) or \"product\" for a product role (which API routes their access can call).";
            };
        };
        readonly label: "New role";
    };
    readonly openRoleEdit: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The role's key.";
            };
            readonly scope: {
                readonly type: "string";
                readonly required: true;
                readonly description: "\"team\" for a team role (what a member can do in the account) or \"product\" for a product role (which API routes their access can call).";
            };
        };
        readonly label: "Edit permissions";
    };
    readonly createRole: {
        readonly input: {
            readonly name: {
                readonly type: "string";
                readonly required: true;
            };
            readonly key: {
                readonly type: "string";
                readonly required: true;
            };
            readonly permissions: {
                readonly type: "string[]";
                readonly required: true;
            };
            readonly fullAccess: {
                readonly type: "boolean";
                readonly description: "Product roles only: every route, including future ones.";
            };
            readonly scope: {
                readonly type: "string";
                readonly required: true;
                readonly description: "\"team\" for a team role (what a member can do in the account) or \"product\" for a product role (which API routes their access can call).";
            };
        };
        readonly label: "Create role";
    };
    readonly saveRole: {
        readonly input: {
            readonly name: {
                readonly type: "string";
                readonly required: true;
            };
            readonly permissions: {
                readonly type: "string[]";
                readonly required: true;
            };
            readonly fullAccess: {
                readonly type: "boolean";
            };
            readonly nameChanged: {
                readonly type: "boolean";
            };
            readonly permissionsChanged: {
                readonly type: "boolean";
            };
        };
        readonly label: "Save";
    };
    readonly deleteRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The role's key.";
            };
            readonly scope: {
                readonly type: "string";
                readonly required: true;
                readonly description: "\"team\" for a team role (what a member can do in the account) or \"product\" for a product role (which API routes their access can call).";
            };
        };
        readonly label: "Delete role";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly closeRoleEditor: {
        readonly label: "Cancel";
    };
    readonly setProductRolesEnabled: {
        readonly input: {
            readonly enabled: {
                readonly type: "boolean";
                readonly required: true;
            };
        };
        readonly label: "Turn product roles on or off";
    };
    readonly setDefaultProductRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly description: "The default product role. \"\" means none.";
            };
        };
        readonly label: "Set the default product role";
    };
    readonly acceptInvite: {
        readonly input: {
            readonly token: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The token from the invitation link.";
            };
        };
        readonly label: "Accept invitation";
    };
    readonly confirm: {
        readonly label: "Confirm";
    };
    readonly cancel: {
        readonly label: "Keep";
    };
    readonly refresh: {
        readonly label: "Refresh";
    };
}>;
export type TeamAction = ActionName<typeof teamActions>;
/** Every `Team.*` part and the state attributes it emits. */
export declare const teamParts: import("./index.js").PartsDefinition<{
    readonly page: readonly ["status", "access"];
    readonly "read-only-notice": readonly [];
    readonly members: readonly ["loading"];
    readonly "members-title": readonly [];
    readonly "members-description": readonly [];
    readonly "invite-form": readonly ["pending", "invalid"];
    readonly "invite-email": readonly ["invalid", "disabled"];
    readonly "invite-role": readonly ["disabled"];
    readonly "invite-submit": readonly ["disabled", "pending"];
    readonly "invite-error": readonly ["code"];
    readonly "invite-product-roles": readonly ["disabled"];
    readonly "invite-hint": readonly [];
    readonly "invite-link": readonly [];
    readonly "members-unavailable": readonly [];
    readonly "members-error": readonly ["code"];
    readonly "stale-roles-notice": readonly [];
    readonly "members-table": readonly ["loading"];
    readonly "members-body": readonly [];
    readonly "members-loading": readonly [];
    readonly "members-load-error": readonly ["code"];
    readonly "members-empty": readonly [];
    readonly "member-row": readonly ["self", "pending", "confirming"];
    readonly "member-identity": readonly [];
    readonly "member-role": readonly ["locked", "disabled"];
    readonly "member-product-roles": readonly ["disabled"];
    readonly "member-joined": readonly [];
    readonly "member-actions": readonly [];
    readonly "member-last-owner": readonly [];
    readonly "member-remove-button": readonly ["disabled", "destructive", "confirm"];
    readonly "member-remove-confirm": readonly ["pending"];
    readonly "invite-row": readonly ["pending", "confirming"];
    readonly "invite-identity": readonly [];
    readonly "invite-role-label": readonly [];
    readonly "invite-product-role-names": readonly [];
    readonly "invite-sent": readonly [];
    readonly "invite-actions": readonly [];
    readonly "invite-revoke-button": readonly ["destructive", "confirm"];
    readonly "invite-revoke-confirm": readonly ["pending"];
    readonly "members-toast": readonly [];
    readonly invites: readonly ["status", "access"];
    readonly "invites-title": readonly [];
    readonly "invites-description": readonly [];
    readonly "invites-error": readonly ["code"];
    readonly "invites-form": readonly [];
    readonly "invites-email-field": readonly ["disabled"];
    readonly "invites-role-field": readonly ["disabled"];
    readonly "invites-product-roles": readonly ["disabled"];
    readonly "invites-send-button": readonly ["disabled", "pending"];
    readonly "invites-sent-notice": readonly [];
    readonly "invites-pending-list": readonly [];
    readonly "invites-pending": readonly ["pending"];
    readonly "invites-pending-summary": readonly [];
    readonly "invites-revoke-button": readonly ["disabled", "destructive"];
    readonly roles: readonly ["status", "pending"];
    readonly "roles-title": readonly [];
    readonly "roles-description": readonly [];
    readonly "roles-view-only": readonly [];
    readonly "role-create-button": readonly ["disabled"];
    readonly "roles-notice": readonly [];
    readonly "roles-error": readonly ["code"];
    readonly "role-create-form": readonly ["scope", "pending"];
    readonly "role-list": readonly [];
    readonly "role-card": readonly ["kind", "editing", "confirming", "changed"];
    readonly "role-actions": readonly [];
    readonly "role-owner-lock": readonly [];
    readonly "role-edit-button": readonly [];
    readonly "role-delete-button": readonly ["destructive", "confirm"];
    readonly "role-delete-confirm": readonly ["pending"];
    readonly "role-changed-notice": readonly [];
    readonly "role-delete-note": readonly [];
    readonly "role-editor": readonly ["scope", "pending"];
    readonly "product-roles": readonly ["enabled"];
    readonly "product-roles-title": readonly [];
    readonly "product-roles-description": readonly [];
    readonly "product-roles-actions": readonly [];
    readonly "product-role-create-button": readonly [];
    readonly "product-roles-toggle": readonly ["disabled", "enabled"];
    readonly "product-default-role": readonly ["disabled"];
    readonly "product-role-list": readonly [];
    readonly "product-roles-empty": readonly [];
    readonly "roles-toast": readonly [];
    readonly roster: readonly ["loading"];
    readonly "roster-title": readonly [];
    readonly "roster-note": readonly [];
    readonly "roster-action-error": readonly ["code"];
    readonly "roster-loading": readonly [];
    readonly "roster-error": readonly ["code"];
    readonly "roster-list": readonly [];
    readonly "roster-empty": readonly [];
    readonly "roster-row": readonly ["self", "pending"];
    readonly "roster-identity": readonly [];
    readonly "roster-actions": readonly [];
    readonly "roster-role-label": readonly [];
    readonly "roster-role-select": readonly ["disabled"];
    readonly "roster-role": readonly ["locked"];
    readonly "roster-remove-button": readonly ["destructive"];
    readonly invitation: readonly ["status"];
    readonly "invitation-title": readonly [];
    readonly "invitation-accepted": readonly [];
    readonly "invitation-error": readonly ["code"];
    readonly "invitation-hint": readonly [];
    readonly "invitation-accept-button": readonly ["disabled", "pending"];
}>;
/** Stable codes for this flow's failures. */
export type TeamErrorCode = "load_failed" | "email_required" | "email_invalid" | "already_member" | "already_invited" | "invite_failed" | "revoke_failed" | "assign_failed" | "product_roles_failed" | "remove_failed" | "role_create_failed" | "role_save_failed" | "role_delete_failed" | "product_settings_failed" | "default_role_failed" | "token_missing" | "accept_failed";
/** The strings the team parts show. Override any of them through `copy` on
 *  `<Team.Root>` or `useTeamFlow({ copy })`. (The permission editor and the
 *  new-role form keep their built-in wording.) */
export interface TeamCopy {
    readOnlyNotice: string;
    membersTitle: string;
    membersDescription: string;
    inviteForm: string;
    inviteNotice: string;
    emailPlaceholder: string;
    emailLabel: string;
    inviteRoleLabel: string;
    sendInvite: string;
    sending: string;
    errorPrefix: string;
    productRoles: string;
    inviteProductRoles: string;
    inviteHint: string;
    inviteLinkIntro: string;
    /** The standalone invitations card (`Team.Invites`). */
    invitesTitle: string;
    invitesDescription: string;
    invitesEmailLabel: string;
    invitesEmailPlaceholder: string;
    invitesRoleLabel: string;
    invitesSend: string;
    /** The words before the invitation link, once one was sent. */
    invitesSent: string;
    teamUnavailable: string;
    staleRoles: (memberLabels: readonly string[]) => string;
    tableCaption: string;
    columnUser: string;
    columnRole: string;
    columnProductRoles: string;
    columnJoined: string;
    columnActions: string;
    noMembers: string;
    you: string;
    invited: string;
    pendingInviteRoleHint: string;
    sent: (date: string) => string;
    none: string;
    roleFor: (memberLabel: string) => string;
    productRolesFor: (memberLabel: string) => string;
    remove: string;
    removeMember: (memberLabel: string) => string;
    confirmRemoveMember: (memberLabel: string) => string;
    revoke: string;
    revokeInvite: (email: string) => string;
    confirmRevokeInvite: (email: string) => string;
    keep: string;
    working: string;
    lastOwner: string;
    lastOwnerHint: string;
    rolesTitle: string;
    rolesDescription: string;
    rolesViewOnly: string;
    newRole: string;
    roleLimit: (max: number) => string;
    rolesUnavailable: string;
    ownerLock: string;
    editPermissions: string;
    editPermissionsFor: (roleName: string) => string;
    deleteRole: string;
    deleteRoleNamed: (roleName: string) => string;
    confirmDeleteRole: string;
    confirmDeleteRoleNamed: (roleName: string) => string;
    roleChanged: string;
    teamRoleDeleteNote: (memberCount: number) => string;
    productRoleDeleteNote: string;
    builtInRoleNote: string;
    customRoleType: string;
    builtInRoleType: string;
    productRoleType: string;
    productRoleFullAccessType: string;
    newRoleHeading: string;
    newProductRoleHeading: string;
    createRole: string;
    productRolesTitle: string;
    productRolesDescription: string;
    newProductRole: string;
    turnOffProductRoles: string;
    turnOnProductRoles: string;
    defaultProductRole: string;
    noDefaultProductRole: string;
    noProductRoles: string;
    rosterTitle: string;
    rosterYou: string;
    invitationTitle: string;
    invitationAccepted: string;
    invitationHint: string;
    acceptInvitation: string;
    accepting: string;
    loading: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<TeamErrorCode, string>>;
}
export declare const teamCopy: TeamCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveTeamCopy(overrides?: Partial<TeamCopy>): TeamCopy;
/** One option of a team-role select. */
export interface TeamRoleOption {
    readonly value: string;
    readonly label: string;
    /** The role holds a permission the viewer may not grant. */
    readonly disabled: boolean;
}
/** One member of the roster, with what the viewer may do to their seat. */
export interface TeamMemberEntry {
    readonly id: string;
    /** Name, else email, else a labeled short id. */
    readonly label: string;
    /** The member's email, when the label is not already it. */
    readonly email: string | null;
    readonly initials: string;
    /** The team role on the member's seat (the select's value). */
    readonly teamRole: string;
    /** The display name of the role the member HOLDS (Owner for an owner of
     *  the organization, whatever their seat says). */
    readonly roleName: string;
    /** What the viewer may do to this seat, and why not. */
    readonly seat: SeatActions;
    /** The options of this member's role select (always includes the role
     *  they hold). */
    readonly roleOptions: readonly TeamRoleOption[];
    readonly productRoleKeys: readonly string[];
    /** Product roles the member holds that no longer exist. */
    readonly staleRoleKeys: readonly string[];
    /** The member's live product roles as words, for a read-only cell. */
    readonly productRoleNames: readonly string[];
    readonly createdAt: string | null;
    /** The viewer may remove members, but this one is the last owner. */
    readonly lastOwnerLocked: boolean;
}
/** One pending invitation. */
export interface TeamInvitationEntry {
    readonly id: string;
    readonly email: string;
    readonly initials: string;
    readonly teamRole: string;
    readonly roleName: string;
    /** The product roles granted on accept, as keys and as words. */
    readonly productRoleKeys: readonly string[];
    readonly productRoleNames: readonly string[];
    readonly createdAt: string;
}
/** One group of grantable permissions, as the permission editor shows it. */
export interface TeamPermissionGroupEntry {
    readonly id: string;
    readonly title: string;
    readonly permissions: readonly string[];
}
/** One role definition (a team role or a product role). */
export interface TeamRoleEntry {
    readonly key: string;
    readonly name: string;
    /** `owner` / `builtin` / `custom` for a team role; `product` otherwise. */
    readonly kind: TeamRoleKind | "product";
    /** The granted permissions (a product role's `*` is `fullAccess`). */
    readonly permissions: readonly string[];
    readonly fullAccess: boolean;
    /** A built-in team role's platform defaults. */
    readonly defaultPermissions: readonly string[] | null;
    /** Members holding the role (team roles only). */
    readonly memberCount: number | null;
    /** The role is open in the editor / waiting on a delete confirm. While it
     *  is, the fields above are the role AS OPENED, not the live one. */
    readonly editing: boolean;
    readonly confirmingDelete: boolean;
    /** The live role changed since it was opened. */
    readonly changed: boolean;
}
export type TeamRolesReadStatus = "loading" | "ready" | "hidden" | "error";
export interface TeamData {
    /** The viewer may change something on this team. False shows the
     *  read-only notice. */
    readonly viewerCanWrite: boolean;
    /** False when the roster was read but management is unavailable. */
    readonly teamOk: boolean;
    /** The platform's reason when `teamOk` is false. */
    readonly teamUnavailableReason: string | null;
    readonly members: readonly TeamMemberEntry[];
    /** Pending invitations. Empty unless the viewer may invite. */
    readonly invitations: readonly TeamInvitationEntry[];
    /** The product roles a member or invitation can be given. */
    readonly productRoleOptions: ReadonlyArray<{
        roleKey: string;
        name: string;
    }>;
    /** The team roles an invitation (or a role select) offers. */
    readonly roleOptions: readonly TeamRoleOption[];
    /** Every defined team role the viewer may see offered (the compact
     *  roster's select). */
    readonly definedRoleOptions: readonly TeamRoleOption[];
    /** Labels of members holding a product role that no longer exists. */
    readonly staleMemberLabels: readonly string[];
    readonly roles: {
        readonly status: TeamRolesReadStatus;
        /** The viewer may create, edit and delete team roles. */
        readonly manage: boolean;
        readonly list: readonly TeamRoleEntry[];
        readonly groups: readonly TeamPermissionGroupEntry[];
        /** The permissions the viewer may grant. `null` while unknown: grant
         *  nothing. */
        readonly grantable: readonly string[] | null;
        /** No more custom roles can be added. */
        readonly atLimit: boolean;
        readonly maxCustomRoles: number;
    };
    readonly productRoles: {
        readonly status: TeamRolesReadStatus;
        readonly enabled: boolean;
        readonly manage: boolean;
        readonly defaultRoleKey: string;
        readonly list: readonly TeamRoleEntry[];
        readonly groups: readonly TeamPermissionGroupEntry[];
    };
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access); an action in flight, role definitions first
 * (`savingRole`, `creatingRole`, `deletingRole`, `updatingProductRoles`), then
 * a roster row (`changingRole`, `assigningProductRoles`, `removing`,
 * `revoking`), then the invite form (`inviting`, `accepting`); a confirm step
 * (`confirmingRemove`, `confirmingRevoke`, `confirmingDeleteRole`); `loading`;
 * `idle`.
 */
export type TeamStatus = "closed" | "savingRole" | "creatingRole" | "deletingRole" | "updatingProductRoles" | "changingRole" | "assigningProductRoles" | "removing" | "revoking" | "inviting" | "accepting" | "confirmingRemove" | "confirmingRevoke" | "confirmingDeleteRole" | "loading" | "idle";
/** A short message after a successful action. Gone after a few seconds. */
export interface TeamNotice {
    readonly message: string;
}
export interface TeamSnapshot extends FlowSnapshot<TeamStatus, TeamData, TeamAction> {
    /** The action in flight per lane. `pending` is the first of these. */
    readonly lanes: {
        readonly invite: FlowPending<TeamAction> | null;
        readonly members: FlowPending<TeamAction> | null;
        readonly roles: FlowPending<TeamAction> | null;
    };
    /** The last failed roster action / role action, each until the next one
     *  in its lane starts. `errors.action` is the newer of the two. `invites`
     *  is the pending invitations' read, when it failed. */
    readonly sectionErrors: {
        readonly members: FlowError | null;
        readonly roles: FlowError | null;
        readonly invites: FlowError | null;
    };
    /** The roster's first read failed. (`error` is the primary read's.) */
    readonly inviteForm: {
        readonly email: string;
        readonly teamRole: string;
        readonly productRoleKeys: readonly string[];
        /** The token of the invitation just created, to share by hand. */
        readonly link: string | null;
    };
    /** What the role definitions are doing: creating one, or editing /
     *  deleting the role named here. */
    readonly roleEditor: {
        readonly kind: "create";
        readonly scope: "team" | "product";
    } | {
        readonly kind: "edit" | "delete";
        readonly scope: "team" | "product";
        readonly roleKey: string;
    } | null;
    /** A note about the role definitions (for example, an open role that was
     *  deleted elsewhere). */
    readonly rolesNotice: string | null;
    readonly notices: {
        readonly members: TeamNotice | null;
        readonly roles: TeamNotice | null;
    };
    /** The invitation being accepted on this page. */
    readonly invitation: {
        readonly accepted: boolean;
        readonly error: FlowError | null;
    };
}
/** The team flow. Besides the usual store and actions, `onChanged` tells a
 *  host when the roster or the role definitions were changed through it. */
export type TeamFlow = Flow<TeamSnapshot, typeof teamActions> & {
    /** Listen for successful changes: `"members"` after a seat or its roles
     *  changed, `"roles"` after role definitions changed. Returns the
     *  unsubscribe. */
    onChanged(listener: (what: "members" | "roles") => void): () => void;
};
/**
 * Which reads a flow runs:
 * - `all`: the whole team page.
 * - `members`: the roster with invitations.
 * - `roster`: the roster only (no invitations).
 * - `roles`: the role definitions only.
 * - `invites`: the pending invitations and the team roles an invitation can
 *   carry, without the roster (the standalone invitations card).
 * - `invitation`: nothing is read; only `acceptInvite` applies.
 */
export type TeamSections = "all" | "members" | "roster" | "roles" | "invites" | "invitation";
export interface CreateTeamFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
    /** @default "all" */
    sections?: TeamSections;
}
/** The resource name readers of the team share (see kit/resource-signal). */
export declare const TEAM_RESOURCE = "team";
/** Pending invitations: the roster itself is unchanged by one. */
export declare const INVITES_RESOURCE = "invites";
/**
 * Create the team flow for one client and scope.
 *
 * ```ts
 * const flow = createTeamFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.updateInviteForm({ email: "sam@acme.dev" });
 * await flow.actions.invite();
 * await flow.actions.removeMember({ memberId }); // asks first
 * await flow.actions.confirm();
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useTeamFlow()`.
 */
export declare function createTeamFlow(options: CreateTeamFlowOptions): TeamFlow;
