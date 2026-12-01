import { type AccessControlCopy, type AccessControlFlow, type AccessControlSnapshot } from "../flows/access-control.js";
export interface UseAccessControlFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useAccessControlFlow()` call returned. It keeps its owner's options. */
    flow?: AccessControlFlow;
    /** Replace any of the default strings. */
    copy?: Partial<AccessControlCopy>;
    /** Whether the viewer may change settings and roles. Omit it to let the
     *  member's own `team:manage_rbac` decide. */
    canManage?: boolean;
    /** Called after any role or settings change. */
    onRolesChanged?: () => void;
}
/** What {@link useAccessControlFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface AccessControlFlowState extends AccessControlSnapshot {
    actions: AccessControlFlow["actions"];
    /** The flow behind this state. Pass it to `<AccessControl.Root flow>` or
     *  another `useAccessControlFlow({ flow })` to share it. */
    flow: AccessControlFlow;
    copy: AccessControlCopy;
}
/**
 * The organization's roles with no markup: turning role-based access on and
 * off, the default role, the role list, and creating, editing and deleting a
 * role (delete waits for `confirm`). The Owner role is never editable. `can`
 * says what the viewer may do; `status` is `hidden` when your business does
 * not use roles or the viewer may not see them.
 *
 * @param options - A flow to share, string overrides, and the manage flag.
 * @category Access
 * @example Custom role list
 * ```tsx
 * import { useAccessControlFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyRoles() {
 *   const roles = useAccessControlFlow();
 *   if (roles.status === "hidden" || roles.status === "loading") return null;
 *   return (
 *     <ul>
 *       {roles.data.roles.map((role) => (
 *         <li key={role.roleKey}>
 *           {role.name}
 *           <button
 *             type="button"
 *             disabled={!role.canDelete || roles.pending !== null}
 *             onClick={() => roles.actions.deleteRole({ roleKey: role.roleKey })}
 *           >
 *             Delete
 *           </button>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useAccessControlFlow(options?: UseAccessControlFlowOptions): AccessControlFlowState;
