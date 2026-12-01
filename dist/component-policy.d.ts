import type { ComponentAccessPolicyRow } from "./types.js";
/** The single gate-mode vocabulary — a faithful copy of the contracts
 *  `COMPONENT_GATE_MODES` (vocabulary-equality-tested in test/). */
export declare const COMPONENT_GATE_MODES: readonly ["hide", "disable", "readOnly", "denied"];
export type ComponentGateMode = (typeof COMPONENT_GATE_MODES)[number];
/**
 * Checks whether a string is a valid gate mode: `"hide"`, `"disable"`,
 * `"readOnly"`, or `"denied"`.
 *
 * @param mode - The string to check.
 * @returns `true` when `mode` is one of {@link COMPONENT_GATE_MODES}.
 * @category Access
 */
export declare function isComponentGateMode(mode: string): mode is ComponentGateMode;
/** A managed default entry — faithful copy of the contracts
 *  `ComponentPermissionDefault` shape. */
export interface ComponentPermissionDefault {
    permission: string | null;
    writePermission?: string;
    presentational?: true;
    /** Server-projected plan selection authority; permission overrides add constraints. */
    subscriberCapability?: "planChoiceAllowed";
}
/** Default permission and subscriber capability for each managed component. */
export declare const MANAGED_COMPONENT_DEFAULTS: Readonly<Record<string, ComponentPermissionDefault>>;
/** FAITHFUL COPY of contracts `DATA_FLOOR_COMPONENT_KEYS` (parity-tested):
 *  the managed default permission is a DATA floor — the panel's fetch is
 *  server-gated on it regardless of a subscriber-org re-gate, so it stays an
 *  AND requirement alongside any override (Codex #473). */
export declare const DATA_FLOOR_COMPONENT_KEYS: readonly string[];
/** The managed data-floor permission for `componentId`, or null when the id
 *  carries none — the AND requirement its server-gated fetch imposes
 *  regardless of overrides. */
export declare function dataFloorPermissionFor(componentId: string): string | null;
/** FAITHFUL COPY of contracts/evolution `SENSITIVE_COMPONENT_KEYS`.
 *  The SDK cannot import contracts at runtime, so parity is pinned in test/. */
export declare const SENSITIVE_COMPONENT_KEYS: readonly ["audit_log", "api_keys_panel", "team_panel"];
/**
 * Returns the gate mode a component uses when nothing configured one.
 * Sensitive components (`audit_log`, `api_keys_panel`, `team_panel`) are
 * hidden; every other component shows an explicit access-denied state instead
 * of silently vanishing.
 *
 * @param componentId - The component id, e.g. `"usage_card"`.
 * @returns `"hide"` for a sensitive component, otherwise `"denied"`.
 * @category Access
 */
export declare function defaultGateModeFor(componentId: string): "hide" | "denied";
/**
 * Checks whether a component id names a sensitive managed component, one whose
 * existence is itself confidential (`audit_log`, `api_keys_panel`,
 * `team_panel`).
 *
 * @param id - The component id to check.
 * @returns `true` when `id` is in {@link SENSITIVE_COMPONENT_KEYS}.
 * @category Access
 */
export declare function isSensitiveComponentKey(id: string): boolean;
/** Faithful copy of the contracts `CUSTOM_COMPONENT_KEY_PATTERN` — the slug
 *  budget matches the custom-subject grammar (≤32) so the derived permission
 *  subject is always declarable. */
export declare const CUSTOM_COMPONENT_KEY_PATTERN: RegExp;
/**
 * Checks whether a string is a well-formed custom component key:
 * `custom:` followed by a lowercase slug of 2–32 characters (letters, digits,
 * `_`, `-`, starting with a letter).
 *
 * @param id - The key to check, e.g. `"custom:export-button"`.
 * @returns `true` when `id` matches {@link CUSTOM_COMPONENT_KEY_PATTERN}.
 * @category Access
 */
