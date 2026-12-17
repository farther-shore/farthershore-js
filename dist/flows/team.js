// The team flow: everything the team surfaces do, with no markup.
//
// Covers the roster (members and pending invitations), inviting, changing a
// member's team role, product-role assignment, removing a member and revoking
// an invitation behind a confirm step, the role definitions (team roles and
// product roles: create, edit, delete behind a confirm step, the product-role
// settings), and accepting an invitation. It is the one flow for inviting
// and for accepting an invitation: the members table's invite bar, the
// standalone invitations card (`sections: "invites"`) and the accept page all
// run it.
//
// WHO MAY DO WHAT comes from the platform's own answer for the caller (the
// roles read: `caller.actions`, `caller.grantable`, `caller.ownerTier`), never
// from a client-side guess. `access.hasPermission` only RESTRICTS it further
// (a host that passes `canManage={false}`), and a missing caller grants
// nothing. The Owner role is immutable here: no action edits, renames or
// deletes it, an owner's seat is changed only by another owner, and the last
// owner is never offered for a change or removal (see ./team-rules.ts).
//
// Three actions may be in flight at once, one per lane: the invite form, a
// roster row, and the role definitions. They were independent before this
// flow existed and a customer may start one while another is still saving.
import { readOptions } from "../cache.js";
import { deleteRoleIntent, openRoleIntent, saveRoleIntent, } from "../components/team-role-intent.js";
import { FartherShoreApiError, toPublicMessage } from "../errors/index.js";
import { memberLabel } from "../member-label.js";
import { MAX_CUSTOM_TEAM_ROLES } from "../team-role-keys.js";
import { ACCESS_ROLES_RESOURCE, TEAM_MEMBERS_RESOURCE, } from "./access-shared.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, holds, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, } from "./kit/index.js";
import { ADMIN_TEAM_ROLE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, EMAIL_PATTERN, initialsFor, isHiddenError, MEMBER_TEAM_ROLE, OWNER_TEAM_ROLE, plural, seatActions, teamRoleErrorMessage, } from "./team-rules.js";
/* ── Actions ───────────────────────────────────────────────────── */
const memberId = {
    memberId: { type: "string", required: true, description: "The member's id." },
};
const roleScope = {
    scope: {
        type: "string",
        required: true,
        description: '"team" for a team role (what a member can do in the account) or "product" for a product role (which API routes their access can call).',
    },
};
const roleRef = {
    ...roleScope,
    roleKey: { type: "string", required: true, description: "The role's key." },
};
const inviteFormFields = {
    email: { type: "string", description: "The invitee's email address." },
    teamRole: {
        type: "string",
        description: "The team role the invitee joins with.",
    },
    productRoleKeys: {
        type: "string[]",
        description: "Product roles granted when the invitation is accepted.",
    },
};
/** Every action the team flow offers. */
export const teamActions = defineActions({
    updateInviteForm: { input: inviteFormFields, label: "Edit invitation" },
    invite: { label: "Send invite" },
    revokeInvite: {
        input: {
            inviteId: {
                type: "string",
                required: true,
                description: "The invitation's id.",
            },
            confirmed: {
                type: "boolean",
                description: "Skip the confirm step because the member was already asked.",
            },
        },
        label: "Revoke",
        destructive: true,
        confirm: true,
    },
    changeMemberRole: {
        input: {
            ...memberId,
            teamRole: {
                type: "string",
                required: true,
                description: "The team role to give the member.",
            },
        },
        label: "Change role",
    },
    setMemberProductRoles: {
        input: {
            ...memberId,
            roleKeys: {
                type: "string[]",
                required: true,
                description: "Every product role the member should hold.",
            },
        },
        label: "Change product roles",
    },
    removeMember: {
        input: {
            ...memberId,
            confirmed: {
                type: "boolean",
                description: "Skip the confirm step because the member was already asked.",
            },
        },
        label: "Remove",
        destructive: true,
        confirm: true,
    },
    openRoleCreate: { input: roleScope, label: "New role" },
    openRoleEdit: { input: roleRef, label: "Edit permissions" },
    createRole: {
        input: {
            ...roleScope,
            name: { type: "string", required: true },
            key: { type: "string", required: true },
            permissions: { type: "string[]", required: true },
            fullAccess: {
                type: "boolean",
                description: "Product roles only: every route, including future ones.",
            },
        },
        label: "Create role",
    },
    saveRole: {
        input: {
            name: { type: "string", required: true },
            permissions: { type: "string[]", required: true },
            fullAccess: { type: "boolean" },
            nameChanged: { type: "boolean" },
            permissionsChanged: { type: "boolean" },
        },
        label: "Save",
    },
    deleteRole: {
        input: roleRef,
        label: "Delete role",
        destructive: true,
        confirm: true,
    },
    closeRoleEditor: { label: "Cancel" },
    setProductRolesEnabled: {
        input: { enabled: { type: "boolean", required: true } },
        label: "Turn product roles on or off",
    },
    setDefaultProductRole: {
        input: {
            roleKey: {
                type: "string",
                description: 'The default product role. "" means none.',
            },
        },
        label: "Set the default product role",
    },
    acceptInvite: {
        input: {
            token: {
                type: "string",
                required: true,
                description: "The token from the invitation link.",
            },
        },
        label: "Accept invitation",
    },
    confirm: { label: "Confirm" },
    cancel: { label: "Keep" },
    refresh: { label: "Refresh" },
});
const INVITE_PERMISSION = "team:invite";
const CHANGE_ROLE_PERMISSION = "team:change_role";
const PRODUCT_ROLE_PERMISSION = "team:assign_product_role";
const REMOVE_PERMISSION = "team:remove_member";
const MANAGE_ROLES_PERMISSION = "team:manage_rbac";
/** The permission each action needs. The platform's answer for the caller
 *  must list it, and `access.hasPermission` must not restrict it. */
