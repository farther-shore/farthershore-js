import { type TeamCopy, type TeamFlow, type TeamSections, type TeamSnapshot } from "../flows/team.js";
export interface UseTeamFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useTeamFlow()` call returned. Omit it to get a flow for the current
     *  business and organization. */
    flow?: TeamFlow;
    /** Replace any of the default strings. */
    copy?: Partial<TeamCopy>;
    /**
     * What the flow reads: the whole team page (`"all"`), the roster with
     * invitations (`"members"`), the roster alone (`"roster"`), the role
     * definitions (`"roles"`), the pending invitations without the roster
     * (`"invites"`), or nothing, for the page that accepts an invitation
     * (`"invitation"`). Ignored when `flow` is passed.
     * @default "all"
     */
    sections?: TeamSections;
    /** `false` withholds inviting, role changes, product-role assignment and
     *  role editing even from a member who may do them. It never grants
     *  anything. Ignored when `flow` is passed. */
    canManage?: boolean;
    /** `false` withholds removing members. It never grants anything. Ignored
     *  when `flow` is passed. */
    canRemove?: boolean;
    /** Change this number to re-read the team (for example from another
     *  section's `onRolesChanged`). */
    refreshSignal?: number;
    /** Called after a member's role, product roles or membership changed. */
    onMembersChanged?: () => void;
    /** Called after role definitions changed. */
    onRolesChanged?: () => void;
}
/** What {@link useTeamFlow} returns: the flow's snapshot, plus its actions,
 *  the flow itself and the resolved strings. */
export interface TeamFlowState extends TeamSnapshot {
    actions: TeamFlow["actions"];
    /** The flow behind this state. Pass it to another `useTeamFlow({ flow })`
     *  or `<Team.Root flow>` to share it. */
    flow: TeamFlow;
    copy: TeamCopy;
}
/**
 * The whole team flow with no markup: the roster and pending invitations,
 * inviting, changing a member's role and product roles, removing a member
 * and revoking an invitation behind a confirm step, the role definitions,
 * and accepting an invitation. `can` says which actions the member may run,
 * and each member carries what may be done to their seat.
 *
 * What a member may do comes from the platform's answer for them. The
 * surrounding read-only gate turns every change off.
 *
 * @param options - A flow to share, which sections to read, restrictions,
 *   refresh wiring and string overrides.
 * @category Team
 * @example Custom member list
 * ```tsx
 * import { useTeamFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyTeam() {
 *   const team = useTeamFlow({ sections: "members" });
 *   return (
 *     <ul>
 *       {team.data.members.map((member) => (
 *         <li key={member.id}>
 *           {member.label} ({member.roleName})
 *           {member.seat.canRemove && (
 *             <button
 *               type="button"
 *               onClick={() =>
 *                 team.actions.removeMember({ memberId: member.id })
 *               }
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
export declare function useTeamFlow(options?: UseTeamFlowOptions): TeamFlowState;
