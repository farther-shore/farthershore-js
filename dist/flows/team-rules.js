// The team rules every roster surface and the team flow share: who may change
// or remove which seat, what the caller may grant, and how a refused team
// write reads. Framework-free (no React), so a flow can import it.
import { FartherShoreApiError, toPublicMessage } from "../errors/index.js";
import { MAX_CUSTOM_TEAM_ROLES } from "../team-role-keys.js";
/* ── small helpers ─────────────────────────────────────────────── */
/** The built-in team role keys (`teamRole` on the wire). */
export const OWNER_TEAM_ROLE = "owner";
export const ADMIN_TEAM_ROLE = "admin";
export const MEMBER_TEAM_ROLE = "member";
/** Display names for the built-in team roles — the fallback when the roles
 *  list has not answered. */
export const BUILT_IN_TEAM_ROLE_NAMES = Object.freeze(Object.assign(Object.create(null), {
    [OWNER_TEAM_ROLE]: "Owner",
    [ADMIN_TEAM_ROLE]: "Admin",
    [MEMBER_TEAM_ROLE]: "Member",
}));
/** The team role a member or invite holds, exactly as Core reports it. */
export function teamRoleOf(row) {
    return row.teamRole;
}
export const SEAT_LOCK_REASONS = {
    self: "You can't change your own role",
    organizationOwner: "Owners of your organization are always team owners",
    lastOwner: "Every team needs an owner — make someone else an owner first",
    ownerOnly: "Only owners can change an owner's role",
    ceiling: "This member's role has permissions you can't grant",
};
/**
 * The ONE rule every roster (the Team members section, FsMemberRoles,
 * TeamPanel) renders and acts on. Your own seat comes back as Member on your
 * next visit, and an organization owner stays an Owner whatever their seat —
 * the platform refuses removing either — so neither is ever offered for a
 * role change or removal. Nothing is offered until the caller is known.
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
    // Until `/me` names the caller (pending, failed or absent), any row could
    // be their own: offer nothing, so a fast roster can never expose the
    // caller's seat to self-removal or self-demotion.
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
/** Known ownership remaining after a seat changes: stored Owners and
 * organization owners on the roster, plus a caller whose independent
 * ownership survives changing their own seat. */
function hasRemainingOwner(target, members, callerId, callerOwnerTier, independentOwner) {
    return (members.some((member) => (member.role === "OWNER" || member.independentOwner === true) &&
        member.userExternalId !== target.userExternalId) ||
        (callerOwnerTier &&
            callerId !== null &&
            (callerId !== target.userExternalId || independentOwner)));
}
/** Product-role keys: lowercase letters, digits, `-` and `_`. */
export const KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Up to two initials from a display label ("Avery Morgan" → "AM",
 *  "jordan@acme.dev" → "JO"). */
export function initialsFor(label) {
    const base = label.includes("@") ? (label.split("@")[0] ?? label) : label;
    const words = base.split(/[\s._-]+/).filter(Boolean);
    if (words.length >= 2) {
        return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
    }
    return base.slice(0, 2).toUpperCase();
}
/** The key a new PRODUCT role gets from its name: lowercase words joined by
 *  `_` (team roles use `deriveTeamRoleKey`, the platform's own rule). */
export function deriveRoleKey(name) {
    return name
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 64);
}
export function plural(n, one, many) {
    return `${n} ${n === 1 ? one : many}`;
}
export function dateLabel(iso) {
    if (!iso)
        return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return "—";
    return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}
export function setDiff(a, b) {
    let n = 0;
    for (const item of a)
        if (!b.has(item))
            n += 1;
    for (const item of b)
        if (!a.has(item))
            n += 1;
    return n;
}
export function isHiddenError(err) {
    return (err instanceof FartherShoreApiError &&
        (err.status === 403 || err.code === "RBAC_NOT_ENABLED_BY_PRODUCT"));
}
/* ── what the caller may grant ─────────────────────────────────── */
/** The tooltip on a permission the caller cannot grant. */
export const UNGRANTABLE_HINT = "You can only grant permissions you have";
/**
 * The caller's grant ceiling, exactly as the platform resolved it for the
 * roles read (`caller.grantable`: an owner — including the organization's
 * primary owner on a member seat — gets the whole catalog; anyone else their
 * own team role). `null` until the roles list has answered.
 */
export function callerAuthority(roles) {
    if (!roles?.caller)
        return null;
    const held = new Set(roles.caller.grantable);
    return (permission) => held.has(permission);
}
/** Action authority is independent of the permissions the caller may grant. */
export function callerCan(roles, permission) {
    return roles?.caller?.actions.includes(permission) === true;
}
/** Whether the caller may grant every permission of a role. Unknown
 *  authority grants nothing. */
export function canGrantAll(authority, permissions) {
    return authority !== null && permissions.every(authority);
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
/** Pinned by test/team-role-errors.manifest.ts and a Core throw-site guard. */
export const TEAM_ROLE_ERROR_CODES = [
    "OWNER_ROLE_IMMUTABLE",
    "ROLE_VERSION_CONFLICT",
    "ACCOUNT_ROLE_PROTECTED",
    "GOVERNED_BY_CHANGE_SET",
    "RESOURCE_LIMIT_EXCEEDED",
    "CONFLICT",
    "FORBIDDEN",
    "NOT_FOUND",
    "VALIDATION_ERROR",
    "UNAUTHORIZED",
];
/** Classify known code/status pairs, never server message text.
 * Shared context and role services reuse generic codes; their copy must
 * cover those causes without asserting a specific server message. */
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
