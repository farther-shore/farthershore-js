"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useOptionalFsAuth } from "../react/mounted-context.js";
import { useOptionalReadScope } from "../react/scope.js";
import { usePermissionRequest } from "../react/use-permission-request.js";
import { AccessDenial } from "./parts/access-denial.js";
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
export function AccessDenied({ requiredPermission, variant = "page", title, description, onRequestAccess, className, }) {
    const own = usePermissionRequest(onRequestAccess === undefined ? requiredPermission : null);
    const { fs, organizationId } = useOptionalReadScope();
    const scoped = useOptionalFsAuth()?.organizationId;
    const target = scoped === undefined ? organizationId : scoped;
    const denied = own.status === "denied";
    const ask = onRequestAccess ??
        (denied || own.status === "available" ? own.request : undefined);
    return (_jsx(AccessDenial.Root
    // "Request sent" belongs to one permission, account and organization.
    , { variant: variant, ...(requiredPermission !== undefined ? { requiredPermission } : {}), ...(ask ? { onRequestAccess: () => ask() } : {}), requested: own.status === "requested", denied: denied, ...(className !== undefined ? { className } : {}), ...(title !== undefined ? { copy: { title } } : {}), children: description === undefined ? undefined : (_jsxs(_Fragment, { children: [_jsx(AccessDenial.Title, {}), _jsx(AccessDenial.Body, { children: description }), _jsx(AccessDenial.Denied, {}), _jsxs(AccessDenial.Actions, { children: [_jsx(AccessDenial.RequestButton, {}), _jsx(AccessDenial.Error, {})] }), _jsx(AccessDenial.Sent, {})] })) }, `${requiredPermission}:${fs?.context.identityVersion}:${target}`));
}
