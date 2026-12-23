"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// PermissionGate / usePermissionGate — declarative Managed-RBAC gates (UA-7,
// v2 in the Permissions Kernel Wave 5).
//
// The RBAC axis of UI gating: WHO the signed-in member is (their resolved
// permissions), independently from WHAT routes the subscriber's plan grants.
// A permission deny never routes to an upsell — the viewer's PLAN allows the
// surface; their ROLE doesn't.
//
// v2 adds the COMPONENT axis: `<PermissionGate component="plans_table">`
// resolves its permission + deny render through the fail-closed
// component-policy resolver (builder registration → subscriber /me overlay →
// managed defaults → derived defaults; unknown ids → DENIED). Every component
// with an id in MANAGED_COMPONENT_DEFAULTS self-gates through this path — an
// invariant ENFORCED by test/component-self-gate.test.ts, which also forces an
// explicit decision (gate or annotated allowlist entry) for every other
// exported data component. `withGate` / `usePermissionAction` extend the same
// resolution to arbitrary builder components and mutating controls.
//
// Layout-agnostic by design (SDK-first tenet): no template imports, no route
// assumptions — a builder composes these into ANY custom frontend. The check
// rides `useFsAuth()` (server-resolved permissions from `GET /me` under
// <FartherShoreRoot>), and the keys are the SAME unified-grammar tokens the
// gateway enforces (`<subject>:<verb>`, `<subject>:*`, `*`), so what the UI
// hides and what the edge denies can't drift.
//
// ⚠️ UX ONLY: gating rendered UI hides affordances a member can't exercise,
// but the gateway's `permission` constraint is the security boundary — a
// request without the required permission is denied at the edge regardless of
// what the client renders.
import { useContext, useId, useMemo, } from "react";
import { useFsAuth, useOptionalFsAuth } from "./auth.js";
import { AccessDenied } from "./access-denied.js";
import { RequestAccessButton } from "./request-access-button.js";
import { dataFloorPermissionFor, resolveComponentPolicy, } from "../component-policy.js";
import { isValidPermissionRequirement } from "../permissions.js";
import { PassedGateContext, PermissionReadOnlyContext, permissionActionAllowed, projectionGranted, usePermissionReadOnly, } from "../react/gate-context.js";
export { usePermissionReadOnly };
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
export function usePermissionGate(permission) {
    const auth = useFsAuth();
    if (!auth.loaded || !auth.authzLoaded) {
        return { status: "loading", granted: false };
    }
    if (!isValidPermissionRequirement(permission)) {
        return { status: "denied", granted: false };
    }
    const granted = auth.hasPermission(permission);
    return { status: granted ? "granted" : "denied", granted };
}
/**
 * Resolve a COMPONENT id's gate: the fail-closed policy (permission + deny
 * render) plus its granted/denied status for the signed-in member.
 * Server-projected capabilities remain required alongside permission overrides.
 * Presentational components resolve `granted` unconditionally; unknown ids or
 * invalid resolved policies deny regardless of permissions.
 */
export function useComponentGate(componentId) {
    const auth = useOptionalFsAuth();
    const policy = resolveComponentPolicy(componentId, auth?.componentPolicies);
    if (policy.unknown) {
        // Invalid policies are denied even before auth settles — there is nothing
        // a claim, including a wildcard, may grant.
        return { status: "denied", granted: false, policy };
    }
    if (policy.presentational) {
        return { status: "granted", granted: true, policy };
    }
    if (auth === null) {
        // Bare-provider convenience never exposes a sensitive managed surface.
        return policy.sensitive || !projectionGranted(policy, auth)
            ? { status: "denied", granted: false, policy }
            : { status: "granted", granted: true, policy };
    }
    if (!auth.loaded || !auth.authzLoaded) {
        return { status: "loading", granted: false, policy };
    }
    const granted = projectionGranted(policy, auth) &&
        policy.requiredPermissions.every(auth.hasPermission);
    return { status: granted ? "granted" : "denied", granted, policy };
}
/**
 * The gate state for a MUTATING control (button/form) — `allowed` when the
 * member's claim grants the write permission, `disabled` while it doesn't
 * (loading, denied, or rendered inside a `readOnly` gate).
 *
 * Accepts a component id (`plans_table`, `custom:report-builder` — resolves
 * the policy's `writePermission`) or a bare permission key (anything with a
 * `:`, e.g. `apikey:rotate`).
 */
