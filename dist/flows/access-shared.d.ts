import type { TeamMember, TeamRoles } from "../types.js";
import { type ActionResult, type FlowError, type FlowOperation, type FlowPending, type FlowRuntime } from "./kit/index.js";
/** The organization's roles and role settings. */
export declare const ACCESS_ROLES_RESOURCE = "accessRoles";
/** The team roster and each member's role assignments. */
export declare const TEAM_MEMBERS_RESOURCE = "teamMembers";
/** Members' requests for a permission. */
export declare const ACCESS_REQUESTS_RESOURCE = "accessRequests";
/** Which permission each managed component asks for, and how it is shown. */
export declare const COMPONENT_ACCESS_RESOURCE = "componentAccess";
/** The permission every role-management write needs. */
export declare const MANAGE_ACCESS_PERMISSION = "team:manage_rbac";
/** The typed code of a platform error, or null. */
export declare function apiErrorCode(error: unknown): string | null;
/** The business does not use roles: the feature does not apply. */
export declare function isRolesUnused(error: unknown): boolean;
/** The platform refused the read: the viewer may not see the feature. */
export declare function isForbidden(error: unknown): boolean;
/** The built-in team role keys. */
export declare const OWNER_TEAM_ROLE = "owner";
/** Display names of the built-in team roles, used until the roles list
 *  answers. */
export declare const BUILT_IN_TEAM_ROLE_NAMES: Readonly<Record<string, string>>;
/** Whether the caller holds (and so may grant) a permission. `null` while
 *  that is still unknown. */
export type CallerAuthority = ((permission: string) => boolean) | null;
/** The caller's grant ceiling as the platform resolved it. `null` until the
 *  roles list has answered. */
export declare function callerAuthority(roles: TeamRoles | null | undefined): CallerAuthority;
/** Whether the caller may take a team action. Unknown means no. */
export declare function callerCan(roles: TeamRoles | null | undefined, permission: string): boolean;
/** Whether the caller may grant every permission listed. Unknown authority
 *  grants nothing. */
export declare function canGrantAll(authority: CallerAuthority, permissions: readonly string[]): boolean;
/** What the viewer is offered for one roster row. */
export interface SeatActionContext {
    /** The viewer's own user id, or null while unknown. */
    selfId: string | null;
    members: readonly TeamMember[];
    roles: TeamRoles | null | undefined;
    /** Role changes are offered at all (before the caller's own permission). */
    changesOffered: boolean;
    /** Removal is offered at all (before the caller's own permission). */
    removalOffered: boolean;
}
export interface SeatActions {
    isSelf: boolean;
    /** The role the member holds: Owner for an owner of the subscribing
     *  organization, whatever their seat says. */
    teamRole: string;
    lastOwner: boolean;
    canChangeRole: boolean;
    canRemove: boolean;
    /** Why a viewer who may otherwise change or remove members cannot here. */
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
 * The one rule for a roster row. The viewer's own seat and an organization
 * owner's seat are never offered for a role change or removal, the last
 * owner is locked, only owners change owners, and nothing is offered until
 * the caller is known.
 */
export declare function seatActions(member: TeamMember, ctx: SeatActionContext): SeatActions;
/** The team write a failure came from. */
export type TeamRoleAction = "create" | "update" | "delete" | "assign" | "invite" | "remove" | "revoke" | "product";
/** Public words for a refused team change, from the error's code and status
 *  only — never the platform's own message text. */
export declare function teamRoleErrorMessage(err: unknown, action: TeamRoleAction): string;
interface MutationState<Action extends string> {
    pending: FlowPending<Action> | null;
    actionError: FlowError | null;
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
export declare function createMutations<Action extends string, State extends MutationState<Action>, Snapshot extends {
    readonly can: Readonly<Record<Action, boolean>>;
}>(rt: FlowRuntime<State, Snapshot>, permitted?: (action: Action) => boolean): {
    /** Why the action may not start, or null. */
    refuse(action: Action): ActionResult | null;
    /** Run one mutation: mark it pending, put a failure into public words,
     *  and drop the result unless the flow stayed open, on the same
     *  organization, since it started. `operation` is given the run, to check
     *  `live()` between its own steps. */
    run<T>(pending: FlowPending<Action>, toError: (error: unknown) => FlowError, operation: (op: FlowOperation<State>) => Promise<T>, onSuccess: (value: T) => Partial<State>): Promise<ActionResult>;
};
/** Shallow equality of two option objects. */
export declare function sameOptions(a: Readonly<Record<string, unknown>>, b: Readonly<Record<string, unknown>>): boolean;
export {};
