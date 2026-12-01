// ---------------------------------------------------------------------------
// component-policy.ts — the component permission-policy resolver (Permissions
// Kernel, Wave 5). Replaces the dead COMPONENT_PERMISSIONS map with a single
// FAIL-CLOSED resolution pipeline every gated render goes through:
//
//   (a) host/builder registration  — `registerComponent({...})`
//   (b) subscriber ComponentAccessPolicy overlay — `GET /me`'s
//       `componentAccessPolicies` rows (per-subscriber governed overrides)
//   (c) managed defaults — a faithful, parity-tested copy of
//       `@farthershore/contracts` `componentPermissionDefaults` (the shipped
//       bundle stays contracts-free)
//   (d) DERIVED fail-closed default — `<subject>:read` render /
//       `<subject>:write` actions from the component id
//
// An id that is not registered, not managed, and not a well-formed
// `custom:<slug>` key resolves DENIED — never fail-open. Presentational
// components (public content) render ungated ONLY via the explicit
// `presentational` flag; nothing is inferred.
//
// Skipping the managed auth provider is a development/integration escape
// hatch, not an authorization mode. Sensitive managed components remain
// denied without an auth claim unless a gate explicitly opts in.
//
// ⚠️ UX ONLY: gates hide affordances; the gateway's `permission` constraint
// is the security boundary.
// ---------------------------------------------------------------------------
import { FartherShoreConfigError } from "./errors/index.js";
import { isValidPermissionRequirement } from "./permissions.js";
/** The single gate-mode vocabulary — a faithful copy of the contracts
 *  `COMPONENT_GATE_MODES` (vocabulary-equality-tested in test/). */
export const COMPONENT_GATE_MODES = [
    "hide",
    "disable",
    "readOnly",
    "denied",
];
/**
 * Checks whether a string is a valid gate mode: `"hide"`, `"disable"`,
 * `"readOnly"`, or `"denied"`.
 *
 * @param mode - The string to check.
 * @returns `true` when `mode` is one of {@link COMPONENT_GATE_MODES}.
 * @category Access
 */
export function isComponentGateMode(mode) {
    return COMPONENT_GATE_MODES.includes(mode);
}
/** Default permission and subscriber capability for each managed component. */
export const MANAGED_COMPONENT_DEFAULTS = {
    plan_picker: { permission: null, subscriberCapability: "planChoiceAllowed" },
    plans_table: {
        permission: "subscription:read",
        // Concrete managed verb — roles store concrete verbs and the evaluator
        // does NO class widening, so a synthetic `subscription:write` would
        // disable the control for every legit non-owner role.
        writePermission: "subscription:change_plan",
    },
    usage_card: { permission: "usage:read" },
    api_keys_panel: {
        permission: "apikey:read",
        // Primary mutating verb (create); rotate/revoke controls gate on their
        // own concrete verbs at the call site (per-control > panel default).
        writePermission: "apikey:create",
    },
    billing_summary: { permission: "invoice:read" },
    route_panel: { permission: null },
    business_docs: { permission: null, presentational: true },
    audit_log: { permission: "audit_log:read" },
    team_panel: { permission: "team:read", writePermission: "team:manage_rbac" },
    markdown: { permission: null, presentational: true },
    usage_limits: {
        permission: "usage_limit:read",
        // Primary mutating verb (create); update/delete controls gate on their
        // own concrete verbs at the call site (per-control > panel default —
        // the api_keys_panel pattern). NOT sensitive: a member reading the
        // limits set on them is a product feature, and the destructive verb
        // (usage_limit:delete) is already escalatory / grant-by-exact-name.
        writePermission: "usage_limit:create",
    },
    notification_preferences: {
        // notification:read is the concrete self-scoped inbox verb, and it
        // includes updating the current member's OWN channel opt-outs — reading
        // and muting your own notifications are one capability, so read and
        // write share the verb.
        permission: "notification:read",
        writePermission: "notification:read",
    },
    subscriber_status: { permission: "subscription:read" },
};
/** FAITHFUL COPY of contracts `DATA_FLOOR_COMPONENT_KEYS` (parity-tested):
 *  the managed default permission is a DATA floor — the panel's fetch is
 *  server-gated on it regardless of a subscriber-org re-gate, so it stays an
 *  AND requirement alongside any override (Codex #473). */
