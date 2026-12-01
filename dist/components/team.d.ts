/** The member-removal permission the roster's Remove action maps to (the
 *  template's canRemove derivation). */
export declare const REMOVE_MEMBER_PERMISSION = "team:remove_member";
export interface FsTeamRolesSectionProps {
    /** Appended to the section's root. */
    className?: string;
    /** Whether the viewer may change roles. Omitted → the live caller's `team:manage_rbac`
     *  permission. Without it the roles render read-only. */
    canManage?: boolean;
    /** Fired after any role mutation (a sibling members section uses it to
     *  refresh its role selects and product-role chips). */
    onRolesChanged?: () => void;
    /** Bump to reload the roles (wire a members section's onMembersChanged to
     *  a counter and pass it here, so member counts stay current). */
    refreshSignal?: number;
}
/** @param props Optional management override, refresh wiring and class
 *  name. */
declare function FsTeamRolesSectionImpl({ className, canManage, onRolesChanged, refreshSignal, }?: FsTeamRolesSectionProps): import("react").JSX.Element;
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
export declare const FsTeamRolesSection: typeof FsTeamRolesSectionImpl;
export interface FsTeamMembersSectionProps {
    /** Appended to the section's root. */
    className?: string;
    /** Whether the viewer may invite and change roles/assignments. Omitted →
     *  the server caller's team permissions. */
    canManage?: boolean;
    /** Whether the viewer may remove members. Omitted → the server caller's remove permission. */
    canRemove?: boolean;
    /** Heading text. Defaults to "Members". */
    title?: string;
    /** Bump to force a roster refetch (wire a roles section's onRolesChanged to
     *  a counter and pass it here). */
    refreshSignal?: number;
    /** Fired after a member's role, product assignments, or membership changes. */
    onMembersChanged?: () => void;
}
/** @param props Optional permission overrides, heading, refresh wiring and
 *  class name. */
declare function FsTeamMembersSectionImpl({ className, canManage, canRemove, title, refreshSignal, onMembersChanged, }?: FsTeamMembersSectionProps): import("react").JSX.Element;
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
export declare const FsTeamMembersSection: typeof FsTeamMembersSectionImpl;
export interface FsTeamAccessRequestsSectionProps {
    /** Appended to the section's root card. */
    className?: string;
    /** Whether the viewer may resolve requests. Defaults to the signed-in
     *  member's `team:manage_rbac` claim (the inbox itself defaults to false, so
     *  the section resolves the claim for it). */
    canManage?: boolean;
}
/** @param props Optional management override and class name. */
declare function FsTeamAccessRequestsSectionImpl({ className, canManage, }?: FsTeamAccessRequestsSectionProps): import("react").JSX.Element;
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
export declare const FsTeamAccessRequestsSection: typeof FsTeamAccessRequestsSectionImpl;
export interface FsTeamComponentAccessSectionProps {
    /** Appended to the section's root card. */
    className?: string;
    /** Whether the viewer may edit component policies. Omitted → the panel's own
     *  self-gate (the `team:manage_rbac` claim; non-managers render nothing). */
    canManage?: boolean;
}
/** @param props Optional management override and class name. */
declare function FsTeamComponentAccessSectionImpl({ className, canManage, }?: FsTeamComponentAccessSectionProps): import("react").JSX.Element;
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
export declare const FsTeamComponentAccessSection: typeof FsTeamComponentAccessSectionImpl;
export interface FsTeamProps {
    /** Appended to the wrapper. */
    className?: string;
    /** Whether the viewer may manage the team. Defaults to the live
     *  team-role caller authority; false restricts management. Also decides the
     *  read-only banner. */
    canManage?: boolean;
    /** Whether the viewer may remove members. Defaults to the live
     *  team-role caller's `team:remove_member` permission. */
    canRemove?: boolean;
}
/** @param props Optional permission overrides and class name. */
declare function FsTeamImpl({ className, canManage, canRemove }?: FsTeamProps): import("react").JSX.Element;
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
export declare const FsTeam: typeof FsTeamImpl;
export {};
