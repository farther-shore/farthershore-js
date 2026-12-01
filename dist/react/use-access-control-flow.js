"use client";
import { useMemo } from "react";
import { createAccessControlFlow, resolveAccessControlCopy, } from "../flows/access-control.js";
import { useAccessFlowAccess } from "./access-flow-access.js";
import { useFlow, useOptionedFlow } from "./flow.js";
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
export function useAccessControlFlow(options = {}) {
    // The role editor never honored a surrounding read-only gate: the
    // platform's own answer about managing roles decides.
    const access = useAccessFlowAccess({ honorReadOnly: false });
    const flow = useOptionedFlow(options.flow, createAccessControlFlow, access, {
        canManage: options.canManage,
        onChanged: options.onRolesChanged,
    });
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveAccessControlCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