export const DATA_FLOOR_COMPONENT_KEYS = ["usage_limits"];
/** The managed data-floor permission for `componentId`, or null when the id
 *  carries none — the AND requirement its server-gated fetch imposes
 *  regardless of overrides. */
export function dataFloorPermissionFor(componentId) {
    if (!DATA_FLOOR_COMPONENT_KEYS.includes(componentId))
        return null;
    return MANAGED_COMPONENT_DEFAULTS[componentId]?.permission ?? null;
}
/** FAITHFUL COPY of contracts/evolution `SENSITIVE_COMPONENT_KEYS`.
 *  The SDK cannot import contracts at runtime, so parity is pinned in test/. */
export const SENSITIVE_COMPONENT_KEYS = [
    "audit_log",
    "api_keys_panel",
    "team_panel",
];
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
export function defaultGateModeFor(componentId) {
    return isSensitiveComponentKey(componentId) ? "hide" : "denied";
}
/**
 * Checks whether a component id names a sensitive managed component, one whose
 * existence is itself confidential (`audit_log`, `api_keys_panel`,
 * `team_panel`).
 *
 * @param id - The component id to check.
 * @returns `true` when `id` is in {@link SENSITIVE_COMPONENT_KEYS}.
 * @category Access
 */
export function isSensitiveComponentKey(id) {
    return SENSITIVE_COMPONENT_KEYS.includes(id);
}
function managedDefault(componentId) {
    return Object.prototype.hasOwnProperty.call(MANAGED_COMPONENT_DEFAULTS, componentId)
        ? MANAGED_COMPONENT_DEFAULTS[componentId]
        : undefined;
}
/** Faithful copy of the contracts `CUSTOM_COMPONENT_KEY_PATTERN` — the slug
 *  budget matches the custom-subject grammar (≤32) so the derived permission
 *  subject is always declarable. */
export const CUSTOM_COMPONENT_KEY_PATTERN = /^custom:[a-z][a-z0-9_-]{1,31}$/;
/**
 * Checks whether a string is a well-formed custom component key:
 * `custom:` followed by a lowercase slug of 2–32 characters (letters, digits,
 * `_`, `-`, starting with a letter).
 *
 * @param id - The key to check, e.g. `"custom:export-button"`.
 * @returns `true` when `id` matches {@link CUSTOM_COMPONENT_KEY_PATTERN}.
 * @category Access
 */
export function isCustomComponentKey(id) {
    return CUSTOM_COMPONENT_KEY_PATTERN.test(id);
}
const registry = new Map();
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
export function registerComponent(registration) {
    const { id } = registration;
    if (!isCustomComponentKey(id) && managedDefault(id) === undefined) {
        throw new FartherShoreConfigError(`registerComponent: "${id}" is not a managed component id or a well-formed "custom:<slug>" key.`);
    }
    if (registration.gateMode !== undefined &&
        !isComponentGateMode(registration.gateMode)) {
        throw new FartherShoreConfigError(`registerComponent("${id}"): invalid gateMode "${String(registration.gateMode)}".`);
    }
    registry.set(id, registration);
}
/**
 * Removes a component registration made with {@link registerComponent}, for
 * example on teardown or between tests. Unknown ids are ignored.
 *
 * @param id - The component id that was registered.
 * @category Access
 */
export function unregisterComponent(id) {
    registry.delete(id);
}
/** TEST ONLY — clear every registration. */
export function __resetComponentRegistry() {
    registry.clear();
}
/** `custom:foo-bar` → `foo_bar`; managed id → its default permission's
 *  subject, else the id itself. */
