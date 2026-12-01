/** The subscriber-management permission every /me/rbac/* route enforces
 *  (apps/core/src/routes/portal-customer/rbac.ts → `requirePermission(…,
 *  "team:manage_rbac")`). Used as the default editor gate. */
export declare const MANAGE_RBAC_PERMISSION = "team:manage_rbac";
export interface FsRoleEditorProps {
    /** Appended to the root card. */
    className?: string;
    /** Whether the viewer may change settings and roles. Defaults to whether
     *  the signed-in member has `team:manage_rbac`. Pass a value to decide it
     *  yourself. Members who can view but not manage see it read-only. */
    canManage?: boolean;
    /** Called after any role or settings change, so a member list next to it
     *  can refresh its role columns. */
    onRolesChanged?: () => void;
}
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
export declare function FsRoleEditor({ className, canManage, onRolesChanged, }?: FsRoleEditorProps): import("react").JSX.Element;
export interface FsMemberRolesProps {
    /** Appended to the root card. */
    className?: string;
    /** Whether the viewer may change team roles and role assignments. When
     *  omitted, the signed-in member's own team permissions decide. Passing
     *  `false` hides the controls; passing `true` cannot grant more than the
     *  member's team permissions allow. */
    canManage?: boolean;
    /** Whether the viewer may remove members. When omitted, the signed-in
     *  member's own team permissions decide. */
    canRemove?: boolean;
    /**
     * Heading text.
     * @default "Team members"
     */
    title?: string;
    /** Change this number to reload the member list, for example after a role
     *  is created or deleted in a role editor next to it. */
    refreshSignal?: number;
    /** Called after a member's role assignments change. */
    onMembersChanged?: () => void;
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
export declare function FsMemberRoles({ className, canManage, canRemove, title, refreshSignal, onMembersChanged, }?: FsMemberRolesProps): import("react").JSX.Element;
export interface FsInviteMembersProps {
    /** Appended to the root card. */
    className?: string;
    /**
     * Whether the viewer may create and revoke invitations. Even when `true`,
     * members without the `team:invite` permission see nothing.
     * @default false
     */
    canManage?: boolean;
    /** The roles your business defines that an invitation can grant, shown as
     *  checkboxes on the invite form. */
    availableRoles?: readonly {
        roleKey: string;
        name: string;
    }[];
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
export declare function FsInviteMembers({ className, canManage, availableRoles, }?: FsInviteMembersProps): import("react").JSX.Element;
export interface FsAcceptInviteProps {
    /** Appended to the root card. */
    className?: string;
    /** The invitation token. When omitted, it is read from the `token` query
     *  parameter of the current URL, which is where the emailed link puts it. */
    token?: string;
    /** Called after the invitation is accepted, for example to navigate to
     *  the dashboard. */
    onAccepted?: () => void;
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
export declare function FsAcceptInvite({ className, token, onAccepted, }?: FsAcceptInviteProps): import("react").JSX.Element;
export interface FsRequestAccessProps {
    /** Appended to the root card. */
    className?: string;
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
export declare function FsRequestAccess({ className }?: FsRequestAccessProps): import("react").JSX.Element;
export interface FsAccessRequestsInboxProps {
    /** Appended to the root card. */
    className?: string;
    /**
     * Whether the viewer may approve or deny requests. When `false` the inbox
     * renders nothing.
     * @default false
     */
    canManage?: boolean;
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
export declare function FsAccessRequestsInbox({ className, canManage, }?: FsAccessRequestsInboxProps): import("react").JSX.Element;
export interface FsAccessControlProps {
    /** Appended to the wrapper. */
    className?: string;
    /** Whether the viewer may change settings, roles and assignments. When
     *  omitted, each section decides from the signed-in member's own
     *  permissions. Pass a value to control every section with one flag. */
    canManage?: boolean;
    /** Whether the viewer may remove members. When omitted, the signed-in
     *  member's own team permissions decide. */
    canRemove?: boolean;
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
export declare function FsAccessControl({ className, canManage, canRemove, }?: FsAccessControlProps): import("react").JSX.Element;