const ACTION_PERMISSIONS = {
    updateInviteForm: "always",
    invite: INVITE_PERMISSION,
    revokeInvite: INVITE_PERMISSION,
    changeMemberRole: CHANGE_ROLE_PERMISSION,
    setMemberProductRoles: PRODUCT_ROLE_PERMISSION,
    removeMember: REMOVE_PERMISSION,
    openRoleCreate: MANAGE_ROLES_PERMISSION,
    openRoleEdit: MANAGE_ROLES_PERMISSION,
    createRole: MANAGE_ROLES_PERMISSION,
    saveRole: MANAGE_ROLES_PERMISSION,
    deleteRole: MANAGE_ROLES_PERMISSION,
    closeRoleEditor: "always",
    setProductRolesEnabled: MANAGE_ROLES_PERMISSION,
    setDefaultProductRole: MANAGE_ROLES_PERMISSION,
    acceptInvite: "always",
    confirm: "always",
    cancel: "always",
    refresh: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Team.*` part and the state attributes it emits. */
export const teamParts = defineParts("team", {
    page: ["status", "access"],
    "read-only-notice": [],
    // Members
    members: ["loading"],
    "members-title": [],
    "members-description": [],
    "invite-form": ["pending", "invalid"],
    "invite-email": ["invalid", "disabled"],
    "invite-role": ["disabled"],
    "invite-submit": ["disabled", "pending"],
    "invite-error": ["code"],
    "invite-product-roles": ["disabled"],
    "invite-hint": [],
    "invite-link": [],
    "members-unavailable": [],
    "members-error": ["code"],
    "stale-roles-notice": [],
    "members-table": ["loading"],
    "members-body": [],
    "members-loading": [],
    "members-load-error": ["code"],
    "members-empty": [],
    "member-row": ["self", "pending", "confirming"],
    "member-identity": [],
    "member-role": ["locked", "disabled"],
    "member-product-roles": ["disabled"],
    "member-joined": [],
    "member-actions": [],
    "member-last-owner": [],
    "member-remove-button": ["disabled", "destructive", "confirm"],
    "member-remove-confirm": ["pending"],
    "invite-row": ["pending", "confirming"],
    "invite-identity": [],
    "invite-role-label": [],
    "invite-product-role-names": [],
    "invite-sent": [],
    "invite-actions": [],
    "invite-revoke-button": ["destructive", "confirm"],
    "invite-revoke-confirm": ["pending"],
    "members-toast": [],
    // The standalone invitations card
    invites: ["status", "access"],
    "invites-title": [],
    "invites-description": [],
    "invites-error": ["code"],
    "invites-form": [],
    "invites-email-field": ["disabled"],
    "invites-role-field": ["disabled"],
    "invites-product-roles": ["disabled"],
    "invites-send-button": ["disabled", "pending"],
    "invites-sent-notice": [],
    "invites-pending-list": [],
    "invites-pending": ["pending"],
    "invites-pending-summary": [],
    "invites-revoke-button": ["disabled", "destructive"],
    // Roles
    roles: ["status", "pending"],
    "roles-title": [],
    "roles-description": [],
    "roles-view-only": [],
    "role-create-button": ["disabled"],
    "roles-notice": [],
    "roles-error": ["code"],
    "role-create-form": ["scope", "pending"],
    "role-list": [],
    "role-card": ["kind", "editing", "confirming", "changed"],
    "role-actions": [],
    "role-owner-lock": [],
    "role-edit-button": [],
    "role-delete-button": ["destructive", "confirm"],
    "role-delete-confirm": ["pending"],
    "role-changed-notice": [],
    "role-delete-note": [],
    "role-editor": ["scope", "pending"],
    "product-roles": ["enabled"],
    "product-roles-title": [],
    "product-roles-description": [],
    "product-roles-actions": [],
    "product-role-create-button": [],
    "product-roles-toggle": ["disabled", "enabled"],
    "product-default-role": ["disabled"],
    "product-role-list": [],
    "product-roles-empty": [],
    "roles-toast": [],
    // The compact roster
    roster: ["loading"],
    "roster-title": [],
    "roster-note": [],
    "roster-action-error": ["code"],
    "roster-loading": [],
    "roster-error": ["code"],
    "roster-list": [],
    "roster-empty": [],
    "roster-row": ["self", "pending"],
    "roster-identity": [],
    "roster-actions": [],
    "roster-role-label": [],
    "roster-role-select": ["disabled"],
    "roster-role": ["locked"],
    "roster-remove-button": ["destructive"],
    // Accepting an invitation
    invitation: ["status"],
    "invitation-title": [],
    "invitation-accepted": [],
    "invitation-error": ["code"],
    "invitation-hint": [],
    "invitation-accept-button": ["disabled", "pending"],
});
export const teamCopy = Object.freeze({
    readOnlyNotice: "You have read-only access to this team. Ask an owner or admin to manage members.",
    membersTitle: "Members",
    membersDescription: "Everyone with access to this subscription, and the invites still waiting to be accepted.",
    inviteForm: "Invite a teammate",
    inviteNotice: "This person will receive an email invitation.",
    emailPlaceholder: "name@company.com",
    emailLabel: "Email address",
    inviteRoleLabel: "Role for the invite",
    sendInvite: "Send invite",
    sending: "Sending…",
    errorPrefix: "Error: ",
    productRoles: "Product roles",
    inviteProductRoles: "Product roles for the invite",
    inviteHint: "They join with this role once they accept — the link alone never grants access.",
    inviteLinkIntro: "If the email doesn't arrive, share this link:",
    invitesTitle: "Invite teammates",
    invitesDescription: "Send an email invitation. The teammate joins with the role you pick once they accept — the link alone never grants access.",
    invitesEmailLabel: "Email",
    invitesEmailPlaceholder: "teammate@example.com",
    invitesRoleLabel: "Role",
    invitesSend: "Send invitation",
    invitesSent: "Invitation sent. Share this link if the email doesn't arrive:",
    teamUnavailable: "Your team could not be loaded. Changes are disabled until the page refreshes.",
    staleRoles: (labels) => `${labels.join(", ")} ${labels.length === 1 ? "has" : "have"} product roles that no longer exist (struck through below). They grant nothing — assign another role to restore access.`,
    tableCaption: "Team members",
    columnUser: "User",
    columnRole: "Role",
    columnProductRoles: "Product roles",
    columnJoined: "Joined",
    columnActions: "Actions",
    noMembers: "No team members yet.",
    you: "You",
    invited: "Invited",
    pendingInviteRoleHint: "Pending invites keep the role they were sent with",
    sent: (date) => `Sent ${date}`,
    none: "—",
    roleFor: (label) => `Role for ${label}`,
    productRolesFor: (label) => `Product roles for ${label}`,
    remove: "Remove",
    removeMember: (label) => `Remove ${label}`,
    confirmRemoveMember: (label) => `Confirm removing ${label}`,
    revoke: "Revoke",
    revokeInvite: (email) => `Revoke the invite for ${email}`,
    confirmRevokeInvite: (email) => `Confirm revoking the invite for ${email}`,
    keep: "Keep",
    working: "Working…",
    lastOwner: "Last owner",
    lastOwnerHint: "The last owner can't be removed",
    rolesTitle: "Roles & permissions",
    rolesDescription: "A member's team role sets what they can do in this account — billing, API keys, invites and team settings. Everyone holds one, and owners always have every permission.",
    rolesViewOnly: "You can view roles. Ask an owner or admin to change them.",
    newRole: "+ New role",
    roleLimit: (max) => `A team can have up to ${max} custom roles`,
    rolesUnavailable: "Roles could not be loaded. Refresh to try again.",
    ownerLock: "Always every permission",
    editPermissions: "Edit permissions",
    editPermissionsFor: (name) => `Edit permissions for ${name}`,
    deleteRole: "Delete",
    deleteRoleNamed: (name) => `Delete the ${name} role`,
    confirmDeleteRole: "Delete role",
    confirmDeleteRoleNamed: (name) => `Confirm deleting the ${name} role`,
    roleChanged: "This role changed while this action was open.",
    teamRoleDeleteNote: (count) => count > 0
        ? `Its ${plural(count, "member moves", "members move")} to Member.`
        : "Nobody holds this role.",
    productRoleDeleteNote: "Members holding this role lose it.",
    builtInRoleNote: "Built-in roles keep their name — only their permissions can be narrowed or restored.",
    customRoleType: "Custom role",
    builtInRoleType: "Built-in role",
    productRoleType: "Product role",
    productRoleFullAccessType: "Product role · full access",
    newRoleHeading: "New role",
    newProductRoleHeading: "New product role",
    createRole: "Create role",
    productRolesTitle: "Product roles",
    productRolesDescription: "Product roles limit which of this product's API routes a member's access can call. They're separate from team roles, and a member can hold several.",
    newProductRole: "+ New product role",
    turnOffProductRoles: "Turn off",
    turnOnProductRoles: "Turn on product roles",
    defaultProductRole: "Default product role for members without one",
    noDefaultProductRole: "None — members without a role are locked out",
    noProductRoles: "No product roles yet.",
    rosterTitle: "Team",
    rosterYou: "you",
    invitationTitle: "Accept your invitation",
    invitationAccepted: "You've joined the team. You now have access to this subscription.",
    invitationHint: "You're signed in. Accept to join the team — your email must match the address the invitation was sent to.",
    acceptInvitation: "Accept invitation",
    accepting: "Accepting…",
    loading: "Loading",
    errors: Object.freeze({}),
});
/** Merge copy overrides onto the defaults. */
export function resolveTeamCopy(overrides) {
    if (!overrides)
        return teamCopy;
    return {
        ...teamCopy,
        ...overrides,
        errors: { ...teamCopy.errors, ...overrides.errors },
    };
}
const LOAD_FALLBACK = "We couldn't load your team. Please try again.";
/* ── Implementation ────────────────────────────────────────────── */
/** The resource name readers of the team share (see kit/resource-signal). */
export const TEAM_RESOURCE = "team";
/** Pending invitations: the roster itself is unchanged by one. */
export const INVITES_RESOURCE = "invites";
// The roster and the role definitions are also shown by the access flows
// (member roles, the role editor), which share these two names: a change made
// in either place refreshes the other.
const MEMBERS_CHANGED = [TEAM_RESOURCE, TEAM_MEMBERS_RESOURCE];
const ROLES_CHANGED = [TEAM_RESOURCE, ACCESS_ROLES_RESOURCE];
const initial = () => ({
    team: null,
    teamLoading: true,
    teamError: null,
    selfId: null,
    roles: null,
    rolesLoading: true,
    rolesFailure: null,
    callerCleared: false,
    invites: [],
    invitesError: null,
    product: null,
    productLoading: true,
    productFailure: null,
    email: "",
    inviteRole: MEMBER_TEAM_ROLE,
    inviteGrants: [],
    inviteLink: null,
    inviteError: null,
    invitePending: null,
    membersPending: null,
    rolesPending: null,
    confirming: null,
    membersError: null,
    rolesError: null,
    lastError: null,
    roleMode: null,
    rolesNotice: null,
    membersToast: null,
    rolesToast: null,
    accepted: false,
    acceptError: null,
});
const hasMembers = (sections) => sections === "all" || sections === "members" || sections === "roster";
const hasInvites = (sections) => sections === "all" || sections === "members" || sections === "invites";
const hasRoles = (sections) => sections === "all" || sections === "roles";
const teamOkOf = (state) => state.team?.ok !== false;
/** The caller as the ROSTER sees them (nothing while being re-read). */
const callerRolesOf = (state) => state.callerCleared ? null : state.roles;
function limits(view) {
    return resolveCan(view.access, ACTION_PERMISSIONS);
}
function resolveTeamCan(state, view) {
    const can = limits(view);
    const caller = callerRolesOf(state);
    const teamOk = teamOkOf(state);
    can.invite &&= teamOk && callerCan(caller, INVITE_PERMISSION);
    can.revokeInvite = can.invite;
    can.changeMemberRole &&= teamOk && callerCan(caller, CHANGE_ROLE_PERMISSION);
    can.setMemberProductRoles &&=
        teamOk && callerCan(caller, PRODUCT_ROLE_PERMISSION);
    can.removeMember &&= teamOk && callerCan(caller, REMOVE_PERMISSION);
    const teamManage = can.openRoleCreate && callerCan(state.roles, MANAGE_ROLES_PERMISSION);
    const productManage = can.openRoleCreate && state.product !== null;
    const manageRoles = teamManage || productManage;
    can.openRoleCreate = manageRoles;
    can.openRoleEdit = manageRoles;
    can.createRole = manageRoles;
    can.saveRole = manageRoles;
    can.deleteRole = manageRoles;
    can.setProductRolesEnabled = productManage;
    can.setDefaultProductRole = productManage;
    const confirming = confirmingOf(state);
    can.confirm = confirming !== null && can[confirming.action];
    return can;
}
function confirmingOf(state) {
    if (state.confirming)
        return state.confirming;
    return state.roleMode?.kind === "delete"
        ? { action: "deleteRole", id: state.roleMode.intent.roleKey }
        : null;
}
function roleNameIn(roles, key) {
    return (roles?.roles.find((role) => role.key === key)?.name ??
        BUILT_IN_TEAM_ROLE_NAMES[key] ??
        key);
}
function toMembersData(state, view, can) {
    const base = limits(view);
    const caller = callerRolesOf(state);
    const teamOk = teamOkOf(state);
    const members = state.team?.members ?? [];
    const productRoleOptions = teamOk ? (state.team?.availableRoles ?? []) : [];
    const authority = callerAuthority(caller);
    const option = (key) => {
        const role = caller?.roles.find((entry) => entry.key === key);
        return {
            value: key,
            label: roleNameIn(caller, key),
            // A missing role definition or ceiling cannot authorize an option.
            disabled: !role || !canGrantAll(authority, role.permissions),
        };
    };
    const ownerTier = caller?.caller?.ownerTier === true;
    // Owner is offered only to owners (only they may promote to it); then the
    // built-ins, then custom roles in the platform's order (by name).
    const roleOptions = [
        ...(teamOk && ownerTier ? [option(OWNER_TEAM_ROLE)] : []),
        option(ADMIN_TEAM_ROLE),
        option(MEMBER_TEAM_ROLE),
        ...(caller?.roles ?? [])
            .filter((role) => role.kind === "custom")
            .map((role) => option(role.key)),
    ];
    const seatCtx = {
        selfId: state.selfId,
        members,
        roles: caller,
        changesOffered: teamOk && base.changeMemberRole,
        removalOffered: teamOk && base.removeMember,
    };
    const productName = (key) => productRoleOptions.find((role) => role.roleKey === key)?.name ?? key;
    return {
        members: members.map((member) => {
            const label = memberLabel(member);
            const seat = seatActions(member, seatCtx);
            return {
                id: member.id,
                label,
                email: typeof member.email === "string" && member.email !== label
                    ? member.email
                    : null,
                initials: initialsFor(label),
                teamRole: member.teamRole,
                roleName: roleNameIn(caller, seat.teamRole),
                seat,
                roleOptions: roleOptions.some((o) => o.value === member.teamRole)
                    ? roleOptions
                    : [...roleOptions, { ...option(member.teamRole), disabled: true }],
                productRoleKeys: member.businessRoleKeys,
                staleRoleKeys: member.staleRoleKeys,
                productRoleNames: member.businessRoleKeys
                    .filter((key) => !member.staleRoleKeys.includes(key))
                    .map(productName),
                createdAt: member.createdAt ?? null,
                lastOwnerLocked: can.removeMember && seat.lastOwner,
            };
        }),
        // Pending invitations are a manager's view; a late list answer never
        // leaks them to a viewer whose gate closed meanwhile.
        invitations: (can.invite ? state.invites : [])
            .filter((invite) => invite.status.toLowerCase() === "pending")
            .map((invite) => ({
            id: invite.id,
            email: invite.email,
            initials: initialsFor(invite.email),
            teamRole: invite.teamRole,
            roleName: roleNameIn(caller, invite.teamRole),
            productRoleKeys: [...invite.businessRoleKeys],
            productRoleNames: invite.businessRoleKeys.map(productName),
            createdAt: invite.createdAt,
        })),
        productRoleOptions,
        roleOptions,
        definedRoleOptions: (caller?.roles ?? [])
            .filter((role) => role.kind !== "owner" || ownerTier)
            .map((role) => ({
            value: role.key,
            label: role.name,
            disabled: !canGrantAll(authority, role.permissions),
        })),
        staleMemberLabels: members
            .filter((member) => member.staleRoleKeys.length > 0)
            .map((member) => memberLabel(member)),
    };
}
function toRolesData(state, view) {
    const base = limits(view).openRoleCreate;
    const teamRoles = state.roles;
    const mode = state.roleMode;
    const intent = mode && mode.kind !== "create" ? mode.intent : null;
    const manage = base && callerCan(teamRoles, MANAGE_ROLES_PERMISSION);
    const productManage = base && state.product !== null;
    const live = teamRoles?.roles ?? [];
    const product = state.product;
    return {
        roles: {
            status: teamRoles
                ? "ready"
                : state.rolesLoading
                    ? "loading"
                    : (state.rolesFailure ?? "error"),
            manage,
            list: live.map((liveRole) => {
                const opened = intent?.scope === "team" && intent.roleKey === liveRole.key
                    ? intent
                    : null;
                const role = opened?.display ?? liveRole;
                return {
                    key: role.key,
                    name: role.name,
                    kind: role.kind,
                    permissions: [...role.permissions],
                    fullAccess: role.kind === "owner",
                    defaultPermissions: role.defaultPermissions
                        ? [...role.defaultPermissions]
                        : null,
                    memberCount: role.memberCount,
                    editing: manage && mode?.kind === "edit" && opened !== null,
                    confirmingDelete: mode?.kind === "delete" && opened !== null,
                    changed: opened !== null &&
                        (opened.revision !== liveRole.revision ||
                            role.memberCount !== liveRole.memberCount),
                };
            }),
            groups: (teamRoles?.catalog ?? []).map((group) => ({
                id: group.resource,
                title: group.title,
                permissions: [...group.permissions],
            })),
            grantable: teamRoles?.caller ? [...teamRoles.caller.grantable] : null,
            atLimit: live.filter((role) => role.kind === "custom").length >=
                MAX_CUSTOM_TEAM_ROLES,
            maxCustomRoles: MAX_CUSTOM_TEAM_ROLES,
        },
        productRoles: {
            status: product
                ? "ready"
                : state.productLoading
                    ? "loading"
                    : (state.productFailure ?? "error"),
            enabled: product?.settings.enabled === true,
            manage: productManage,
            defaultRoleKey: product?.settings.defaultRoleKey ?? "",
            list: (product?.roles ?? []).map((liveRole) => {
                const opened = intent?.scope === "product" && intent.roleKey === liveRole.roleKey
                    ? intent
                    : null;
                const role = opened?.display ?? liveRole;
                return {
                    key: role.roleKey,
                    name: role.name,
                    kind: "product",
                    permissions: role.permissions.filter((p) => p !== "*"),
                    fullAccess: role.permissions.includes("*"),
                    defaultPermissions: null,
                    memberCount: null,
                    editing: productManage && mode?.kind === "edit" && opened !== null,
                    confirmingDelete: mode?.kind === "delete" && opened !== null,
                    changed: opened !== null &&
                        (role.name !== liveRole.name ||
                            role.permissions.join("\0") !== liveRole.permissions.join("\0")),
                };
            }),
            groups: (product?.catalog ?? []).map((entry) => ({
                id: entry.subject,
                title: entry.title ?? entry.subject,
                permissions: [...entry.permissions],
            })),
        },
    };
}
const EMPTY_DATA = {
    viewerCanWrite: false,
    teamOk: true,
    teamUnavailableReason: null,
    members: [],
    invitations: [],
    productRoleOptions: [],
    roleOptions: [],
    definedRoleOptions: [],
    staleMemberLabels: [],
    roles: {
        status: "loading",
        manage: false,
        list: [],
        groups: [],
        grantable: null,
        atLimit: false,
        maxCustomRoles: MAX_CUSTOM_TEAM_ROLES,
    },
    productRoles: {
        status: "loading",
        enabled: false,
        manage: false,
        defaultRoleKey: "",
        list: [],
        groups: [],
    },
};
const PENDING_STATUS = {
    saveRole: "savingRole",
    createRole: "creatingRole",
    deleteRole: "deletingRole",
    setProductRolesEnabled: "updatingProductRoles",
    setDefaultProductRole: "updatingProductRoles",
    changeMemberRole: "changingRole",
    setMemberProductRoles: "assigningProductRoles",
    removeMember: "removing",
    revokeInvite: "revoking",
    invite: "inviting",
    acceptInvite: "accepting",
};
const CONFIRM_STATUS = {
    removeMember: "confirmingRemove",
    revokeInvite: "confirmingRevoke",
    deleteRole: "confirmingDeleteRole",
};
function derive(sections, state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    const can = resolveTeamCan(state, view);
    const pending = open
        ? (state.rolesPending ?? state.membersPending ?? state.invitePending)
        : null;
    const confirming = open ? confirmingOf(state) : null;
    const primaryLoading = hasMembers(sections)
        ? state.teamLoading
        : hasRoles(sections)
            ? state.rolesLoading
            : false;
    const status = !open
        ? "closed"
        : pending
            ? (PENDING_STATUS[pending.action] ?? "idle")
            : confirming
                ? (CONFIRM_STATUS[confirming.action] ?? "idle")
                : primaryLoading
                    ? "loading"
                    : "idle";
    const caller = callerRolesOf(state);
    const base = limits(view);
    const mode = state.roleMode;
    return {
        status,
        data: open
            ? {
                viewerCanWrite: (base.invite && callerCan(caller, INVITE_PERMISSION)) ||
                    (base.changeMemberRole &&
                        callerCan(caller, CHANGE_ROLE_PERMISSION)) ||
                    (base.setMemberProductRoles &&
                        callerCan(caller, PRODUCT_ROLE_PERMISSION)) ||
                    (base.openRoleCreate &&
                        callerCan(caller, MANAGE_ROLES_PERMISSION)) ||
                    (base.removeMember && callerCan(caller, REMOVE_PERMISSION)),
                teamOk: teamOkOf(state),
                teamUnavailableReason: state.team?.error ?? null,
                ...toMembersData(state, view, can),
                ...toRolesData(state, view),
            }
            : EMPTY_DATA,
        loading: open ? primaryLoading : unsettled,
        error: open ? state.teamError : null,
        pending,
        confirming,
        errors: {
            action: !open
                ? null
                : state.lastError === "roles"
                    ? (state.rolesError ?? state.membersError)
                    : (state.membersError ?? state.rolesError),
            fields: open && state.inviteError ? { email: state.inviteError } : {},
        },
        can,
        access: view.level,
        lanes: {
            invite: open ? state.invitePending : null,
            members: open ? state.membersPending : null,
            roles: open ? state.rolesPending : null,
        },
        sectionErrors: {
            members: open ? state.membersError : null,
            roles: open ? state.rolesError : null,
            invites: open && can.invite ? state.invitesError : null,
        },
        inviteForm: {
            email: open ? state.email : "",
            teamRole: open ? state.inviteRole : MEMBER_TEAM_ROLE,
            productRoleKeys: open ? [...state.inviteGrants] : [],
            link: open ? state.inviteLink : null,
        },
        roleEditor: !open || mode === null
            ? null
            : mode.kind === "create"
                ? { kind: "create", scope: mode.scope }
                : {
                    kind: mode.kind,
                    scope: mode.intent.scope,
                    roleKey: mode.intent.roleKey,
                },
        rolesNotice: open ? state.rolesNotice : null,
        notices: {
            members: open && state.membersToast ? { message: state.membersToast } : null,
            roles: open && state.rolesToast ? { message: state.rolesToast } : null,
        },
        invitation: {
            accepted: open && state.accepted,
            error: open ? state.acceptError : null,
        },
    };
}
const TOAST_MS = 3200;
const ROLE_GONE = "This role is no longer available. The action was closed.";
function isRevisionConflict(error) {
    return (error instanceof FartherShoreApiError &&
        error.status === 409 &&
        error.code === "ROLE_VERSION_CONFLICT");
}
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
export function createTeamFlow(options) {
    const { fs } = options;
    const sections = options.sections ?? "all";
    const changeListeners = new Set();
    const toastTimers = {};
    let invitesWanted = false;
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive: (state, view) => derive(sections, state, view),
        scope: () => clientScope(fs),
        load(runtime) {
            invitesWanted = false;
            if (hasMembers(sections)) {
                void loadTeam(runtime);
                // Until the caller is named, any row could be their own.
                void runtime.read("me", (signal) => fs.me({ signal }), (me) => ({ selfId: me?.member?.userExternalId ?? null }));
            }
            if (hasMembers(sections) || hasRoles(sections) || sections === "invites")
                void loadRoles(runtime);
            if (hasRoles(sections))
                void loadProduct(runtime);
        },
    });
    /* ── reads ─────────────────────────────────────────────────── */
    function loadTeam(runtime = rt, fresh = false) {
        if (!hasMembers(sections))
            return Promise.resolve();
        runtime.update({ teamLoading: true, teamError: null });
        return runtime
            .read("team", (signal) => fs.team.list(readOptions(signal, fresh)), (team) => ({ team, teamLoading: false, teamError: null }), (error) => ({
            team: null,
            teamLoading: false,
            teamError: {
                code: "load_failed",
                message: toPublicMessage(error, LOAD_FALLBACK),
            },
        }))
            .then(() => syncInvites(fresh));
    }
    function loadRoles(runtime = rt, fresh = false) {
        runtime.update({ rolesLoading: true });
        return runtime
            .read("roles", (signal) => fs.team.roles.list(readOptions(signal, fresh)), (roles) => ({
            roles,
            rolesLoading: false,
            rolesFailure: null,
            callerCleared: false,
            ...closeIfGone("team", roles.roles, (role) => role.key),
        }), (error) => ({
            roles: null,
            rolesLoading: false,
            rolesFailure: isHiddenError(error) ? "hidden" : "error",
            callerCleared: false,
        }))
            .then(() => syncInvites(fresh));
    }
    /** Re-read the caller's standing after a role write. Until it lands the
     *  roster offers nothing: the write may have changed what they may do. */
    function refreshCaller(fresh = false) {
        rt.update({ callerCleared: true });
        syncInvites();
        return loadRoles(rt, fresh);
    }
    function loadProduct(runtime = rt, fresh = false) {
        if (!hasRoles(sections))
            return Promise.resolve();
        runtime.update({ productLoading: true });
        return runtime.read("product", async (signal) => {
            const options = readOptions(signal, fresh);
            const settings = await fs.rbac.settings.get(options);
            const [catalog, roles] = await Promise.all([
                fs.rbac.catalog(options),
                fs.rbac.roles.list(options),
            ]);
            return {
                settings,
                catalog,
                roles: roles.filter((role) => role.kind === undefined || role.kind === "CUSTOM"),
            };
        }, (product) => ({
            product,
            productLoading: false,
            productFailure: null,
            ...closeIfGone("product", product.roles, (role) => role.roleKey),
        }), (error) => ({
            product: null,
            productLoading: false,
            productFailure: isHiddenError(error) ? "hidden" : "error",
        }));
    }
    /** An open edit / delete whose role no longer exists is closed. */
    function closeIfGone(scope, roles, keyOf) {
        const mode = rt.state().roleMode;
        if (!mode || mode.kind === "create" || mode.intent.scope !== scope)
            return {};
        return roles.some((role) => keyOf(role) === mode.intent.roleKey)
            ? {}
            : { roleMode: null, rolesNotice: ROLE_GONE };
    }
    function loadInvites(fresh = false) {
        return rt.read("invites", (signal) => fs.team.invites.list(readOptions(signal, fresh)), (invites) => ({ invites, invitesError: null }), (error) => ({
            invites: [],
            invitesError: {
                code: "load_failed",
                message: toPublicMessage(error, "Failed to load pending invitations"),
            },
        }));
    }
    /** Invitations are read only while the viewer may invite. */
    function syncInvites(fresh = false) {
        if (!hasInvites(sections) || !rt.isActive())
            return;
        const want = rt.getSnapshot().can.invite;
        if (want === invitesWanted)
            return;
        invitesWanted = want;
        if (want) {
            rt.update({ invites: [], invitesError: null });
            void loadInvites(fresh);
        }
    }
    /* ── change notification ───────────────────────────────────── */
    function refreshAll(fresh = false) {
        if (!rt.isActive())
            return;
        if (hasMembers(sections)) {
            void loadTeam(rt, fresh);
            void refreshCaller(fresh);
        }
        else if (hasRoles(sections))
            void loadRoles(rt, fresh);
        if (hasRoles(sections))
            void loadProduct(rt, fresh);
        if (sections === "invites") {
            // The invitations card re-reads the list another surface changed,
            // and the caller's standing with it.
            if (rt.getSnapshot().can.invite)
                void loadInvites(fresh);
            void loadRoles(rt, fresh);
        }
    }
    const onOtherChange = () => refreshAll();
    const onInvitesChange = () => {
        if (rt.isActive() && invitesWanted)
            void loadInvites();
    };
    const stops = [
        onResourceChanged(fs, TEAM_RESOURCE, onOtherChange),
        onResourceChanged(fs, TEAM_MEMBERS_RESOURCE, onOtherChange),
        onResourceChanged(fs, ACCESS_ROLES_RESOURCE, onOtherChange),
        onResourceChanged(fs, INVITES_RESOURCE, onInvitesChange),
    ];
    const stopListening = () => {
        for (const stop of stops)
            stop();
    };
    function emit(what) {
        for (const listener of [...changeListeners])
            listener(what);
        notifyResourceChanged(fs, what === "members" ? MEMBERS_CHANGED : ROLES_CHANGED, onOtherChange);
    }
    /** A seat changed: role member counts and the caller may have too. */
    function membersChanged() {
        if (hasRoles(sections)) {
            void loadRoles();
            void loadProduct();
        }
        emit("members");
    }
    /** Role definitions changed: the roster's selects and the caller's
     *  standing are re-read. */
    function rolesChanged() {
        if (hasMembers(sections)) {
            void loadTeam();
            void refreshCaller();
        }
        emit("roles");
    }
    function toast(section, message) {
        const key = section === "members" ? "membersToast" : "rolesToast";
        const timer = toastTimers[section];
        if (timer)
            clearTimeout(timer);
        rt.update({ [key]: message });
        toastTimers[section] = setTimeout(() => rt.update({ [key]: null }), TOAST_MS);
    }
    /* ── action plumbing ───────────────────────────────────────── */
    /** The checks every mutating action starts with. */
    function refuse(action, lane) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (rt.state()[lane])
            return failed(FLOW_ERRORS.busy);
        return null;
    }
    /**
     * What a run of `action` needs besides write access: its permission from
     * the access the host gave, and the platform not having said since that
     * the caller may no longer do it. An answer that is being read again, or
     * a read that failed, is not a "no": only a fresh answer without the
     * permission ends the run.
     */
    const stillMay = (action) => () => {
        const permission = ACTION_PERMISSIONS[action];
        if (permission === "always")
            return true;
        if (!holds(rt.view().access, permission))
            return false;
        const state = rt.state();
        const refused = state.roles !== null && !callerCan(state.roles, permission);
        // Managing roles has two grounds: the team's, or the product's.
        return permission === MANAGE_ROLES_PERMISSION
            ? !refused || state.product !== null
            : !refused;
    };
    /** Run one roster mutation. `after` runs only if the flow has stayed open,
     *  on the same organization, with the viewer still allowed, since the
     *  mutation started. */
    async function runMember(pending, code, copy, call, after) {
        const op = rt.operation({
            lane: "members",
            requires: stillMay(pending.action),
        });
        rt.update({ membersPending: pending, membersError: null });
        try {
            await call();
            if (!op.live())
                return failed(FLOW_ERRORS.disposed);
            await after(op);
            // `after` may have read again: the customer can have switched
            // organization, or lost the permission, while that was out.
            if (!op.live())
                return failed(FLOW_ERRORS.disposed);
            return succeeded;
        }
        catch (error) {
            const membersError = {
                code,
                message: teamRoleErrorMessage(error, copy),
            };
            if (op.live())
                rt.update({ membersError, lastError: "members" });
            return failed(membersError);
        }
        finally {
            op.drop({ membersPending: null });
        }
    }
    /** Run one role-definition mutation: `call` returns the success message. */
    async function runRoles(pending, code, describe, call, reload, completedMode = rt.state().roleMode) {
        const op = rt.operation({
            lane: "roles",
            requires: stillMay(pending.action),
        });
        rt.update({ rolesPending: pending, rolesError: null });
        try {
            const message = await call();
            if (!op.live())
                return failed(FLOW_ERRORS.disposed);
            rt.update((state) => ({
                roleMode: state.roleMode === completedMode ? null : state.roleMode,
                ...(completedMode ? { rolesNotice: null } : {}),
            }));
            await Promise.all(reload.map((fn) => fn()));
            if (!op.live())
                return failed(FLOW_ERRORS.disposed);
            rolesChanged();
            toast("roles", message);
            return succeeded;
        }
        catch (error) {
            const rolesError = { code, message: describe(error) };
            if (!op.live())
                return failed(rolesError);
            // The role was changed elsewhere: close the action so it is reopened
            // on the latest version.
            if (isRevisionConflict(error)) {
                rt.update({ roleMode: null });
                await loadRoles(rt, true);
                if (!op.live())
                    return failed(rolesError);
            }
            rt.update({ rolesError, lastError: "roles" });
            return failed(rolesError);
        }
        finally {
            op.drop({ rolesPending: null });
        }
    }
    const teamCopyFor = (action) => (error) => teamRoleErrorMessage(error, action);
    const productCopy = (fallback) => (error) => toPublicMessage(error, fallback);
    const sorted = (permissions) => [...permissions].sort();
    const reloadTeamRoles = [() => loadRoles()];
    const reloadProductRoles = [() => loadProduct(), () => loadRoles()];
    const findMember = (id) => rt.state().team?.members.find((member) => member.id === id);
    const seatOf = (id) => rt.getSnapshot().data.members.find((member) => member.id === id)?.seat;
    function scopeOf(value) {
        return value === "team" || value === "product" ? value : null;
    }
    /** Whether the viewer may manage roles of this scope. */
    function manages(scope) {
        const data = rt.getSnapshot().data;
        return scope === "team" ? data.roles.manage : data.productRoles.manage;
    }
    async function doRemove(id) {
        const member = findMember(id);
        if (!member || !seatOf(id)?.canRemove)
            return failed(FLOW_ERRORS.notAllowed);
        const label = memberLabel(member);
        return runMember({ action: "removeMember", id }, "remove_failed", "remove", () => fs.team.remove(id), () => {
            void loadTeam();
            membersChanged();
            rt.update({ confirming: null });
            toast("members", `Removed ${label}`);
        });
    }
    async function doRevoke(id) {
        const invite = rt.state().invites.find((entry) => entry.id === id);
        if (!invite)
            return failed(FLOW_ERRORS.notApplicable);
        return runMember({ action: "revokeInvite", id }, "revoke_failed", "revoke", () => fs.team.invites.revoke(id), async (op) => {
            rt.update({ confirming: null });
            await loadInvites();
            // The list answered for another organization (or after the caller
            // lost the permission): nothing is said or told there.
            if (!op.live())
                return;
            toast("members", `Revoked the invite for ${invite.email}`);
            // Other flows on this client list the invitation too.
            notifyResourceChanged(fs, INVITES_RESOURCE, onInvitesChange);
        });
    }
    async function doDeleteRole() {
        const mode = rt.state().roleMode;
        if (mode?.kind !== "delete")
            return failed(FLOW_ERRORS.notApplicable);
        const { intent } = mode;
        if (!manages(intent.scope))
            return failed(FLOW_ERRORS.notAllowed);
        const name = intent.display.name;
        if (intent.scope === "team") {
            return runRoles({ action: "deleteRole", id: intent.roleKey }, "role_delete_failed", teamCopyFor("delete"), async () => {
                const removed = await deleteRoleIntent(fs, intent);
                const moved = removed.reassignedMemberCount;
                return moved > 0
                    ? `Deleted ${name} — ${plural(moved, "member", "members")} moved to Member`
                    : `Deleted ${name}`;
            }, reloadTeamRoles);
        }
        return runRoles({ action: "deleteRole", id: intent.roleKey }, "role_delete_failed", productCopy("We couldn't delete the role. Try again."), async () => {
            await deleteRoleIntent(fs, intent);
            return `Deleted ${name}`;
        }, reloadProductRoles);
    }
    function validateEmail(value) {
        if (value.length === 0)
            return { code: "email_required", message: "Enter an email address." };
        if (!EMAIL_PATTERN.test(value))
            return { code: "email_invalid", message: "Enter a valid email address." };
        const lower = value.toLowerCase();
        const state = rt.state();
        if ((state.team?.members ?? []).some((member) => typeof member.email === "string" &&
            member.email.toLowerCase() === lower))
            return {
                code: "already_member",
                message: `${value} is already on the team.`,
            };
        if (state.invites.some((invite) => invite.email.toLowerCase() === lower))
            return {
                code: "already_invited",
                message: `${value} already has a pending invite.`,
            };
        return null;
    }
    /* ── actions ───────────────────────────────────────────────── */
    const actions = {
        async updateInviteForm(input = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.updateInviteForm)
                return failed(FLOW_ERRORS.notAllowed);
            rt.update({
                ...(input.email !== undefined
                    ? // Typing clears the last problem with the address.
                        { email: input.email, inviteError: null }
                    : {}),
                ...(input.teamRole !== undefined ? { inviteRole: input.teamRole } : {}),
                ...(input.productRoleKeys !== undefined
                    ? { inviteGrants: [...input.productRoleKeys] }
                    : {}),
            });
            return succeeded;
        },
        async invite() {
            const refused = refuse("invite", "invitePending");
            if (refused)
                return refused;
            const form = rt.state();
            // Only a defined role the caller may grant in full; Owner only from
            // an owner. The platform refuses anything else regardless.
            const caller = callerRolesOf(form);
            const role = caller?.roles.find((entry) => entry.key === form.inviteRole);
            if (!role ||
                !canGrantAll(callerAuthority(caller), role.permissions) ||
                (role.kind === "owner" && caller?.caller?.ownerTier !== true))
                return failed(FLOW_ERRORS.notAllowed);
            const value = form.email.trim();
            const problem = validateEmail(value);
            rt.update({ inviteError: problem });
            if (problem)
                return failed(problem);
            const op = rt.operation({ lane: "invite", requires: stillMay("invite") });
            rt.update({ invitePending: { action: "invite" }, inviteLink: null });
            try {
                const created = await fs.team.invites.create({
                    email: value,
                    teamRole: form.inviteRole,
                    businessRoleKeys: [...form.inviteGrants],
                });
                // The link is a one-time secret: only the run that asked shows it.
                if (!op.live())
                    return failed(FLOW_ERRORS.disposed);
                rt.update({
                    email: "",
                    inviteGrants: [],
                    ...(created?.token ? { inviteLink: created.token } : {}),
                });
                await loadInvites();
                if (!op.live())
                    return failed(FLOW_ERRORS.disposed);
                toast("members", `Invite sent to ${value}`);
                notifyResourceChanged(fs, INVITES_RESOURCE, onInvitesChange);
                return succeeded;
            }
            catch (error) {
                const inviteError = {
                    code: "invite_failed",
                    message: teamRoleErrorMessage(error, "invite"),
                };
                if (op.live())
                    rt.update({ inviteError });
                return failed(inviteError);
            }
            finally {
                op.drop({ invitePending: null });
            }
        },
        async revokeInvite(input) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.revokeInvite)
                return failed(FLOW_ERRORS.notAllowed);
            if (input.confirmed === true) {
                if (rt.state().membersPending)
                    return failed(FLOW_ERRORS.busy);
                return doRevoke(input.inviteId);
            }
            // Revoking cannot be undone, so it waits for `confirm`.
            rt.update((state) => ({
                confirming: { action: "revokeInvite", id: input.inviteId },
                roleMode: state.roleMode?.kind === "delete" ? null : state.roleMode,
            }));
            return succeeded;
        },
        async changeMemberRole(input) {
            const refused = refuse("changeMemberRole", "membersPending");
            if (refused)
                return refused;
            const member = findMember(input.memberId);
            if (!member || !seatOf(member.id)?.canChangeRole)
                return failed(FLOW_ERRORS.notAllowed);
            // Only a defined role the caller may grant in full; Owner only from
            // an owner. The platform refuses anything else regardless.
            const caller = callerRolesOf(rt.state());
            const next = caller?.roles.find((role) => role.key === input.teamRole);
            if (!next ||
                !canGrantAll(callerAuthority(caller), next.permissions) ||
                (next.kind === "owner" && caller?.caller?.ownerTier !== true))
                return failed(FLOW_ERRORS.notAllowed);
            const label = memberLabel(member);
            return runMember({ action: "changeMemberRole", id: member.id }, "assign_failed", "assign", () => fs.team.roles.assign(member.id, input.teamRole), () => {
                void loadTeam();
                membersChanged();
                toast("members", `${label} is now ${next.name}`);
            });
        },
        async setMemberProductRoles(input) {
            const refused = refuse("setMemberProductRoles", "membersPending");
            if (refused)
                return refused;
            const member = findMember(input.memberId);
            if (!member)
                return failed(FLOW_ERRORS.notApplicable);
            return runMember({ action: "setMemberProductRoles", id: member.id }, "product_roles_failed", "product", () => fs.team.assignRoles(member.id, [...input.roleKeys]), async (op) => {
                void loadTeam();
                await loadRoles();
                if (!op.live())
                    return;
                membersChanged();
            });
        },
        async removeMember(input) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.removeMember ||
                !seatOf(input.memberId)?.canRemove)
                return failed(FLOW_ERRORS.notAllowed);
            if (input.confirmed === true) {
                if (rt.state().membersPending)
                    return failed(FLOW_ERRORS.busy);
                return doRemove(input.memberId);
            }
            // Removing cannot be undone, so it waits for `confirm`.
            rt.update((state) => ({
                confirming: { action: "removeMember", id: input.memberId },
                roleMode: state.roleMode?.kind === "delete" ? null : state.roleMode,
            }));
            return succeeded;
        },
        async openRoleCreate(input) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const scope = scopeOf(input.scope);
            if (!scope || !manages(scope))
                return failed(FLOW_ERRORS.notAllowed);
            const { data } = rt.getSnapshot();
            if (rt.state().roleMode !== null ||
                (scope === "team" ? data.roles.atLimit : !data.productRoles.enabled))
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({ roleMode: { kind: "create", scope } });
            return succeeded;
        },
        async openRoleEdit(input) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const scope = scopeOf(input.scope);
            if (!scope || !manages(scope))
                return failed(FLOW_ERRORS.notAllowed);
            if (rt.state().roleMode !== null)
                return failed(FLOW_ERRORS.notApplicable);
            const intent = openIntent(scope, input.roleKey, "edit");
            if ("ok" in intent)
                return intent;
            rt.update({ roleMode: { kind: "edit", intent } });
            return succeeded;
        },
        async createRole(input) {
            const refused = refuse("createRole", "rolesPending");
            if (refused)
                return refused;
            const scope = scopeOf(input.scope);
            if (!scope || !manages(scope))
                return failed(FLOW_ERRORS.notAllowed);
            const mode = rt.state().roleMode;
            if (mode?.kind !== "create" || mode.scope !== scope)
                return failed(FLOW_ERRORS.notApplicable);
            if (scope === "team") {
                return runRoles({ action: "createRole" }, "role_create_failed", teamCopyFor("create"), async () => {
                    // The request carries the full permission set and nothing else.
                    await fs.team.roles.create({
                        name: input.name,
                        key: input.key,
                        permissions: sorted(input.permissions),
                    });
                    return `Created ${input.name}`;
                }, reloadTeamRoles);
            }
            return runRoles({ action: "createRole" }, "role_create_failed", productCopy("We couldn't create the role. Try again."), async () => {
                await fs.rbac.roles.create({
                    roleKey: input.key,
                    name: input.name,
                    permissions: input.fullAccess ? ["*"] : sorted(input.permissions),
                });
                return `Created ${input.name}`;
            }, reloadProductRoles);
        },
        async saveRole(input) {
            const refused = refuse("saveRole", "rolesPending");
            if (refused)
                return refused;
            const mode = rt.state().roleMode;
            if (mode?.kind !== "edit")
                return failed(FLOW_ERRORS.notApplicable);
            const { intent } = mode;
            if (!manages(intent.scope))
                return failed(FLOW_ERRORS.notAllowed);
            const result = {
                name: input.name,
                permissions: new Set(input.permissions),
                fullAccess: input.fullAccess === true,
                nameChanged: input.nameChanged === true,
                permissionsChanged: input.permissionsChanged === true,
            };
            if (intent.scope === "team") {
                const renamed = intent.display.kind === "custom" && result.nameChanged;
                return runRoles({ action: "saveRole", id: intent.roleKey }, "role_save_failed", teamCopyFor("update"), async () => {
                    await saveRoleIntent(fs, intent, result);
                    return `Saved ${renamed ? result.name : intent.display.name}`;
                }, reloadTeamRoles);
            }
            return runRoles({ action: "saveRole", id: intent.roleKey }, "role_save_failed", productCopy("We couldn't save the role. Try again."), async () => {
                await saveRoleIntent(fs, intent, result);
                return `Saved ${result.name}`;
            }, reloadProductRoles);
        },
        async deleteRole(input) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const scope = scopeOf(input.scope);
            if (!scope || !manages(scope))
                return failed(FLOW_ERRORS.notAllowed);
            if (rt.state().roleMode !== null)
                return failed(FLOW_ERRORS.notApplicable);
            const intent = openIntent(scope, input.roleKey, "delete");
            if ("ok" in intent)
                return intent;
            // Deleting cannot be undone, so it waits for `confirm`.
            rt.update({ roleMode: { kind: "delete", intent }, confirming: null });
            return succeeded;
        },
        async closeRoleEditor() {
            rt.update({ roleMode: null });
            return succeeded;
        },
        async setProductRolesEnabled(input) {
            const refused = refuse("setProductRolesEnabled", "rolesPending");
            if (refused)
                return refused;
            const settings = rt.state().product?.settings;
            if (!settings)
                return failed(FLOW_ERRORS.notApplicable);
            return runRoles({ action: "setProductRolesEnabled" }, "product_settings_failed", productCopy("We couldn't update product roles. Try again."), async () => {
                await fs.rbac.settings.update({
                    enabled: input.enabled,
                    defaultRoleKey: settings.defaultRoleKey ?? null,
                });
                return input.enabled
                    ? "Product roles turned on"
                    : "Product roles turned off";
            }, reloadProductRoles, null);
        },
        async setDefaultProductRole(input = {}) {
            const refused = refuse("setDefaultProductRole", "rolesPending");
            if (refused)
                return refused;
            return runRoles({ action: "setDefaultProductRole" }, "default_role_failed", productCopy("We couldn't save the default role. Try again."), async () => {
                await fs.rbac.settings.update({
                    enabled: true,
                    defaultRoleKey: input.roleKey || null,
                });
                return "Default product role saved";
            }, reloadProductRoles, null);
        },
        async acceptInvite(input) {
            const refused = refuse("acceptInvite", "invitePending");
            if (refused)
                return refused;
            if (!input.token) {
                const acceptError = {
                    code: "token_missing",
                    message: "This invitation link is missing its token.",
                };
                rt.update({ acceptError });
                return failed(acceptError);
            }
            const op = rt.operation("invite");
            rt.update({
                invitePending: { action: "acceptInvite" },
                acceptError: null,
            });
            try {
                await fs.team.invites.accept(input.token);
                if (!op.live())
                    return op.drop({ invitePending: null });
                rt.update({ accepted: true, invitePending: null });
                // Accepting adds a member to the roster.
                notifyResourceChanged(fs, MEMBERS_CHANGED, onOtherChange);
                return succeeded;
            }
            catch (error) {
                const acceptError = {
                    code: "accept_failed",
                    message: toPublicMessage(error, "Failed to accept this invitation."),
                };
                if (op.live())
                    rt.update({ acceptError, invitePending: null });
                else
                    op.drop({ invitePending: null });
                return failed(acceptError);
            }
        },
        async confirm() {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            const confirming = confirmingOf(rt.state());
            if (!confirming?.id)
                return failed(FLOW_ERRORS.notApplicable);
            if (!rt.getSnapshot().can.confirm)
                return failed(FLOW_ERRORS.notAllowed);
            if (confirming.action === "deleteRole") {
                if (rt.state().rolesPending)
                    return failed(FLOW_ERRORS.busy);
                return doDeleteRole();
            }
            if (rt.state().membersPending)
                return failed(FLOW_ERRORS.busy);
            return confirming.action === "removeMember"
                ? doRemove(confirming.id)
                : doRevoke(confirming.id);
        },
        async cancel() {
            rt.update((state) => ({
                confirming: null,
                roleMode: state.roleMode?.kind === "delete" ? null : state.roleMode,
            }));
            return succeeded;
        },
        async refresh() {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            refreshAll(true);
            return succeeded;
        },
    };
    /** Open an edit / delete on the live role. The Owner role is immutable,
     *  and only a custom team role can be deleted. */
    function openIntent(scope, roleKey, kind) {
        const state = rt.state();
        if (scope === "team") {
            const role = state.roles?.roles.find((entry) => entry.key === roleKey);
            if (!role)
                return failed(FLOW_ERRORS.notApplicable);
            if (role.kind === "owner" ||
                (kind === "delete" && role.kind !== "custom"))
                return failed(FLOW_ERRORS.notAllowed);
            return openRoleIntent("team", role);
        }
        const role = state.product?.roles.find((entry) => entry.roleKey === roleKey);
        if (!role || !state.product?.settings.enabled)
            return failed(FLOW_ERRORS.notApplicable);
        return openRoleIntent("product", role);
    }
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess(access) {
            rt.setAccess(access);
            syncInvites();
        },
        dispose() {
            stopListening();
            changeListeners.clear();
            for (const timer of Object.values(toastTimers))
                clearTimeout(timer);
            rt.dispose();
        },
        onChanged(listener) {
            changeListeners.add(listener);
            return () => {
                changeListeners.delete(listener);
            };
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
