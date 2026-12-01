import { type MemberRolesCopy, type MemberRolesFlow, type MemberRolesSnapshot } from "../flows/member-roles.js";
export interface UseMemberRolesFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useMemberRolesFlow()` call returned. It keeps its owner's options. */
    flow?: MemberRolesFlow;
    /** Replace any of the default strings. */
    copy?: Partial<MemberRolesCopy>;
    /** `false` withdraws role changes and role assignment. It can never grant
     *  more than the member's own team permissions. */
    canManage?: boolean;
    /** `false` withdraws removal. */
    canRemove?: boolean;
    /** Change this number to read the roster again. */
    refreshSignal?: number;
    /** Called after a member's role assignments change. */
    onMembersChanged?: () => void;
}
/** What {@link useMemberRolesFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface MemberRolesFlowState extends MemberRolesSnapshot {
    actions: MemberRolesFlow["actions"];
    /** The flow behind this state. Pass it to `<MemberRoles.Root flow>` or
     *  another `useMemberRolesFlow({ flow })` to share it. */
    flow: MemberRolesFlow;
    copy: MemberRolesCopy;
}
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
export declare function useMemberRolesFlow(options?: UseMemberRolesFlowOptions): MemberRolesFlowState;