export declare function isCustomComponentKey(id: string): boolean;
export interface ComponentRegistration {
    /** A `custom:<slug>` key for your own component, or a managed component id
     *  to override its default policy. */
    id: string;
    /** The permission needed to render the component. Omit it to use the
     *  subscriber's policy, the platform default, or `<subject>:read`. */
    permission?: string;
    /** The permission needed for the component's actions. Defaults to the
     *  platform default for a managed id, else `<subject>:write`. */
    writePermission?: string;
    /** How the component renders when the viewer is denied. Omit it to use the
     *  subscriber's configured mode, else `"hide"` for sensitive components and
     *  `"denied"` otherwise. Sensitive
     *  components never use `"disable"` or `"readOnly"`; those become
     *  `"hide"`. */
    gateMode?: ComponentGateMode;
    /** Renders without any permission check. Only takes effect when set
     *  explicitly; ignored for sensitive components and when the subscriber's
     *  policy requires a permission. */
    presentational?: boolean;
}
/**
 * Registers the permission policy for one of your own components, so the SDK's
 * gates know what permission it needs and how to render when it is denied.
 *
 * Ids are namespaced `custom:<slug>`. A managed component id is also accepted,
 * which lets you re-declare that component's default policy. Registering the
 * same id again replaces the earlier registration. Gates only hide or disable
 * UI; the gateway still enforces permissions on every request.
 *
 * @param registration - The component id and its policy.
 * @throws {FartherShoreConfigError} If `id` is neither a managed component id
 *   nor a well-formed `custom:<slug>` key, or if `gateMode` is not a valid gate
 *   mode. A typo would otherwise leave the component silently denied.
 * @category Access
 * @example
 * ```ts
 * import { registerComponent } from "@farthershore/farthershore-js";
 *
 * registerComponent({
 *   id: "custom:export-button",
 *   permission: "report:read",
 *   writePermission: "report:export",
 *   gateMode: "disable",
 * });
 * ```
 */
export declare function registerComponent(registration: ComponentRegistration): void;
/**
 * Removes a component registration made with {@link registerComponent}, for
 * example on teardown or between tests. Unknown ids are ignored.
 *
 * @param id - The component id that was registered.
 * @category Access
 */
export declare function unregisterComponent(id: string): void;
/** TEST ONLY — clear every registration. */
export declare function __resetComponentRegistry(): void;
/** The resolved gate policy for one component id. */
export interface ResolvedComponentPolicy {
    componentId: string;
    /** Render permission; null for presentational or server-projected gates. */
    permission: string | null;
    /** Every render permission that must pass. Sensitive components include
     *  their managed default as an AND-floor plus any stricter override. */
    requiredPermissions: readonly string[];
    /** Permission for the component's mutating affordances. */
    writePermission: string | null;
    /** How the component renders when the viewer lacks `permission`. */
    gateMode: ComponentGateMode;
    /** Where `gateMode` came from: an explicit host registration, a
     *  subscriber-org overlay, or the platform default. Hosts that wrap a
     *  component-gated surface (e.g. a route) must not force their own mode
     *  when the source is not `"default"` — the configured choice wins. */
    gateModeSource: "registration" | "overlay" | "default";
    /** A server projection that remains required under every permission override. */
    subscriberCapability?: "planChoiceAllowed";
    /** Renders ungated (explicit flag only). */
    presentational: boolean;
    /** Whether the id is one of the contracts-owned sensitive components. */
    sensitive: boolean;
    /** True when the id or its resolved permission policy is invalid: render
     *  DENIED before evaluating any permission claim. */
    unknown: boolean;
}
/**
 * Resolves the effective permission policy for a component: which permission
 * it needs to render, which permission its actions need, and how it renders
 * when denied.
 *
 * Each field is taken from the first source that sets it: your
 * {@link registerComponent} registration, then the subscriber's configured
 * access policies, then the platform default, then a default derived from the
 * id (`<subject>:read` to render, `<subject>:write` for actions). An id nobody
 * declared, or a policy with an invalid permission, resolves to
 * `{ unknown: true, gateMode: "denied" }`, so the gate shows access denied
 * rather than the component.
 *
 * @param componentId - The component id, e.g. `"usage_card"` or
 *   `"custom:export-button"`.
 * @param overlays - The subscriber's component access policies, if loaded.
 * @returns The resolved policy for `componentId`.
 * @category Access
 */
export declare function resolveComponentPolicy(componentId: string, overlays?: readonly ComponentAccessPolicyRow[] | null): ResolvedComponentPolicy;