export function usePermissionAction(componentIdOrPermission) {
    const auth = useOptionalFsAuth();
    const readOnly = usePermissionReadOnly();
    const allowed = !readOnly && permissionActionAllowed(auth, componentIdOrPermission);
    return { allowed, disabled: !allowed };
}
/** A pending placeholder while the claim resolves — visually empty (no layout
 *  box) but aria-busy so assistive tech announces pending, not absent.
 *  Prevents a flash of unauthorized content while permissions resolve. */
function GatePending() {
    return (_jsx("span", { "aria-busy": "true", "aria-live": "polite", style: { display: "contents" } }));
}
/** `disable` mode. The subtree is `inert`: nothing in it can be operated by
 *  any input (pointer, keys, a link's context menu, a custom widget's own
 *  keys), which only `inert` guarantees. Its form controls are also disabled
 *  by the fieldset. A named, disabled group outside the inert part states why
 *  it is unavailable, so assistive technology still learns it is there
 *  (audit M14: `inert` alone hid it without a word), and offers to ask for
 *  the missing permission. */
function DisabledGate({ permissions, missing, children, }) {
    const reasonId = useId();
    const needed = permissions.join(", ");
    return (_jsxs("div", { role: "group", "aria-disabled": "true", "aria-labelledby": reasonId, children: [_jsx("p", { id: reasonId, className: "fs-muted fs-permission-disabled__reason", children: needed
                    ? `Unavailable: this needs the ${needed} permission.`
                    : "Unavailable: you don't have permission to use this." }), missing ? _jsx(RequestAccessButton, { permission: missing }) : null, _jsx("fieldset", { disabled: true, 
                // Set as a DOM attribute via ref, not JSX: React 18 drops
                // boolean-valued unknown attributes (`inert` became a known prop only
                // in React 19) and this package peers `^18 || ^19`.
                ref: (el) => el?.setAttribute("inert", ""), className: "fs-permission-disabled", children: children })] }));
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
export function PermissionGate({ permission, component, children, mode, fallback, allowSensitiveWithoutAuth = false, }) {
    const auth = useOptionalFsAuth();
    // A gate nested inside a gate for the SAME component id that already let its
    // children through has nothing left to decide (`<ApiKeys.Root>` inside
    // `<ApiKeysPanel>`): given the same inputs it would make the same decision,
    // so it passes through instead of gating (and wrapping) twice. Only pure
    // policy gates take part — one with its own `permission` or `mode` decides
    // for itself and vouches for nobody — and only under the managed auth layer.
    const passedGates = useContext(PassedGateContext);
    const tracked = component !== undefined &&
        permission === undefined &&
        mode === undefined &&
        auth !== null;
    const alreadyPassed = tracked && passedGates.has(component);
    const nextPassedGates = useMemo(() => tracked && !passedGates.has(component)
        ? new Set([...passedGates, component])
        : passedGates, [tracked, passedGates, component]);
    if (alreadyPassed)
        return _jsx(_Fragment, { children: children });
    const pass = (node) => (_jsx(PassedGateContext.Provider, { value: nextPassedGates, children: node }));
    let effectivePermission;
    let effectiveMode;
    let unknown = false;
    let presentational = false;
    let sensitive = false;
    let effectiveRequiredPermissions = [];
    let projected = true;
    if (component !== undefined) {
        const policy = resolveComponentPolicy(component, auth?.componentPolicies);
        const invalidExplicitPermission = permission !== undefined && !isValidPermissionRequirement(permission);
        effectivePermission = permission ?? policy.permission;
        sensitive = policy.sensitive;
        projected = projectionGranted(policy, auth);
        const dataFloorPermission = dataFloorPermissionFor(component);
        effectiveRequiredPermissions =
            permission === undefined
                ? policy.requiredPermissions
                : invalidExplicitPermission
                    ? []
                    : sensitive
                        ? // Sensitive keys keep their confidentiality floor (managed
                            // default ∧ any override) — the explicit permission ADDS.
                            [...new Set([...policy.requiredPermissions, permission])]
                        : dataFloorPermission !== null
                            ? // Data-floor keys: the explicit permission OVERRIDES the org
                                // overlay (like any non-sensitive component) but the managed
                                // floor — what the data fetch is server-gated on — always
                                // rides along (Codex #473, both rounds).
                                [...new Set([dataFloorPermission, permission])]
                            : [permission];
        effectiveMode = mode ?? policy.gateMode;
        unknown = policy.unknown || invalidExplicitPermission;
        presentational = policy.presentational && permission === undefined;
    }
    else {
        // No component and no permission: nothing sensible to check — FAIL CLOSED
        // (an accidentally empty gate must never reveal its subtree).
        effectivePermission = permission ?? null;
        effectiveRequiredPermissions = isValidPermissionRequirement(permission)
            ? [permission]
            : [];
        effectiveMode = mode ?? "hide";
        unknown = !isValidPermissionRequirement(permission);
    }
    // Presentational (explicit flag only): render ungated.
    if (presentational)
        return _jsx(_Fragment, { children: children });
    // Host without the managed auth layer (bare provider): no claim source —
    // render KNOWN components (the edge stays the boundary), still deny
    // unknown ids or invalid policies (fail closed before claim evaluation).
    if (auth === null) {
        if (!unknown && projected && (!sensitive || allowSensitiveWithoutAuth)) {
            return _jsx(_Fragment, { children: children });
        }
    }
    else {
        if (!auth.loaded || !auth.authzLoaded)
            return _jsx(GatePending, {});
        const granted = !unknown &&
            projected &&
            effectiveRequiredPermissions.every(auth.hasPermission);
        if (granted)
            return pass(children);
    }
    // Denied. Unknown ids and invalid policies use the denied affordance, so a
    // typo or malformed requirement cannot silently expose its subtree.
    if (unknown ||
        (!projected &&
            (effectiveMode === "disable" || effectiveMode === "readOnly")))
        effectiveMode = "denied";
    // Name the requirement that ACTUALLY failed: with an AND-floor (data
    // floor / sensitive) the singular resolved permission may be one the
    // viewer already holds — showing it would hide the real missing grant
    // (Codex #473).
    const missing = auth === null
        ? undefined
        : effectiveRequiredPermissions.find((required) => !auth.hasPermission(required));
    if (effectiveMode === "disable") {
        return pass(_jsx(DisabledGate, { permissions: effectiveRequiredPermissions, missing: missing, children: children }));
    }
    if (effectiveMode === "readOnly") {
        return pass(_jsx(PermissionReadOnlyContext.Provider, { value: true, children: children }));
    }
    if (effectiveMode === "denied") {
        if (fallback !== undefined)
            return _jsx(_Fragment, { children: fallback });
        const failedPermission = missing ?? effectivePermission;
        return (_jsx(AccessDenied, { variant: "inline", ...(failedPermission ? { requiredPermission: failedPermission } : {}) }));
    }
    // hide — nothing, no placeholder: the layout reflows.
    if (fallback !== undefined)
        return _jsx(_Fragment, { children: fallback });
    return null;
}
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
// Typed like makeSafe: thread the component type itself so wrapped
// components whose props parameter carries a default keep their exact props
// (a generic `<P extends object>` re-infers and collapses P to `object`).
/* eslint-disable @typescript-eslint/no-explicit-any */
export function withGate(Component, componentIdOrPermission, opts) {
    const isPermission = componentIdOrPermission.includes(":") &&
        !componentIdOrPermission.startsWith("custom:");
    const Gated = (props) => (_jsx(PermissionGate, { ...(isPermission
            ? { permission: componentIdOrPermission }
            : { component: componentIdOrPermission }), ...(opts?.mode !== undefined ? { mode: opts.mode } : {}), ...(opts?.fallback !== undefined ? { fallback: opts.fallback } : {}), children: _jsx(Component, { ...props }) }));
    Gated.displayName = `withGate(${Component.displayName ?? Component.name ?? "Component"})`;
    return Gated;
}
