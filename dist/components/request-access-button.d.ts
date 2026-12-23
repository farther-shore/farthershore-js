export interface RequestAccessButtonProps {
    /** The missing permission, as `<subject>:<verb>`. */
    permission: string;
    /**
     * The button's text.
     * @default "Request access", or "Ask again" after a denial
     */
    label?: string;
    /** Appended to the button. */
    className?: string;
}
/**
 * A button that asks the organization's owners and admins for one permission
 * the signed-in member lacks. Once a request is open it says so instead, also
 * after a reload. If the last request was denied, it says that and offers to ask
 * again. It renders nothing when the member holds the permission or the
 * business does not use roles.
 *
 * @param props - The permission, and optional text.
 * @category Access
 * @example Beside a disabled control
 * ```tsx
 * import {
 *   RequestAccessButton,
 *   usePermissionAction,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function ExportReports() {
 *   const { disabled } = usePermissionAction("reports:export");
 *   return (
 *     <>
 *       <button type="button" disabled={disabled}>
 *         Export
 *       </button>
 *       <RequestAccessButton permission="reports:export" />
 *     </>
 *   );
 * }
 * ```
 */
export declare function RequestAccessButton({ permission, label, className, }: RequestAccessButtonProps): import("react").JSX.Element | null;
