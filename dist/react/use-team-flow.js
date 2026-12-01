"use client";
import { useEffect, useMemo, useRef } from "react";
import { createTeamFlow, resolveTeamCopy, } from "../flows/team.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { usePermissionReadOnly } from "./gate-context.js";
const REMOVE_PERMISSION = "team:remove_member";
// One stable factory per `sections` value, so `useScopedFlow` only makes a
// new flow when the scope (or the choice of sections) changes.
const FACTORIES = {
    all: (options) => createTeamFlow({ ...options, sections: "all" }),
    members: (options) => createTeamFlow({ ...options, sections: "members" }),
    roster: (options) => createTeamFlow({ ...options, sections: "roster" }),
    roles: (options) => createTeamFlow({ ...options, sections: "roles" }),
    invites: (options) => createTeamFlow({ ...options, sections: "invites" }),
    invitation: (options) => createTeamFlow({ ...options, sections: "invitation" }),
};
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
export function useTeamFlow(options = {}) {
    const { canManage, canRemove, refreshSignal, onMembersChanged, onRolesChanged, } = options;
    const readOnly = usePermissionReadOnly();
    // Team authority is the platform's answer for the caller, which the flow
    // reads itself. This access only carries the read-only gate and the
    // host's restrictions; the team surfaces have no plan or render gate of
    // their own (the page that mounts them decides that).
    const access = useMemo(() => ({
        hasPermission: (permission) => permission === REMOVE_PERMISSION
            ? canRemove !== false
            : canManage !== false,
        readOnly,
        hasPlanAccess: true,
    }), [readOnly, canManage, canRemove]);
    const flow = useScopedFlow(options.flow, FACTORIES[options.sections ?? "all"], access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveTeamCopy(options.copy), [options.copy]);
    const previousSignal = useRef(refreshSignal);
    useEffect(() => {
        if (previousSignal.current === refreshSignal)
            return;
        previousSignal.current = refreshSignal;
        void flow.actions.refresh();
    }, [refreshSignal, flow]);
    const listeners = useRef({ onMembersChanged, onRolesChanged });
    useEffect(() => {
        listeners.current = { onMembersChanged, onRolesChanged };
    });
    useEffect(() => flow.onChanged((what) => {
        if (what === "members")
            listeners.current.onMembersChanged?.();
        else
            listeners.current.onRolesChanged?.();
    }), [flow]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
