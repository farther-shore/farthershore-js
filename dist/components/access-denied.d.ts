import type { ReactNode } from "react";
export interface AccessDeniedProps {
    /** The missing permission, named for the user (e.g. `audit_log:read`).
     *  Omit when unknown (a bare 403). */
    requiredPermission?: string;
    /**
     * Presentation size: `page` for a route-level deny, `inline` for an
     * embedded section.
     * @default "page"
     */
    variant?: "page" | "inline";
    /**
     * Override the title.
     * @default "You don't have access to this"
     */
    title?: string;
    /** Extra context under the title (defaults to a role-based explanation). */
    description?: ReactNode;
    /**
     * What the "Request access" button does. By default it asks the
     * organization's owners and admins for `requiredPermission`, and shows that
     * a request is open, or was denied, after a reload too. Pass a handler for your own flow:
     * resolve to show the confirmation, reject to show a retryable error. Pass
     * `null` for no button.
     */
    onRequestAccess?: (() => Promise<void> | void) | null;
    /** Appended to the root card. */
    className?: string;
}
/**
 * A card that tells a signed-in member they lack a permission, names the
 * permission, and lets them ask for it with a "Request access" button. It is the default
 * arrangement of the `AccessDenial` parts. Use it as the
 * fallback for a permission gate, a route guard, or a whole page body.
 *
 * It never suggests upgrading: the member's plan allows the surface, their
 * role does not. For plan limits use `UpgradePrompt` instead.
 *
 * The button appears when `requiredPermission` is given and an owner or admin
 * can approve it. It is not shown when the business does not use roles.
 *
 * @param props - The missing permission, copy overrides, and an optional
 *   request-access handler.
 * @category Access
 * @example Route-level deny with a request-access button
 * ```tsx
 * import { AccessDenied } from "@farthershore/farthershore-js/components";
 *
 * export function AuditLogDenied() {
 *   return <AccessDenied requiredPermission="audit_log:read" />;
 * }
 * ```
 */
export declare function AccessDenied({ requiredPermission, variant, title, description, onRequestAccess, className, }: AccessDeniedProps): import("react").JSX.Element;
