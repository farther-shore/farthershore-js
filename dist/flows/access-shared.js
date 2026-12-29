// Access flows share the framework-free team rules with the roster UI.
import { FartherShoreApiError } from "../errors/index.js";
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
export { OWNER_TEAM_ROLE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, SEAT_LOCK_REASONS, seatActions, teamRoleErrorMessage, } from "./team-rules.js";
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
