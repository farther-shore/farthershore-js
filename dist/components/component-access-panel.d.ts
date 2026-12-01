export interface FsComponentAccessPanelProps {
    /** Appended to the root card. */
    className?: string;
    /** Whether the viewer may edit component access. Defaults to whether the
     *  signed-in member has the `team:manage_rbac` permission. When false the
     *  panel renders nothing. */
    canManage?: boolean;
}
/**
 * Lets an organization admin choose, for each portal component, which
 * permission a member needs to use it and what members without it see:
 * nothing (`hide`), a disabled control (`disable`), a read-only view
 * (`readOnly`), or an access-denied card (`denied`). It lists every built-in
 * component plus any `custom:<slug>` component that already has a setting.
 *
 * It renders nothing for members without `team:manage_rbac`, or when your
 * business does not use roles. These settings only change what the portal
 * shows; the gateway still enforces permissions on every request.
 *
 * @param props - Optional class name and edit-permission override.
 * @category Access
 * @example Component access tab on the team settings page
 * ```tsx
 * import {
 *   FsAccessControl,
 *   FsComponentAccessPanel,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function TeamSettingsPage() {
 *   return (
 *     <main>
 *       <FsAccessControl />
 *       <FsComponentAccessPanel />
 *     </main>
 *   );
 * }
 * ```
 */
export declare function FsComponentAccessPanel({ className, canManage, }?: FsComponentAccessPanelProps): import("react").JSX.Element;
