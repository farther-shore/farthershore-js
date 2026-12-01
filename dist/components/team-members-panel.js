"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The Team page's Members section (internal — the public entry point is
// FsTeamMembersSection in ./team.tsx): the invite bar (email + role + "Send
// invite", inline validation) over one table of members AND pending invites —
// avatar initials, You / Invited badges, an inline role select for editable
// rows, a locked label for yourself, pending invites and the last owner,
// product-role chips, and a two-step Remove / Revoke.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more: it is built only
// from the public `Team` parts (enforced by __tests__/team-wiring.test.ts), so
// anything it does a builder can do by arranging the same parts. Who may do
// what, the reads and the writes live in the team flow (../flows/team.ts).
//
// ⚠️ UX ONLY: hiding an action a viewer cannot perform is a courtesy; the
// platform enforces every permission server-side regardless of what renders.
import { Team } from "./parts/team.js";
/** The Members section as parts, for a surrounding `Team.Root`. */
export function TeamMembersArrangement({ className, title, }) {
    return (_jsxs(Team.Members, { className: className, children: [_jsx("header", { className: "fs-team__head", children: _jsxs("div", { children: [_jsx(Team.MembersTitle, { children: title }), _jsx(Team.MembersDescription, {})] }) }), _jsx(Team.InviteForm, {}), _jsx(Team.MembersUnavailable, {}), _jsx(Team.MembersError, {}), _jsx(Team.StaleRolesNotice, {}), _jsx("div", { className: "fs-team__tablewrap", children: _jsx(Team.MembersTable, {}) }), _jsx(Team.MembersToast, {})] }));
}
export function TeamMembersPanel({ className, canManage, canRemove, title, refreshSignal, onMembersChanged, }) {
    return (_jsx(Team.Root, { sections: "members", canManage: canManage, canRemove: canRemove, refreshSignal: refreshSignal, onMembersChanged: onMembersChanged, children: _jsx(TeamMembersArrangement, { className: className, title: title }) }));
}
