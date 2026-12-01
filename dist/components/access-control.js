"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Managed-RBAC access-control kit (FAR-698/FAR-700) — the self-managed SDK
// surface a builder drops into ANY custom frontend to get the whole
// subscriber-side RBAC management experience:
//
//   <FsAccessControl/>   the one-tag drop-in: the role editor, invitations, the
//                        access-request inbox, the member roster and the
//                        request-access form. Zero props, self-fetching under
//                        <FartherShoreRoot>.
//   <FsRoleEditor/>      standalone: org RBAC toggle, default-role picker, role
//                        list, and the create/edit role editor whose permission
//                        checkboxes are the DERIVED `fs.rbac.catalog()` grammar.
//   <FsMemberRoles/>     standalone: the member roster — team-role select,
//                        product-role assignment checkboxes, stale-role
//                        warnings, and remove (behind a confirm step).
//   <FsInviteMembers/>, <FsAcceptInvite/>, <FsRequestAccess/>,
//   <FsAccessRequestsInbox/>  the invitation and access-request pieces.
//
// THIS FILE IS THE DEFAULT ARRANGEMENTS, and nothing more. Each component is
// built only from public parts (`AccessControl`, `MemberRoles`, `Team` —
// inviting and accepting an invitation are team parts — `RequestAccess`,
// `AccessRequests`) and
// flow hooks — enforced by __tests__/access-control-wiring.test.ts — so
// anything they do a builder can do by arranging the same parts. The
// behavior (what is read, who may do what, the confirm steps) lives in the
// flows under ../flows/.
//
// ⚠️ UX ONLY: every gate here hides affordances a member can't exercise, but
// the gateway's `permission` constraint (and Core's team.manage_rbac enforce)
// is the security boundary — a mutation the caller isn't allowed to make is
// denied server-side regardless of what renders.
import { useMemberRolesFlow, } from "../react/index.js";
import { AccessControl } from "./parts/access-control.js";
import { AccessRequests } from "./parts/access-requests.js";
import { MemberRoles } from "./parts/member-roles.js";
import { RequestAccess } from "./parts/request-access.js";
import { Team } from "./parts/team.js";
/** The subscriber-management permission every /me/rbac/* route enforces
 *  (apps/core/src/routes/portal-customer/rbac.ts → `requirePermission(…,
 *  "team:manage_rbac")`). Used as the default editor gate. */
export const MANAGE_RBAC_PERMISSION = "team:manage_rbac";
/**
 * Lets an organization admin manage roles: turn role-based access on or off,
 * pick the default role for new members, and create or edit roles by ticking
 * the permissions they grant. The permission list comes from your business
 * definition, so it always matches what your API enforces.
 *
 * It loads its own data. It renders nothing for members who cannot view
 * role settings, or when your business does not use roles and the
 * organization has no account-level roles.
 *
 * @param props - Optional class name, manage override, and change callback.
 * @category Access
 * @example Roles section of the team settings page
 * ```tsx
 * import { FsRoleEditor } from "@farthershore/farthershore-js/components";
 *
 * export function RolesSettings() {
 *   return (
 *     <section>
 *       <h2>Roles</h2>
 *       <FsRoleEditor />
 *     </section>
 *   );
 * }
 * ```
 */
export function FsRoleEditor({ className, canManage, onRolesChanged, } = {}) {
    return (_jsxs(AccessControl.Root, { className: className, canManage: canManage, onRolesChanged: onRolesChanged, children: [_jsx(AccessControl.LoadError, {}), _jsx(AccessControl.Header, {}), _jsx(AccessControl.ActionError, {}), _jsxs(AccessControl.Body, { children: [_jsx(AccessControl.DefaultRole, {}), _jsxs("div", { className: "fs-rbac__block", children: [_jsxs("div", { className: "fs-card__head", children: [_jsx(AccessControl.RolesHeading, {}), _jsx(AccessControl.NewRoleButton, {})] }), _jsx(AccessControl.Empty, {}), _jsx(AccessControl.RoleList, {})] }), _jsx(AccessControl.Editor, {})] })] }));
}
/**
 * The organization's member list, where admins change each member's team
 * role, assign the roles your business defines, and remove members. It warns
 * about members holding roles that no longer exist.
 *
 * It loads its own data. If the team cannot be loaded it shows a read-only
 * list with the reason.
 *
 * @param props - Optional heading, manage and remove overrides, and refresh
 *   controls.
 * @category Team
 * @example Member list on the team page
 * ```tsx
 * import { FsMemberRoles } from "@farthershore/farthershore-js/components";
 *
 * export function MembersSection() {
 *   return <FsMemberRoles title="People" />;
 * }
 * ```
 */
