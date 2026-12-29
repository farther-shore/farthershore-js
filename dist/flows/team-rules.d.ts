import type { TeamMember, TeamRoles } from "../types.js";
/** The built-in team role keys (`teamRole` on the wire). */
export declare const OWNER_TEAM_ROLE = "owner";
export declare const ADMIN_TEAM_ROLE = "admin";
export declare const MEMBER_TEAM_ROLE = "member";
/** Display names for the built-in team roles — the fallback when the roles
 *  list has not answered. */
export declare const BUILT_IN_TEAM_ROLE_NAMES: Readonly<Record<string, string>>;
/** The team role a member or invite holds, exactly as Core reports it. */
export declare function teamRoleOf(row: {
    teamRole: string;
}): string;
/** What the viewer is shown for one roster row. */
export interface SeatActionContext {
    /** The signed-in user's id on the roster: `GET /me`
     *  `member.userExternalId`, never a subscriber field. */
    selfId: string | null;
    /** The whole roster (who else holds Owner). */
    members: readonly TeamMember[];
    /** `GET /me/team-roles`: the caller's standing and the role definitions.
     *  Missing grants nothing. */
    roles: TeamRoles | null | undefined;
    /** The roster offers role changes at all (team read ok, not read-only,
     *  the host's `canManage`); the caller's `team:change_role` is checked
     *  here. */
    changesOffered: boolean;
    /** Likewise removal (the host's `canRemove`); `team:remove_member` is
     *  checked here. */
    removalOffered: boolean;
}
export interface SeatActions {
    isSelf: boolean;
    /** The role the member HOLDS: Owner for an owner of the subscribing
     *  organization, whatever their seat says. */
    teamRole: string;
    /** Locked because they are the only owner the roster knows of. */
    lastOwner: boolean;
    canChangeRole: boolean;
    canRemove: boolean;
    /** Why the viewer, who may otherwise change or remove members, cannot
     *  here; null when nothing is locked or the viewer may do neither. */
    lockReason: string | null;
}
export declare const SEAT_LOCK_REASONS: {
    readonly self: "You can't change your own role";
    readonly organizationOwner: "Owners of your organization are always team owners";
    readonly lastOwner: "Every team needs an owner — make someone else an owner first";
    readonly ownerOnly: "Only owners can change an owner's role";
    readonly ceiling: "This member's role has permissions you can't grant";
};
/**
 * The ONE rule every roster (the Team members section, FsMemberRoles,
 * TeamPanel) renders and acts on. Your own seat comes back as Member on your
 * next visit, and an organization owner stays an Owner whatever their seat —
 * the platform refuses removing either — so neither is ever offered for a
 * role change or removal. Nothing is offered until the caller is known.
 */
export declare function seatActions(member: TeamMember, ctx: SeatActionContext): SeatActions;
/** Product-role keys: lowercase letters, digits, `-` and `_`. */
export declare const KEY_PATTERN: RegExp;
export declare const EMAIL_PATTERN: RegExp;
/** Up to two initials from a display label ("Avery Morgan" → "AM",
 *  "jordan@acme.dev" → "JO"). */
export declare function initialsFor(label: string): string;
/** The key a new PRODUCT role gets from its name: lowercase words joined by
 *  `_` (team roles use `deriveTeamRoleKey`, the platform's own rule). */
export declare function deriveRoleKey(name: string): string;
export declare function plural(n: number, one: string, many: string): string;
export declare function dateLabel(iso: string | undefined): string;
export declare function setDiff(a: ReadonlySet<string>, b: ReadonlySet<string>): number;
export declare function isHiddenError(err: unknown): boolean;
/** The tooltip on a permission the caller cannot grant. */
export declare const UNGRANTABLE_HINT = "You can only grant permissions you have";
/** Whether the caller holds (and so may grant) a permission. `null` while
 *  the caller's authority is still unknown. */
export type CallerAuthority = ((permission: string) => boolean) | null;
/**
 * The caller's grant ceiling, exactly as the platform resolved it for the
 * roles read (`caller.grantable`: an owner — including the organization's
 * primary owner on a member seat — gets the whole catalog; anyone else their
 * own team role). `null` until the roles list has answered.
 */
export declare function callerAuthority(roles: TeamRoles | null | undefined): CallerAuthority;
/** Action authority is independent of the permissions the caller may grant. */
export declare function callerCan(roles: TeamRoles | null | undefined, permission: string): boolean;
/** Whether the caller may grant every permission of a role. Unknown
 *  authority grants nothing. */
export declare function canGrantAll(authority: CallerAuthority, permissions: readonly string[]): boolean;
/** The team-role write a failure came from. */
export type TeamRoleAction = "create" | "update" | "delete" | "assign" | "invite" | "remove" | "revoke" | "product";
/** Pinned by test/team-role-errors.manifest.ts and a Core throw-site guard. */
export declare const TEAM_ROLE_ERROR_CODES: readonly ["OWNER_ROLE_IMMUTABLE", "ROLE_VERSION_CONFLICT", "ACCOUNT_ROLE_PROTECTED", "RESOURCE_LIMIT_EXCEEDED", "CONFLICT", "FORBIDDEN", "NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED"];
/** Classify known code/status pairs, never server message text.
 * Shared context and role services reuse generic codes; their copy must
 * cover those causes without asserting a specific server message. */
export declare function teamRoleErrorMessage(err: unknown, action: TeamRoleAction): string;
