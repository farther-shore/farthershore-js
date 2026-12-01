// Frontend PROJECTION of the canonical gateway deny vocabulary (CC2).
//
// The published SDK boundary stays contracts-FREE: this module HAND-MIRRORS the
// deny-code constants from `@farthershore/contracts` (`gateway-deny.ts`) so the
// browser bundle never pulls the server contract graph in. The mirror is kept
// honest by a TEST-ONLY drift guard (`test/deny-codes-drift.test.ts`) that
// imports the contracts source and asserts set-equality — so this hand-mirror
// cannot silently drift until the codegen emitter (C-4/FE-2) replaces it.
//
// THREE vocabularies are mirrored, kept separate exactly as the source does:
//   1. wire `code`  — the `error.code` a deny body carries (FS_DENY_CODES).
//   2. retryable    — the subset of wire codes safe to auto-retry.
//   3. limitCode    — the upgrade-affordance values (a SEPARATE `limitCode`
//                     field, never a wire code).
/** Gateway denial codes. Compare `FartherShoreApiError.code` with these
 * values to handle a denied request. */
export const FS_DENY_CODES = {
    // Source 1: closed batcher enum (consume-phase batch denies).
    usage_limits_unavailable: "usage_limits_unavailable",
    limit_exceeded: "limit_exceeded",
    rate_limited: "rate_limited",
    funding_exhausted: "funding_exhausted",
    actor_spend_threshold_reached: "actor_spend_threshold_reached",
    trial_allowance_exhausted: "trial_allowance_exhausted",
    funding_state_unavailable: "funding_state_unavailable",
    route_pricing_not_released: "route_pricing_not_released",
    enforcement_denied: "enforcement_denied",
    // Source 2: runtime inline literals.
    route_not_enabled: "route_not_enabled",
    // 403: the subscription is suspended, cancelled or inactive.
    subscription_inactive: "subscription_inactive",
    invalid_entitlement_shape: "invalid_entitlement_shape",
    plan_access_unavailable: "plan_access_unavailable",
    enforcement_error: "enforcement_error",
    enforcement_dependency_unavailable: "enforcement_dependency_unavailable",
    // Source 3: constraint wire codes.
    // FAR-905 pricing / output-limit fail-closed codes.
    pricing_unavailable: "pricing_unavailable",
    // The release's pricing could not be verified (does not settle on its own).
    pricing_release_unavailable: "pricing_release_unavailable",
    invalid_output_limit: "invalid_output_limit",
    output_limit_unenforceable: "output_limit_unenforceable",
    concurrency_limit_exceeded: "concurrency_limit_exceeded",
    concurrency_context_unavailable: "concurrency_context_unavailable",
    concurrency_limits_unavailable: "concurrency_limits_unavailable",
    key_expired: "key_expired",
    // 401: the request carried no API key (`credential_missing`), or one the
    // business does not recognise as active (`credential_invalid`). The message
    // names the header the business reads its key from.
    credential_missing: "credential_missing",
    credential_invalid: "credential_invalid",
    // Credential-tombstone denials (finding 66). 401, not retryable with the
    // same credential. `credential_env_reset` is the one a client can act on:
    // the preview environment was rebuilt from a new contract, so re-subscribe
    // (or bootstrap a new test persona) rather than re-reading the same secret.
    credential_revoked: "credential_revoked",
    credential_rotated: "credential_rotated",
    credential_env_reset: "credential_env_reset",
    // Managed-RBAC permission deny (403, auth-like, not retryable) — the
    // credential's permission claim didn't satisfy the route's required
    // `<subject>:<verb>`. Mirrors contracts GATEWAY_DENY_CODES.permission_denied.
    permission_denied: "permission_denied",
    // UA-5 — RBAC-enforced product + credential with no permission claim
    // (stale publish). 403, not retryable client-side.
    permission_unresolved: "permission_unresolved",
    geo_context_unavailable: "geo_context_unavailable",
    geo_blocked: "geo_blocked",
    geo_not_allowed: "geo_not_allowed",
    resource_count_limit_exceeded: "resource_count_limit_exceeded",
    // Post-stream overspend lockout (402, quota-family): billed usage reported
    // after the stream crossed the plan's quota constraint; subsequent requests
    // deny until the window rolls / limit rises. Mirrors contracts
    // GATEWAY_DENY_CODES.post_stream_overspend.
    post_stream_overspend: "post_stream_overspend",
    // F1: per-request capacity ceiling (413, NOT retryable).
    request_too_large: "request_too_large",
    // Usage-unit balances: the account's balance cannot pay this call (402),
    // every pending-report slot is held (429), the business is not reporting
    // usage (503), or the balance could not be read (503).
    unit_balance_insufficient: "unit_balance_insufficient",
    unit_balance_exhausted: "unit_balance_exhausted",
    unit_balance_pending_limit: "unit_balance_pending_limit",
    unit_balance_report_missing: "unit_balance_report_missing",
    unit_balance_unavailable: "unit_balance_unavailable",
    // Source 4: GatewayError transport codes.
    service_unavailable: "service_unavailable",
    // The business's usage-limit configuration could not be loaded (503).
    usage_limits_configuration_unavailable: "usage_limits_configuration_unavailable",
    authentication_rate_limited: "authentication_rate_limited",
    // FAR-1128: the credential is being updated (503, retryable).
    authentication_unavailable: "authentication_unavailable",
    // F1: relayed upstream/provider throttle (503, retryable).
    provider_throttled: "provider_throttled",
};
/** The subset of deny codes that are safe to auto-retry (the 429 throttle plus
 *  the transient 503 dependency faults). Mirrors `RETRYABLE_DENY_CODES`. */
