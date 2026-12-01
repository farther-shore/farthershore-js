"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// TeamPanel — the subscription's team roster (W10.1) over the team flow: lists
// members (external id + role), changes a role, and removes a member. When the
// team read returns `ok:false` (the caller lacks team-management permission, or
// the product has no team feature), it degrades to a read-only roster with the
// server's reason. Self-managed under <FartherShoreRoot> (zero props).
//
// Track T2 — the direct add-by-id form is GONE: new members join through the
// email invitation flow (see FsInviteMembers / fs.team.invites), which requires
// acceptance rather than minting a grant from a raw id.
//
// a11y: the per-row role select is labeled, destructive actions carry an
// accessible name, and inline errors live in an aria-live region.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT of the public `Team.Roster*` parts
// (enforced by __tests__/team-wiring.test.ts); the team flow does the rest.
import { Team } from "./parts/team.js";
import { makeSafe } from "./safe.js";
import { withGate } from "./permission-gate.js";
/** @param props Optional heading and class name. */
function TeamPanelImpl({ className, title = "Team" } = {}) {
    return (_jsx(Team.Root, { sections: "roster", children: _jsxs(Team.Roster, { className: className, children: [_jsx("div", { className: "fs-card__head", children: _jsx(Team.RosterTitle, { children: title }) }), _jsx(Team.RosterNote, {}), _jsx(Team.RosterActionError, {}), _jsx(Team.RosterLoading, {}), _jsx(Team.RosterError, {}), _jsx(Team.RosterList, {}), _jsx(Team.RosterEmpty, {})] }) }));
}
/**
 * A compact roster of the team on the customer's subscription, with a role
 * picker and a Remove button for each member the viewer may manage. Works
 * with no props.
 *
 * Viewers without permission to manage the team see the roster read-only.
 * New members join through email invitations (see {@link FsTeam}), not from
 * this panel. Follows the `team_panel` access policy.
 *
 * @example
 * ```tsx
 * import { TeamPanel } from "@farthershore/farthershore-js/components";
 *
 * export function TeamCard() {
 *   return <TeamPanel title="Your team" />;
 * }
 * ```
 * @category Team
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page. Wrapped in
// THIS module rather than the barrel so `export { TeamPanel }` stays a pure
// re-export and the components barrel remains tree-shakeable.
// Wave 5 — self-gated: the component resolves its OWN render gate from the
// component-policy resolver (id "team_panel"); hosts mount it with zero wiring.
export const TeamPanel = makeSafe("Team", withGate(TeamPanelImpl, "team_panel"));