export function FsMemberRoles({ className, canManage, canRemove, title = "Team members", refreshSignal, onMembersChanged, } = {}) {
    const members = useMemberRolesFlow({
        canManage,
        canRemove,
        refreshSignal,
        onMembersChanged,
    });
    return (_jsx(MemberRolesArrangement, { members: members, className: className, title: title }));
}
/** The roster's arrangement, over a flow its caller owns. */
function MemberRolesArrangement({ members, className, title, }) {
    return (_jsxs(MemberRoles.Root, { flow: members.flow, className: className, children: [_jsx("div", { className: "fs-card__head", children: _jsx(MemberRoles.Title, { children: title }) }), _jsx(MemberRoles.Unavailable, {}), _jsx(MemberRoles.ActionError, {}), _jsx(MemberRoles.StaleNotice, {}), _jsx(MemberRoles.Loading, {}), _jsx(MemberRoles.Error, {}), _jsx(MemberRoles.Empty, {}), _jsx(MemberRoles.Table, {})] }));
}
/**
 * An invite form (email, team role, and optional roles to grant) above the
 * list of pending invitations, which admins can revoke. Invitations are
 * emailed; the invite token is also shown once after creating one.
 *
 * It renders nothing unless you pass `canManage` and the member has the
 * `team:invite` permission.
 *
 * @param props - The manage flag, grantable roles, and class name.
 * @category Team
 * @example Invite section for admins
 * ```tsx
 * import { FsInviteMembers } from "@farthershore/farthershore-js/components";
 *
 * export function InviteSection({ isAdmin }: { isAdmin: boolean }) {
 *   return (
 *     <FsInviteMembers
 *       canManage={isAdmin}
 *       availableRoles={[{ roleKey: "analyst", name: "Analyst" }]}
 *     />
 *   );
 * }
 * ```
 */
export function FsInviteMembers({ className, canManage = false, availableRoles = [], } = {}) {
    return (_jsx(Team.Root, { sections: "invites", canManage: canManage, children: _jsxs(Team.Invites, { className: className, children: [_jsx("div", { className: "fs-card__head", children: _jsxs("div", { children: [_jsx(Team.InvitesTitle, {}), _jsx(Team.InvitesDescription, {})] }) }), _jsx(Team.InvitesError, {}), _jsxs(Team.InvitesForm, { children: [_jsx(Team.InvitesEmailField, {}), _jsx(Team.InvitesRoleField, {}), _jsx(Team.InvitesProductRoles, { roles: availableRoles }), _jsx(Team.InvitesSendButton, {})] }), _jsx(Team.InvitesSentNotice, {}), _jsx(Team.InvitesPendingList, {})] }) }));
}
/**
 * The page an invited person lands on from their invitation email. It shows
 * an "Accept invitation" button and the result. The signed-in user's email
 * must match the invitation; if it does not, or the invitation has expired
 * or was already used, the reason is shown.
 *
 * Mount it on a page that requires sign-in, such as `/accept-invite`.
 *
 * @param props - Optional token, success callback, and class name.
 * @category Team
 * @example `/accept-invite` page
 * ```tsx
 * import { FsAcceptInvite } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 *
 * export function AcceptInvitePage() {
 *   return (
 *     <main>
 *       <h1>Team invitation</h1>
 *       <FsAcceptInvite onAccepted={() => navigate("/settings/team")} />
 *     </main>
 *   );
 * }
 * ```
 */
