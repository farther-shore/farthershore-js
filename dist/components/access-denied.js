"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AccessDenial } from "./parts/access-denial.js";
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
export function AccessDenied({ requiredPermission, variant = "page", title, description, onRequestAccess, className, }) {
    return (_jsx(AccessDenial.Root, { variant: variant, ...(requiredPermission !== undefined ? { requiredPermission } : {}), ...(onRequestAccess !== undefined ? { onRequestAccess } : {}), ...(className !== undefined ? { className } : {}), ...(title !== undefined ? { copy: { title } } : {}), children: description === undefined ? undefined : (_jsxs(_Fragment, { children: [_jsx(AccessDenial.Title, {}), _jsx(AccessDenial.Body, { children: description }), _jsxs(AccessDenial.Actions, { children: [_jsx(AccessDenial.RequestButton, {}), _jsx(AccessDenial.Error, {})] }), _jsx(AccessDenial.Sent, {})] })) }));
}
