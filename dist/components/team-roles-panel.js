"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The Team page's "Roles & permissions" section (internal — the public entry
// point is FsTeamRolesSection in ./team.tsx).
//
// Two kinds of role live here, and the copy keeps them apart:
//   - TEAM roles — what a member can do on this team's account: billing, API
//     keys, invites, team settings. Every member holds exactly one: Owner,
//     the built-in Admin / Member, or a custom role. A card per role
//     (coverage bar, per-resource chips, member count), the inline grouped
//     permission editor (with "Restore defaults" for the built-ins), "+ New
//     role" and delete.
//   - PRODUCT roles (Managed RBAC) — which of the product's API routes a
//     member's access can call. Optional; a member can hold several.
//
// Anyone with `team:read` sees the team roles; only `team:manage_rbac` gets
// the edit / create / delete controls. Nobody grants beyond their own, and
// the Owner role is never editable.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more: it is built only
// from the public `Team` parts (enforced by __tests__/team-wiring.test.ts).
//
// ⚠️ UX ONLY: hiding an action a viewer cannot perform is a courtesy; the
// platform enforces every permission server-side regardless of what renders.
import { Team } from "./parts/team.js";
/** The Roles & permissions section as parts, for a surrounding `Team.Root`. */
export function TeamRolesArrangement({ className }) {
    return (_jsxs(Team.Roles, { className: className, children: [_jsxs("header", { className: "fs-team__head", children: [_jsxs("div", { children: [_jsx(Team.RolesTitle, {}), _jsx(Team.RolesDescription, {}), _jsx(Team.RolesViewOnly, {})] }), _jsx(Team.RoleCreateButton, {})] }), _jsx(Team.RolesNotice, {}), _jsx(Team.RolesError, {}), _jsx(Team.RoleCreateForm, { scope: "team" }), _jsx(Team.RoleList, {}), _jsxs(Team.ProductRoles, { children: [_jsxs("div", { className: "fs-team__subhead", children: [_jsxs("div", { children: [_jsx(Team.ProductRolesTitle, {}), _jsx(Team.ProductRolesDescription, {})] }), _jsx(Team.ProductRolesActions, {})] }), _jsx(Team.ProductDefaultRole, {}), _jsx(Team.RoleCreateForm, { scope: "product" }), _jsx(Team.ProductRoleList, {})] }), _jsx(Team.RolesToast, {})] }));
}
export function TeamRolesPanel({ className, canManage, onRolesChanged, refreshSignal, }) {
    return (_jsx(Team.Root, { sections: "roles", canManage: canManage, refreshSignal: refreshSignal, onRolesChanged: onRolesChanged, children: _jsx(TeamRolesArrangement, { className: className }) }));
}
