"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsTeam — the SDK's one-tag "team tab", mounted by the dev-portal template at
// /settings/team. One page, two primary sections, plus the Managed-RBAC
// extras that ride along:
//
//   <FsTeamMembersSection/>         Members: the invite bar (email + role +
//                                   "Send invite") over one table of members
//                                   AND pending invites — inline role select,
//                                   product-role chips, two-step
//                                   Remove / Revoke.
//   <FsTeamRolesSection/>           Roles & permissions: a card per TEAM role
//                                   (Owner, Admin, Member, custom roles) — what
//                                   a member can do in this account — with an
//                                   inline grouped permission editor, "Restore
//                                   defaults" and "+ New role"; then the
//                                   PRODUCT roles block (which API routes a
//                                   member's access can call).
//   <FsTeamAccessRequestsSection/>  the managers' request inbox
//                                   (FsAccessRequestsInbox)
//   <FsTeamComponentAccessSection/> per-component gate policies
//                                   (FsComponentAccessPanel)
//
// Each subsection is a builder-mountable piece that appends its own
// `fs-team__*` class and hides itself when it does not apply (the roles
// section for a viewer who cannot read roles, the inbox for a non-manager).
// A viewer with `team:read` but not `team:manage_rbac` sees the roles
// read-only.
//
// Gating: the live team-role caller supplies action authority, owner tier,
// and a grant ceiling; explicit false props can restrict those gates. Missing caller
// fails closed. Each member action checks its own account permission.
//
// The team sections are DEFAULT ARRANGEMENTS of the public `Team` parts over
// the team flow (enforced by __tests__/team-wiring.test.ts). FsTeam runs ONE
// flow for the whole page, so a change in one section refreshes the other.
//
// ⚠️ UX ONLY: every gate here hides affordances a member can't exercise; the
// platform's server-side enforcement stays the security boundary.
import { cx } from "./_internal.js";
import { makeSafe } from "./safe.js";
import { usePermissionReadOnly, usePermissionAction, } from "./permission-gate.js";
import { FsAccessRequestsInbox, FsRequestAccess, MANAGE_RBAC_PERMISSION, } from "./access-control.js";
import { FsComponentAccessPanel } from "./component-access-panel.js";
import { Team } from "./parts/team.js";
import { TeamMembersArrangement, TeamMembersPanel, } from "./team-members-panel.js";
import { TeamRolesArrangement, TeamRolesPanel } from "./team-roles-panel.js";
/** The member-removal permission the roster's Remove action maps to (the
 *  template's canRemove derivation). */
export const REMOVE_MEMBER_PERMISSION = "team:remove_member";
/** @param props Optional management override, refresh wiring and class
 *  name. */
function FsTeamRolesSectionImpl({ className, canManage, onRolesChanged, refreshSignal, } = {}) {
    // Hides itself (renders nothing) when the viewer cannot read roles. A
    // scope change starts a new flow, which discards drafts and confirmations.
    return (_jsx(TeamRolesPanel, { className: className, canManage: canManage, onRolesChanged: onRolesChanged, ...(refreshSignal !== undefined ? { refreshSignal } : {}) }));
}
/**
 * The "Roles & permissions" section of the team page: a card per team role
 * showing what a member with that role can do, an inline permission editor,
 * and a "+ New role" button. Below them, the product roles that decide which
 * API routes a member can call.
 *
 * Read-only for viewers without `team:manage_rbac`, and renders nothing for
 * viewers who cannot read roles.
 *
 * To pair it with {@link FsTeamMembersSection}, keep two counters: bump one in
 * this section's `onRolesChanged` and pass it to the members section's
 * `refreshSignal`, and bump the other in the members section's
 * `onMembersChanged` and pass it to this section's `refreshSignal`. `FsTeam`
 * wires the two sections exactly this way.
 *
 * @example
 * ```tsx
 * import { FsTeamRolesSection } from "@farthershore/farthershore-js/components";
 *
 * export function RolesPage() {
 *   return <FsTeamRolesSection className="roles-page" />;
 * }
 * ```
 * @category Team
 */
export const FsTeamRolesSection = makeSafe("Roles & permissions", FsTeamRolesSectionImpl);
/** @param props Optional permission overrides, heading, refresh wiring and
 *  class name. */
