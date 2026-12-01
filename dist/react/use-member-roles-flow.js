"use client";
import { useEffect, useMemo, useRef } from "react";
import { createMemberRolesFlow, resolveMemberRolesCopy, } from "../flows/member-roles.js";
import { useAccessFlowAccess } from "./access-flow-access.js";
import { useFlow, useOptionedFlow } from "./flow.js";
/**
 * The team roster with no markup: each member's team role, the roles your
 * business defines, and removal (which waits for `confirm`). What the viewer
 * may do to each seat is worked out from the platform's answer about them:
 * their own seat, an owner of the organization and the last owner are never
 * offered for a change or removal.
 *
 * @param options - A flow to share, string overrides, host overrides and a
 *   refresh signal.
 * @category Team
 * @example Custom roster
 * ```tsx
 * import { useMemberRolesFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyRoster() {
 *   const team = useMemberRolesFlow();
 *   return (
 *     <ul>
 *       {team.data.members.map((member) => (
 *         <li key={member.id}>
 *           {member.label} — {member.heldRoleName}
 *           {member.canRemove && (
 *             <button
 *               type="button"
 *               onClick={() => team.actions.removeMember({ memberId: member.id })}
 *             >
 *               Remove
 *             </button>
 *           )}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useMemberRolesFlow(options = {}) {
    const access = useAccessFlowAccess({ honorReadOnly: true });
    const flow = useOptionedFlow(options.flow, createMemberRolesFlow, access, {
        canManage: options.canManage,
        canRemove: options.canRemove,
        onChanged: options.onMembersChanged,
    });
    const snapshot = useFlow(flow);
    // An external bump reads the roster again; the first render does not.
    const firstSignal = useRef(true);
    const { refreshSignal } = options;
    useEffect(() => {
        if (firstSignal.current) {
            firstSignal.current = false;
            return;
        }
        void flow.actions.refresh();
    }, [refreshSignal, flow]);
    const copy = useMemo(() => resolveMemberRolesCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