export const FS_RETRYABLE_DENY_CODES = new Set([
    "usage_limits_unavailable",
    "funding_state_unavailable",
    "route_pricing_not_released",
    "pricing_unavailable",
    "pricing_release_unavailable",
    "rate_limited",
    "invalid_entitlement_shape",
    "plan_access_unavailable",
    "enforcement_dependency_unavailable",
    "concurrency_limit_exceeded",
    "concurrency_context_unavailable",
    "concurrency_limits_unavailable",
    "geo_context_unavailable",
    "service_unavailable",
    "usage_limits_configuration_unavailable",
    "authentication_rate_limited",
    "authentication_unavailable",
    // F1: relayed provider throttle (503) — transient, back off and retry.
    "provider_throttled",
    "unit_balance_pending_limit",
    "unit_balance_report_missing",
    "unit_balance_unavailable",
]);
/** The fixed `limitCode` VALUES (the upgrade-affordance field, NOT wire codes).
 *  The open `resource:<name>` family is excluded — match it by prefix. Mirrors
 *  `LIMIT_CODE_VALUES`. */
export const FS_LIMIT_CODE_VALUES = [
    "quota",
    "rate_limit",
    "credit",
    "subscriber_usage_limit",
];
/** The open `resource:<name>` limitCode prefix. Mirrors
 *  `LIMIT_CODE_RESOURCE_PREFIX`. */
export const FS_LIMIT_CODE_RESOURCE_PREFIX = "resource:";
/** True when a deny code is in the auto-retryable set. */
export function isRetryableDenyCode(code) {
    return FS_RETRYABLE_DENY_CODES.has(code);
}
// ---------------------------------------------------------------------------
// DENY-STATUS TAXONOMY — which statuses mint a limit/upgrade affordance.
//
// HAND-MIRROR of the contracts `DENY_LIMIT_STATUSES` / `isDenyLimitStatus`
// (`limit-descriptor.ts`). `makeApiError` (errors/index.ts) calls `isDenyLimitStatus`
// rather than re-spelling `402 || 403 || 413 || 429` inline. The mirror is kept
// honest by `test/deny-codes-drift.test.ts`, which imports the contracts SOURCE
// (a devDependency) and asserts set-equality — so the gate can NEVER diverge
// from the canonical taxonomy.
//
//   402 — quota / credit spend cap, and the core resource-create cap.
//   403 — permission/policy limits that carry a descriptor.
//   413 — the per-request CAPACITY ceiling (`request_too_large`, mustModify).
//   429 — rate limit.
//
// The 503-FAMILY is deliberately EXCLUDED — a 503 is a transient throttle,
// never a plan-limit block. (The adaptive `provider_throttled` 503 is a
// back-off affordance, NOT a LimitExceededError.)
// ---------------------------------------------------------------------------
/** HTTP statuses that, with a limit descriptor present, mint a limit/upgrade
 *  affordance (LimitExceededError) SDK-side. Mirrors `DENY_LIMIT_STATUSES`. */
