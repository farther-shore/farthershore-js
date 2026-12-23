import { type ComponentType, type ReactNode } from "react";
import { type ComponentGateMode, type ResolvedComponentPolicy } from "../component-policy.js";
import { usePermissionReadOnly } from "../react/gate-context.js";
export { usePermissionReadOnly };
/** The gate's resolved state. `loading` until auth + the RBAC claim settle
 *  (no flash-of-denied-content); then `granted` or `denied`. */
export type PermissionGateStatus = "loading" | "granted" | "denied";
/**
 * Resolve a required permission against the signed-in member's claim.
 * Returns `loading` until the auth layer AND the server-resolved permissions
 * settle, so consumers can hold a pending state instead of flashing a deny.
 *
 * A custom builder component, permission-aware in one line:
 * ```tsx
 * const { status } = usePermissionGate("reports:write");
 * if (status !== "granted") return null;
 * ```
 */
export declare function usePermissionGate(permission: string): {
    status: PermissionGateStatus;
    /** Convenience: `status === "granted"`. */
    granted: boolean;
};
/**
 * Resolve a COMPONENT id's gate: the fail-closed policy (permission + deny
 * render) plus its granted/denied status for the signed-in member.
 * Server-projected capabilities remain required alongside permission overrides.
 * Presentational components resolve `granted` unconditionally; unknown ids or
 * invalid resolved policies deny regardless of permissions.
 */
export declare function useComponentGate(componentId: string): {
    status: PermissionGateStatus;
    granted: boolean;
    policy: ResolvedComponentPolicy;
};
/**
 * The gate state for a MUTATING control (button/form) — `allowed` when the
 * member's claim grants the write permission, `disabled` while it doesn't
 * (loading, denied, or rendered inside a `readOnly` gate).
 *
 * Accepts a component id (`plans_table`, `custom:report-builder` — resolves
 * the policy's `writePermission`) or a bare permission key (anything with a
 * `:`, e.g. `apikey:rotate`).
 */
export declare function usePermissionAction(componentIdOrPermission: string): {
    allowed: boolean;
    disabled: boolean;
};
export interface PermissionGateProps {
    /** The required permission, as `<subject>:<verb>` (for example
     *  `reports:write` or `apikey:read`). Omit it when you pass `component`,
     *  which supplies the permission. Passing both makes this permission
     *  replace the component's. */
    permission?: string;
    /** A component id (`plans_table`, or `custom:<slug>` for your own
     *  components). The required permission and the default deny behavior
     *  come from that component's access policy, which an organization admin
     *  can change. Unknown ids are always denied. */
    component?: string;
    /** The subtree to reveal when the permission is granted. */
    children?: ReactNode;
    /**
     * How the gate renders on DENY (the contracts gate-mode vocabulary):
     *  - `hide` (default) — nothing at all: no placeholder, the layout reflows.
     *  - `disable` — the subtree, genuinely inert, in a disabled `<fieldset>`:
     *    nothing in it can be operated by any input. A disabled group named by
     *    a stated reason ("Unavailable: this needs …") sits outside the inert
     *    part, so assistive technology learns what is unavailable and why. A
     *    "Request access" button beside it asks for the permission.
     *  - `readOnly` — the subtree in a read-only context;
     *    permission-aware components render non-editable views.
     *  - `denied` — the `fallback` node when given, else `<AccessDenied>`
     *    naming the missing permission, with a "Request access" button.
     * Defaults to the component policy's mode when `component` is given, else
     * `hide`.
     */
    mode?: ComponentGateMode;
    /** Custom denied content for `mode="denied"` (typically `<AccessDenied
     *  requiredPermission={…}>`); also used as the deny render if provided
     *  with the default `hide` mode. */
    fallback?: ReactNode;
    /** Explicit development-only opt-in for rendering a sensitive component
     *  under a bare provider (`skipAuth`). Defaults to false. */
    allowSensitiveWithoutAuth?: boolean;
}
/**
 * Shows its children only when the signed-in member's role grants a
 * permission. While permissions load it renders an empty busy placeholder, so
 * nothing flashes; when denied it hides, disables, or replaces the content
 * according to `mode`.
 *
 * This hides controls a member can't use. It is not a security boundary: the
 * gateway still checks the permission on every request. An empty gate (no
 * `permission` and no `component`) and unknown component ids are denied.
 *
 * @param props The permission or component to check, how to render a deny,
 *   and the gated content.
 * @example Gate an action by permission
 * ```tsx
 * import { PermissionGate } from "@farthershore/farthershore-js/components";
 *
 * export function ReportsToolbar() {
 *   return (
 *     <PermissionGate permission="reports:write" mode="disable">
 *       <button type="button">New report</button>
 *     </PermissionGate>
 *   );
 * }
 * ```
 * @example Gate by component id
 * ```tsx
 * import {
 *   AuditLogTable,
 *   PermissionGate,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AuditPage() {
 *   return (
 *     <PermissionGate component="audit_log" mode="denied">
 *       <AuditLogTable />
 *     </PermissionGate>
 *   );
 * }
 * ```
 * @category Access
 */
export declare function PermissionGate({ permission, component, children, mode, fallback, allowSensitiveWithoutAuth, }: PermissionGateProps): import("react").JSX.Element | null;
/**
 * Wraps a component in a {@link PermissionGate}, so every place you render it
 * is gated the same way. Use it for your own components and route elements.
 *
 * @param Component The component to gate. Its props pass through unchanged.
 * @param componentIdOrPermission A permission such as `reports:write`, or a
 *   component id such as `plans_table` or `custom:reports`. A value with a
 *   `:` that does not start with `custom:` is treated as a permission.
 * @param opts How the gate renders when access is denied.
 * @returns A component with the same props as `Component` that renders it
 *   only when access is granted.
 * @example
 * ```tsx
 * import { withGate } from "@farthershore/farthershore-js/components";
 *
 * function ReportsPanel({ title }: { title: string }) {
 *   return <section>{title}</section>;
 * }
 *
 * export const GatedReports = withGate(ReportsPanel, "custom:reports", {
 *   mode: "denied",
 * });
 * ```
 * @category Access
 */
export declare function withGate<C extends ComponentType<any>>(Component: C, componentIdOrPermission: string, opts?: {
    /** How the gate renders on deny, as {@link PermissionGateProps.mode}.
     *  Defaults to the component policy's mode, else `hide`. */
    mode?: ComponentGateMode;
    /** Content shown instead when access is denied. */
    fallback?: ReactNode;
}): C;
