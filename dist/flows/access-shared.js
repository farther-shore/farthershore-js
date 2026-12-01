// What the access flows share: the rules for what a team member may do to
// another seat, the public words for a refused team change, and the small
// action runner each flow uses.
//
// The seat rules and error copy below are the framework-free form of the ones
// in ../components/team-shared.tsx (which imports React, so a flow cannot
// import it). They must stay identical: src/flows/__tests__/access-shared.test.ts
// compares the two over a matrix of inputs and fails on any difference.
import { FartherShoreApiError, toPublicMessage } from "../errors/index.js";
import { MAX_CUSTOM_TEAM_ROLES } from "../team-role-keys.js";
import { failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/* ── resources (see kit/resource-signal) ───────────────────────── */
/** The organization's roles and role settings. */
export const ACCESS_ROLES_RESOURCE = "accessRoles";
/** The team roster and each member's role assignments. */
export const TEAM_MEMBERS_RESOURCE = "teamMembers";
/** Members' requests for a permission. */
export const ACCESS_REQUESTS_RESOURCE = "accessRequests";
/** Which permission each managed component asks for, and how it is shown. */
export const COMPONENT_ACCESS_RESOURCE = "componentAccess";
/* ── hidden / typed errors ─────────────────────────────────────── */
/** The permission every role-management write needs. */
export const MANAGE_ACCESS_PERMISSION = "team:manage_rbac";
/** The typed code of a platform error, or null. */
export function apiErrorCode(error) {
    return error instanceof FartherShoreApiError ? error.code : null;
}
/** The business does not use roles: the feature does not apply. */
export function isRolesUnused(error) {
    return apiErrorCode(error) === "RBAC_NOT_ENABLED_BY_PRODUCT";
}
/** The platform refused the read: the viewer may not see the feature. */
export function isForbidden(error) {
    return error instanceof FartherShoreApiError && error.status === 403;
}
/* ── what the caller may do and grant ──────────────────────────── */
/** The built-in team role keys. */
export const OWNER_TEAM_ROLE = "owner";
/** Display names of the built-in team roles, used until the roles list
 *  answers. */
export const BUILT_IN_TEAM_ROLE_NAMES = Object.freeze(Object.assign(Object.create(null), {
    owner: "Owner",
    admin: "Admin",
    member: "Member",
}));
/** The caller's grant ceiling as the platform resolved it. `null` until the
 *  roles list has answered. */
export function callerAuthority(roles) {
    if (!roles?.caller)
        return null;
    const held = new Set(roles.caller.grantable);
    return (permission) => held.has(permission);
}
/** Whether the caller may take a team action. Unknown means no. */
export function callerCan(roles, permission) {
    return roles?.caller?.actions.includes(permission) === true;
}
/** Whether the caller may grant every permission listed. Unknown authority
 *  grants nothing. */
export function canGrantAll(authority, permissions) {
    return authority !== null && permissions.every(authority);
}
export const SEAT_LOCK_REASONS = {
    self: "You can't change your own role",
    organizationOwner: "Owners of your organization are always team owners",
    lastOwner: "Every team needs an owner — make someone else an owner first",
    ownerOnly: "Only owners can change an owner's role",
    ceiling: "This member's role has permissions you can't grant",
};
function hasRemainingOwner(target, members, callerId, callerOwnerTier, independentOwner) {
    return (members.some((member) => (member.role === "OWNER" || member.independentOwner === true) &&
        member.userExternalId !== target.userExternalId) ||
        (callerOwnerTier &&
            callerId !== null &&
            (callerId !== target.userExternalId || independentOwner)));
}
/**
 * The one rule for a roster row. The viewer's own seat and an organization
 * owner's seat are never offered for a role change or removal, the last
 * owner is locked, only owners change owners, and nothing is offered until
 * the caller is known.
 */
export function seatActions(member, ctx) {
    const roles = ctx.roles ?? null;
    const viewerIsOwner = roles?.caller?.ownerTier === true;
    const isSelf = ctx.selfId !== null && member.userExternalId === ctx.selfId;
    const organizationOwner = member.independentOwner === true;
    const lastOwner = member.role === "OWNER" &&
        !hasRemainingOwner(member, ctx.members, ctx.selfId, viewerIsOwner, roles?.caller?.independentOwner === true);
    const locked = isSelf
        ? SEAT_LOCK_REASONS.self
        : organizationOwner
            ? SEAT_LOCK_REASONS.organizationOwner
            : lastOwner
                ? SEAT_LOCK_REASONS.lastOwner
                : member.role === "OWNER" && !viewerIsOwner
                    ? SEAT_LOCK_REASONS.ownerOnly
                    : null;
    const definition = roles?.roles.find((role) => role.key === member.teamRole);
    // A missing role definition or ceiling cannot authorize a change.
    const withinCeiling = definition !== undefined &&
        canGrantAll(callerAuthority(roles), definition.permissions);
    // Until the caller is named, any row could be their own: offer nothing.
    const callerKnown = ctx.selfId !== null;
    const mayChange = callerKnown && ctx.changesOffered && callerCan(roles, "team:change_role");
    const mayRemove = callerKnown && ctx.removalOffered && callerCan(roles, "team:remove_member");
    return {
        isSelf,
        teamRole: organizationOwner ? OWNER_TEAM_ROLE : member.teamRole,
        lastOwner: locked === SEAT_LOCK_REASONS.lastOwner,
        canChangeRole: mayChange && locked === null && withinCeiling,
        canRemove: mayRemove && locked === null,
        lockReason: mayChange || mayRemove
            ? (locked ??
                (mayChange && !withinCeiling ? SEAT_LOCK_REASONS.ceiling : null))
            : null,
    };
}
const FALLBACKS = {
    create: "We couldn't create the role. Try again.",
    update: "We couldn't save the role. Try again.",
    delete: "We couldn't delete the role. Try again.",
    assign: "We couldn't change the role. Try again.",
    invite: "We couldn't send the invite. Try again.",
    remove: "We couldn't remove the member. Try again.",
    revoke: "We couldn't revoke the invite. Try again.",
    product: "We couldn't change product roles. Try again.",
};
/** Public words for a refused team change, from the error's code and status
 *  only — never the platform's own message text. */
export function teamRoleErrorMessage(err, action) {
    const fallback = FALLBACKS[action];
    if (!(err instanceof FartherShoreApiError))
        return toPublicMessage(err, fallback);
    if (err.status === 409) {
        switch (err.code) {
            case "ROLE_VERSION_CONFLICT":
                return "This role changed since you opened it — review the latest permissions and try again";
            case "OWNER_ROLE_IMMUTABLE":
                return "The Owner role can't be changed — owners always have every permission.";
            case "ACCOUNT_ROLE_PROTECTED":
                return action === "invite" || action === "product"
                    ? "Team roles cannot be assigned as product roles."
                    : "Admin and Member are built-in roles: they can't be renamed or deleted, only their permissions changed.";
            case "GOVERNED_BY_CHANGE_SET":
                return "Your organization requires role changes to go through a change proposal, so direct edits are turned off.";
            case "RESOURCE_LIMIT_EXCEEDED":
                return `You've reached the limit of ${MAX_CUSTOM_TEAM_ROLES} custom roles; delete one to add another.`;
            case "CONFLICT":
                return "This change conflicts with the current team state; check that the role key is unused and at least one owner remains, then reload and try again.";
        }
    }
    if (err.status === 401 && err.code === "UNAUTHORIZED")
        return toPublicMessage(err, fallback);
    if (err.status === 403 && err.code === "FORBIDDEN")
        return "You can only make team changes within your current permissions, and only owners can change owners; reload or ask an owner.";
    if ((err.status === 404 || err.status === 410) && err.code === "NOT_FOUND")
        return "The team or selected item is no longer available; reload and try again.";
    if (err.status === 400 && err.code === "VALIDATION_ERROR") {
        const body = err.body;
        if (Array.isArray(body?.error?.details?.unknownPermissions)) {
            return "Choose permissions from the team catalog; one or more selected permissions are unknown.";
        }
        if (action === "invite")
            return "Check the email address and selected roles.";
        if (action === "assign")
            return "Choose a valid team role.";
        if (action === "product")
            return "Choose product roles that still exist.";
        return "Check the role's name, key and permissions; one of them isn't allowed.";
    }
    return toPublicMessage(err, fallback);
}
/**
 * The two steps every mutating action of these flows shares.
 *
 * `permitted(action)` is what the action needs besides write access, when the
 * flow's `can` is more than a permission lookup (a host's `canManage`, the
 * platform's answer about the caller). A run ends the moment it returns
 * false, and stays ended. It must not turn false merely because something
 * is being read again: only when the viewer is known to have lost it.
 */
export function createMutations(rt, permitted) {
    return {
        /** Why the action may not start, or null. */
        refuse(action) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can[action])
                return failed(FLOW_ERRORS.notAllowed);
            if (rt.state().pending)
                return failed(FLOW_ERRORS.busy);
            return null;
        },
        /** Run one mutation: mark it pending, put a failure into public words,
         *  and drop the result unless the flow stayed open, on the same
         *  organization, since it started. `operation` is given the run, to check
         *  `live()` between its own steps. */
        async run(pending, toError, operation, onSuccess) {
            const op = rt.operation(permitted ? { requires: () => permitted(pending.action) } : undefined);
            const release = { pending: null };
            rt.update({ pending, actionError: null });
            try {
                const value = await operation(op);
                if (!op.live())
                    return op.drop(release);
                rt.update({ ...onSuccess(value), pending: null });
                return succeeded;
            }
            catch (error) {
                const actionError = toError(error);
                if (op.live())
                    rt.update({ pending: null, actionError });
                else
                    op.drop(release);
                return failed(actionError);
            }
        },
    };
}
/** Shallow equality of two option objects. */
export function sameOptions(a, b) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys)
        if (!Object.is(a[key], b[key]))
            return false;
    return true;
}
