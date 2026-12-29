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
export { OWNER_TEAM_ROLE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, SEAT_LOCK_REASONS, seatActions, teamRoleErrorMessage, type CallerAuthority, type SeatActionContext, type SeatActions, type TeamRoleAction, } from "./team-rules.js";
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
