import { type ResolvedComponentPolicy } from "../component-policy.js";
import type { FsAuth } from "./mounted-types.js";
/**
 * Context flag set by `<PermissionGate mode="readOnly">` — SDK data components
 * (and any builder component that opts in via {@link usePermissionReadOnly})
 * consult it to render a non-editable view instead of hiding entirely.
 */
export declare const PermissionReadOnlyContext: import("react").Context<boolean>;
/** Whether the nearest `<PermissionGate mode="readOnly">` denied its
 *  permission — components render read-only affordances when true. */
export declare function usePermissionReadOnly(): boolean;
/**
 * INTERNAL: the component ids whose `<PermissionGate component=…>` above has
 * let its children through (granted, or denied in `disable` / `readOnly`
 * mode). Lets a nested gate for the same component pass through, and tells a
 * flow that the feature is being shown.
 */
export declare const PassedGateContext: import("react").Context<ReadonlySet<string>>;
/** Server capabilities are immutable floors, including under host overrides. */
export declare function projectionGranted(policy: ResolvedComponentPolicy, auth: FsAuth | null): boolean;
/**
 * Whether the member may use a MUTATING control, before any read-only gate is
 * applied. `componentIdOrPermission` is a component id (`plans_table`,
 * `custom:report-builder` — its policy's write permission) or a bare
 * permission key (anything with a `:`, e.g. `apikey:rotate`). False while the
 * claim is loading, for unknown ids and for invalid requirements.
 */
export declare function permissionActionAllowed(auth: FsAuth | null, componentIdOrPermission: string): boolean;
/**
 * Whether a component's render gate grants, and whether that is settled yet.
 * The pure form of the component gate: unknown ids deny, presentational ones
 * grant, a sensitive component is denied without the managed auth layer.
 */
export declare function componentGateState(auth: FsAuth | null, componentId: string): {
    settled: boolean;
    granted: boolean;
};