export const FS_DENY_LIMIT_STATUSES = [402, 403, 413, 429];
const FS_DENY_LIMIT_STATUS_SET = new Set(FS_DENY_LIMIT_STATUSES);
/**
 * Checks whether an HTTP status can carry a limit error: `402`, `403`, `413`,
 * or `429`. A `503` is a transient throttle, never a plan limit, so it is not
 * included.
 *
 * @param status - The HTTP status code.
 * @returns `true` when `status` is in {@link FS_DENY_LIMIT_STATUSES}.
 * @category Errors
 */
export function isDenyLimitStatus(status) {
    return FS_DENY_LIMIT_STATUS_SET.has(status);
}
// ---------------------------------------------------------------------------
// LimitClass taxonomy + classifyLimit() — HAND-MIRROR of the contracts
// `limit-class.ts`. The published bundle stays contracts-free, so the SIX
// classes + the pure `classifyFsLimit` total function are mirrored here. The
// mirror is bound to the contracts source by `test/deny-codes-drift.test.ts`
// (set-equality on the class list + a per-class classify sweep), so a class or
// a mapping cannot silently drift.
//
// `deriveLimitFacet` (errors/index.ts) is a THIN COMPOSITION over this — it does NOT
// re-derive the six classes; it composes the class with request lifecycle +
// headroom.
// ---------------------------------------------------------------------------
/** The closed set of usage-limit classes. Mirrors the contracts `LimitClass`. */
export const FS_LIMIT_CLASSES = [
    "quota",
    "rate",
    "concurrency",
    "capacity",
    "spend",
    "adaptive",
];
const FS_LIMIT_CLASS_SET = new Set(FS_LIMIT_CLASSES);
/**
 * Checks whether a string is a known limit class: `"quota"`, `"rate"`,
 * `"concurrency"`, `"capacity"`, `"spend"`, or `"adaptive"`.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is one of {@link FS_LIMIT_CLASSES}.
 * @category Errors
 */
export function isFsLimitClass(value) {
    return FS_LIMIT_CLASS_SET.has(value);
}
/**
 * Classifies a denied request into the kind of usage limit it hit: quota,
 * rate, concurrency, capacity, spend, or adaptive (an upstream throttle).
 *
 * Only statuses `402`, `403`, `413`, `429`, and `503` can classify. For the
 * generic `limit_exceeded` code, `limitCode` decides: `"credit"` is spend,
 * `"rate_limit"` is rate, anything else is quota.
 *
 * @param wireCode - The error `code` from the response, e.g. `"rate_limited"`.
 * @param limitCode - The `limitCode` from the response, or `null`.
 * @param status - The HTTP status code.
 * @returns The limit class, or `null` when the response is not a usage-limit
 *   denial.
 * @category Errors
 */
export function classifyFsLimit(wireCode, limitCode, status) {
    // Status guard: a usage-limit affordance only rides a limit-bearing status
    // (402/403/413/429) or the adaptive-throttle 503. Anything else → null.
    if (status !== 402 &&
        status !== 403 &&
        status !== 413 &&
        status !== 429 &&
        status !== 503) {
        return null;
    }
    switch (wireCode) {
        case "rate_limited":
        case "authentication_rate_limited":
            return "rate";
        case "concurrency_limit_exceeded":
        case "unit_balance_pending_limit":
            return "concurrency";
        case "request_too_large":
            return "capacity";
        case "provider_throttled":
            return "adaptive";
        case "resource_count_limit_exceeded":
        case "post_stream_overspend":
            return "quota";
        case "funding_exhausted":
        case "actor_spend_threshold_reached":
        case "trial_allowance_exhausted":
        case "unit_balance_insufficient":
        case "unit_balance_exhausted":
            return "spend";
        case "limit_exceeded":
        case "enforcement_denied":
            if (limitCode === "credit")
                return "spend";
            if (limitCode === "rate_limit")
                return "rate";
            return "quota";
        default:
            return null;
    }
}
