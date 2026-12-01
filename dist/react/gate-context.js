"use client";
// The gate state the permission components publish, and the pure checks they
// share with the flow layer. Held in `/react` (not `/components`) so the flow
// hooks can read it: `/react` never imports from `/components`.
import { createContext, useContext } from "react";
import { resolveComponentPolicy, } from "../component-policy.js";
import { isValidPermissionRequirement } from "../permissions.js";
/**
 * Context flag set by `<PermissionGate mode="readOnly">` — SDK data components
 * (and any builder component that opts in via {@link usePermissionReadOnly})
 * consult it to render a non-editable view instead of hiding entirely.
 */
export const PermissionReadOnlyContext = createContext(false);
/** Whether the nearest `<PermissionGate mode="readOnly">` denied its
 *  permission — components render read-only affordances when true. */
export function usePermissionReadOnly() {
    return useContext(PermissionReadOnlyContext);
}
const NO_GATES = new Set();
/**
 * INTERNAL: the component ids whose `<PermissionGate component=…>` above has
 * let its children through (granted, or denied in `disable` / `readOnly`
 * mode). Lets a nested gate for the same component pass through, and tells a
 * flow that the feature is being shown.
 */
export const PassedGateContext = createContext(NO_GATES);
/** Server capabilities are immutable floors, including under host overrides. */
export function projectionGranted(policy, auth) {
    return (!policy.subscriberCapability ||
        (auth?.signedIn === true && auth[policy.subscriberCapability] === true));
}
/**
 * Whether the member may use a MUTATING control, before any read-only gate is
 * applied. `componentIdOrPermission` is a component id (`plans_table`,
 * `custom:report-builder` — its policy's write permission) or a bare
 * permission key (anything with a `:`, e.g. `apikey:rotate`). False while the
 * claim is loading, for unknown ids and for invalid requirements.
 */
export function permissionActionAllowed(auth, componentIdOrPermission) {
    // `custom:` is the reserved component-id namespace (Core rejects `custom`
    // as a custom subject), so any `custom:*` token is always a component id.
    const isBarePermission = componentIdOrPermission.includes(":") &&
        !componentIdOrPermission.startsWith("custom:");
    const policy = isBarePermission
        ? null
        : resolveComponentPolicy(componentIdOrPermission, auth?.componentPolicies);
    const effectivePermission = policy
        ? policy.writePermission
        : componentIdOrPermission;
    const invalid = (policy?.unknown ?? false) ||
        (policy?.subscriberCapability
            ? effectivePermission !== null &&
                !isValidPermissionRequirement(effectivePermission)
            : !isValidPermissionRequirement(effectivePermission));
    if (auth === null) {
        const sensitive = policy?.sensitive ?? false;
        return (!sensitive && !invalid && (!policy || projectionGranted(policy, auth)));
    }
    const settled = auth.loaded && auth.authzLoaded;
    return (settled &&
        !invalid &&
        (policy?.subscriberCapability
            ? projectionGranted(policy, auth) &&
                policy.requiredPermissions.every(auth.hasPermission) &&
                (effectivePermission === null ||
                    auth.hasPermission(effectivePermission))
            : effectivePermission !== null && auth.hasPermission(effectivePermission)));
}
/**
 * Whether a component's render gate grants, and whether that is settled yet.
 * The pure form of the component gate: unknown ids deny, presentational ones
 * grant, a sensitive component is denied without the managed auth layer.
 */
export function componentGateState(auth, componentId) {
    const policy = resolveComponentPolicy(componentId, auth?.componentPolicies);
    if (policy.unknown)
        return { settled: true, granted: false };
    if (policy.presentational)
        return { settled: true, granted: true };
    if (auth === null) {
        return {
            settled: true,
            granted: !policy.sensitive && projectionGranted(policy, auth),
        };
    }
    if (!auth.loaded || !auth.authzLoaded)
        return { settled: false, granted: false };
    return {
        settled: true,
        granted: projectionGranted(policy, auth) &&
            policy.requiredPermissions.every(auth.hasPermission),
    };
}