export function FsAcceptInvite({ className, token, onAccepted, } = {}) {
    return (_jsx(Team.Root, { sections: "invitation", children: _jsxs(Team.Invitation, { className: className, token: token, onAccepted: onAccepted, children: [_jsx("div", { className: "fs-card__head", children: _jsx(Team.InvitationTitle, {}) }), _jsx(Team.InvitationAccepted, {}), _jsx(Team.InvitationError, {}), _jsx(Team.InvitationHint, {}), _jsx(Team.InvitationAcceptButton, {})] }) }));
}
/**
 * Lets any member ask for a permission: pick it from your business's
 * permission list, add an optional note, and send the request. It also lists
 * the member's own requests and their status. It renders nothing when your
 * business does not use roles.
 *
 * @param props - An optional class name.
 * @category Access
 * @example Request access on the team page
 * ```tsx
 * import { FsRequestAccess } from "@farthershore/farthershore-js/components";
 *
 * export function RequestAccessSection() {
 *   return (
 *     <section>
 *       <h2>Need more access?</h2>
 *       <FsRequestAccess />
 *     </section>
 *   );
 * }
 * ```
 */
export function FsRequestAccess({ className } = {}) {
    return (_jsxs(RequestAccess.Root, { className: className, children: [_jsx(RequestAccess.LoadError, {}), _jsx(RequestAccess.Header, {}), _jsx(RequestAccess.ActionError, {}), _jsx(RequestAccess.Form, {}), _jsx(RequestAccess.MyRequests, {})] }));
}
/**
 * The inbox where admins approve or deny members' access requests.
 * Approving grants the requested permission to that member.
 *
 * It renders nothing unless you pass `canManage`, and also hides itself when
 * your business does not use roles or the member is not allowed to review
 * requests.
 *
 * @param props - The manage flag and an optional class name.
 * @category Access
 * @example Requests inbox for admins
 * ```tsx
 * import { FsAccessRequestsInbox } from "@farthershore/farthershore-js/components";
 *
 * export function AccessRequestsSection({ isAdmin }: { isAdmin: boolean }) {
 *   return <FsAccessRequestsInbox canManage={isAdmin} />;
 * }
 * ```
 */
export function FsAccessRequestsInbox({ className, canManage = false, } = {}) {
    return (_jsxs(AccessRequests.Root, { className: className, canManage: canManage, children: [_jsx(AccessRequests.LoadError, {}), _jsx(AccessRequests.Header, {}), _jsx(AccessRequests.ActionError, {}), _jsx(AccessRequests.Empty, {}), _jsx(AccessRequests.List, {})] }));
}
/**
 * The complete team and access management page in one tag: the role editor,
 * member invitations, the access-request inbox, the member list, and the
 * request-access form, in that order. Each section shows only what the
 * signed-in member may use, and hides itself when it does not apply (for
 * example, the role sections when your business does not use roles).
 *
 * Creating or deleting a role refreshes the member list. Use the standalone
 * sections instead to build your own layout.
 *
 * @param props - Optional class name and manage and remove overrides.
 * @category Team
 * @example Team settings page
 * ```tsx
 * import { FsAccessControl } from "@farthershore/farthershore-js/components";
 *
 * export function TeamPage() {
 *   return (
 *     <main>
 *       <h1>Team</h1>
 *       <FsAccessControl />
 *     </main>
 *   );
 * }
 * ```
 */
export function FsAccessControl({ className, canManage, canRemove, } = {}) {
    // The roster's flow also answers what the sections around it need: whether
    // the team can be managed now, the roles your business defines, and what
    // the platform says the viewer may do.
    const members = useMemberRolesFlow({ canManage, canRemove });
    const offered = members.data.ok && (canManage ?? true);
    const callerMay = (permission) => members.data.callerActions.includes(permission);
    return (_jsxs("div", { className: className ? `fs-access-control ${className}` : "fs-access-control", children: [_jsx(FsRoleEditor, { canManage: canManage }), _jsx(FsInviteMembers, { canManage: offered && callerMay("team:invite"), availableRoles: members.data.productRoles }), _jsx(FsAccessRequestsInbox, { canManage: offered && callerMay(MANAGE_RBAC_PERMISSION) }), _jsx(MemberRolesArrangement, { members: members, title: "Team members" }), _jsx(FsRequestAccess, {})] }));
}
