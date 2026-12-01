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
     * When provided, renders a "Request access" button. Resolve the promise to
     * flip the button into a confirmation ("Request sent — an owner will
     * review it."); reject to show a retryable error. Wire it to
     * `fs.rbac.accessRequests.create(...)` or any custom flow.
     */
    onRequestAccess?: () => Promise<void> | void;
    /** Appended to the root card. */
    className?: string;
}
/**
 * A card that tells a signed-in member they lack a permission, names the
 * permission, and can offer a "Request access" button. It is the default
 * arrangement of the `AccessDenial` parts. Use it as the
 * fallback for a permission gate, a route guard, or a whole page body.
 *
 * It never suggests upgrading: the member's plan allows the surface, their
 * role does not. For plan limits use `UpgradePrompt` instead.
 *
 * @param props - The missing permission, copy overrides, and an optional
 *   request-access handler.
 * @category Access
 * @example Route-level deny with a request-access button
 * ```tsx
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import { AccessDenied } from "@farthershore/farthershore-js/components";
 *
 * declare const fs: FartherShoreClient;
 *
 * export function AuditLogDenied() {
 *   return (
 *     <AccessDenied
 *       requiredPermission="audit_log:read"
 *       onRequestAccess={async () => {
 *         await fs.rbac.accessRequests.create({ permission: "audit_log:read" });
 *       }}
 *     />
 *   );
 * }
 * ```
 */
export declare function AccessDenied({ requiredPermission, variant, title, description, onRequestAccess, className, }: AccessDeniedProps): import("react").JSX.Element;