function derivedSubject(componentId) {
    if (isCustomComponentKey(componentId)) {
        return componentId.slice("custom:".length).replace(/-/g, "_");
    }
    const managed = managedDefault(componentId);
    const declared = managed?.permission;
    if (declared) {
        const colon = declared.indexOf(":");
        if (colon > 0)
            return declared.slice(0, colon);
    }
    return componentId;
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
export function resolveComponentPolicy(componentId, overlays) {
    const registration = registry.has(componentId)
        ? registry.get(componentId)
        : undefined;
    const managed = managedDefault(componentId);
    const sensitive = isSensitiveComponentKey(componentId);
    const subscriberCapability = managed?.subscriberCapability;
    if (!registration && !managed && !isCustomComponentKey(componentId)) {
        // FAIL CLOSED: an id nobody declared is denied, not silently rendered.
        return {
            componentId,
            permission: null,
            requiredPermissions: [],
            writePermission: `${derivedSubject(componentId)}:write`,
            gateMode: "denied",
            gateModeSource: "default",
            presentational: false,
            sensitive: false,
            unknown: true,
        };
    }
    const overlay = overlays?.find((p) => p.componentKey === componentId);
    const subject = derivedSubject(componentId);
    // Presentational is an explicit declaration (registration or managed
    // default) — an overlay that names a requiredPermission re-gates it.
    const presentational = !sensitive &&
        !subscriberCapability &&
        overlay?.requiredPermission == null &&
        Boolean(registration?.presentational ?? managed?.presentational);
    const permission = presentational
        ? null
        : (registration?.permission ??
            overlay?.requiredPermission ??
            managed?.permission ??
            (subscriberCapability ? null : `${subject}:read`));
    const overlayGateMode = overlay?.gateMode != null && isComponentGateMode(overlay.gateMode)
        ? overlay.gateMode
        : undefined;
    const requestedGateMode = registration?.gateMode ??
        overlayGateMode ??
        defaultGateModeFor(componentId);
    const gateModeSource = registration?.gateMode !== undefined
        ? "registration"
        : overlayGateMode !== undefined
            ? "overlay"
            : "default";
    // `disable` and `readOnly` mount denied children. A sensitive component's
    // managed hide default is a confidentiality floor, so only non-mounting
    // deny modes may survive an overlay/registration.
    const gateMode = sensitive &&
        (requestedGateMode === "disable" || requestedGateMode === "readOnly")
        ? "hide"
        : requestedGateMode;
    const permissionCandidates = presentational
        ? []
        : [
            ...((sensitive || DATA_FLOOR_COMPONENT_KEYS.includes(componentId)) &&
                managed?.permission != null
                ? [managed.permission]
                : []),
            ...(permission != null ? [permission] : []),
        ];
    const hasInvalidPermission = permissionCandidates.some((value) => !isValidPermissionRequirement(value));
    const requiredPermissions = permissionCandidates
        .filter(isValidPermissionRequirement)
        .filter((value, index, values) => values.indexOf(value) === index);
    // Permission-gated components must have a canonical exact requirement;
    // server-projected gates use their independent capability instead. The existing `unknown` path denies before `.every(...)`, so
    // even a global wildcard claim cannot turn malformed policy into access.
    const denyByDefault = !presentational &&
        (hasInvalidPermission ||
            (!subscriberCapability && requiredPermissions.length === 0));
    return {
        componentId,
        ...(subscriberCapability ? { subscriberCapability } : {}),
        permission,
        requiredPermissions,
        writePermission: registration?.writePermission ??
            managed?.writePermission ??
            (subscriberCapability ? null : `${subject}:write`),
        gateMode: denyByDefault ? "denied" : gateMode,
        // A denyByDefault (malformed policy) forces "denied" regardless of the
        // configured mode, so the source degrades to "default" — a wrapper must
        // not treat a broken configuration as an explicit choice.
        gateModeSource: denyByDefault ? "default" : gateModeSource,
        presentational,
        sensitive,
        unknown: denyByDefault,
    };
}