function FsTeamMembersSectionImpl({ className, canManage, canRemove, title, refreshSignal, onMembersChanged, } = {}) {
    return (_jsx(TeamMembersPanel, { className: className, canManage: canManage, canRemove: canRemove, onMembersChanged: onMembersChanged, ...(title !== undefined ? { title } : {}), ...(refreshSignal !== undefined ? { refreshSignal } : {}) }));
}
/**
 * The Members section of the team page: an invite bar (email, role, "Send
 * invite") over one table of members and pending invitations, with an inline
 * role picker, product-role chips, and two-step Remove and Revoke.
 *
 * Controls appear only for what the viewer may do, and the last owner cannot
 * be removed.
 *
 * @example
 * ```tsx
 * import { FsTeamMembersSection } from "@farthershore/farthershore-js/components";
 *
 * export function MembersPage() {
 *   return <FsTeamMembersSection title="People" />;
 * }
 * ```
 * @category Team
 */
export const FsTeamMembersSection = makeSafe("Team members", FsTeamMembersSectionImpl);
/** @param props Optional management override and class name. */
function FsTeamAccessRequestsSectionImpl({ className, canManage, } = {}) {
    // The inbox needs an explicit boolean (its own default is false) — resolve
    // the manage claim here, the same signal the template page derives.
    const { allowed: permCanManage } = usePermissionAction(MANAGE_RBAC_PERMISSION);
    return (_jsx(FsAccessRequestsInbox, { className: cx("fs-team__requests", className), canManage: canManage ?? permCanManage }));
}
/**
 * The access-requests section of the team page: the inbox where team managers
 * approve or deny members' requests for more permissions.
 *
 * Renders nothing for viewers who cannot manage roles, or when your business
 * does not use managed roles.
 *
 * @example
 * ```tsx
 * import { FsTeamAccessRequestsSection } from "@farthershore/farthershore-js/components";
 *
 * export function RequestsPage() {
 *   return <FsTeamAccessRequestsSection />;
 * }
 * ```
 * @category Team
 */
export const FsTeamAccessRequestsSection = makeSafe("Access requests", FsTeamAccessRequestsSectionImpl);
/** @param props Optional management override and class name. */
function FsTeamComponentAccessSectionImpl({ className, canManage, } = {}) {
    return (_jsx(FsComponentAccessPanel, { className: cx("fs-team__component-access", className), canManage: canManage }));
}
/**
 * The component-access section of the team page, where an admin sets which
 * permission each portal component requires and how it behaves when a member
 * lacks it.
 *
 * Renders nothing for viewers without `team:manage_rbac`, or when your
 * business does not use managed roles.
 *
 * @example
 * ```tsx
 * import { FsTeamComponentAccessSection } from "@farthershore/farthershore-js/components";
 *
 * export function ComponentAccessPage() {
 *   return <FsTeamComponentAccessSection />;
 * }
 * ```
 * @category Team
 */
export const FsTeamComponentAccessSection = makeSafe("Component access", FsTeamComponentAccessSectionImpl);
/** @param props Optional permission overrides and class name. */
function FsTeamImpl({ className, canManage, canRemove } = {}) {
    const readOnly = usePermissionReadOnly();
    const { allowed: productCanManage } = usePermissionAction(MANAGE_RBAC_PERMISSION);
    const resolvedProductManage = !readOnly && (canManage ?? productCanManage);
    return (_jsx(Team.Root, { sections: "all", canManage: canManage, canRemove: canRemove, children: _jsxs(Team.Page, { className: className, children: [_jsx(Team.ReadOnlyNotice, {}), _jsx(TeamMembersArrangement, {}), _jsx(TeamRolesArrangement, {}), _jsx(FsTeamAccessRequestsSection, { canManage: resolvedProductManage }), _jsx(FsRequestAccess, { className: "fs-team__request-access" }), _jsx(FsTeamComponentAccessSection, { canManage: resolvedProductManage })] }) }));
}
/**
 * A complete team page in one component: members and invitations, roles and
 * permissions, the access-requests inbox, a form to request access, and
 * component-access settings. Works with no props.
 *
 * Each section shows only what the viewer may do, and viewers who can't
 * change anything see a read-only notice. Pass `canManage={false}` or
 * `canRemove={false}` to restrict it further. To arrange the sections
 * yourself, use {@link FsTeamMembersSection}, {@link FsTeamRolesSection},
 * {@link FsTeamAccessRequestsSection} and {@link FsTeamComponentAccessSection}.
 *
 * @example
 * ```tsx
 * import { FsTeam } from "@farthershore/farthershore-js/components";
 *
 * export function TeamPage() {
 *   return (
 *     <div className="settings-page">
 *       <h1>Team</h1>
 *       <FsTeam />
 *     </div>
 *   );
 * }
 * ```
 * @category Team
 */
export const FsTeam = makeSafe("Team", FsTeamImpl);
