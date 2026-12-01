/** Gateway denial codes. Compare `FartherShoreApiError.code` with these
 * values to handle a denied request. */
export declare const FS_DENY_CODES: {
    readonly usage_limits_unavailable: "usage_limits_unavailable";
    readonly limit_exceeded: "limit_exceeded";
    readonly rate_limited: "rate_limited";
    readonly funding_exhausted: "funding_exhausted";
    readonly actor_spend_threshold_reached: "actor_spend_threshold_reached";
    readonly trial_allowance_exhausted: "trial_allowance_exhausted";
    readonly funding_state_unavailable: "funding_state_unavailable";
    readonly route_pricing_not_released: "route_pricing_not_released";
    readonly enforcement_denied: "enforcement_denied";
    readonly route_not_enabled: "route_not_enabled";
    readonly subscription_inactive: "subscription_inactive";
    readonly invalid_entitlement_shape: "invalid_entitlement_shape";
    readonly plan_access_unavailable: "plan_access_unavailable";
    readonly enforcement_error: "enforcement_error";
    readonly enforcement_dependency_unavailable: "enforcement_dependency_unavailable";
    readonly pricing_unavailable: "pricing_unavailable";
    readonly pricing_release_unavailable: "pricing_release_unavailable";
    readonly invalid_output_limit: "invalid_output_limit";
    readonly output_limit_unenforceable: "output_limit_unenforceable";
    readonly concurrency_limit_exceeded: "concurrency_limit_exceeded";
    readonly concurrency_context_unavailable: "concurrency_context_unavailable";
    readonly concurrency_limits_unavailable: "concurrency_limits_unavailable";
    readonly key_expired: "key_expired";
    readonly credential_missing: "credential_missing";
    readonly credential_invalid: "credential_invalid";
    readonly credential_revoked: "credential_revoked";
    readonly credential_rotated: "credential_rotated";
    readonly credential_env_reset: "credential_env_reset";
    readonly permission_denied: "permission_denied";
    readonly permission_unresolved: "permission_unresolved";
    readonly geo_context_unavailable: "geo_context_unavailable";
    readonly geo_blocked: "geo_blocked";
    readonly geo_not_allowed: "geo_not_allowed";
    readonly resource_count_limit_exceeded: "resource_count_limit_exceeded";
    readonly post_stream_overspend: "post_stream_overspend";
    readonly request_too_large: "request_too_large";
    readonly unit_balance_insufficient: "unit_balance_insufficient";
    readonly unit_balance_exhausted: "unit_balance_exhausted";
    readonly unit_balance_pending_limit: "unit_balance_pending_limit";
    readonly unit_balance_report_missing: "unit_balance_report_missing";
    readonly unit_balance_unavailable: "unit_balance_unavailable";
    readonly service_unavailable: "service_unavailable";
    readonly usage_limits_configuration_unavailable: "usage_limits_configuration_unavailable";
    readonly authentication_rate_limited: "authentication_rate_limited";
    readonly authentication_unavailable: "authentication_unavailable";
    readonly provider_throttled: "provider_throttled";
};
/** A canonical gateway deny wire code. */
export type FsDenyCode = (typeof FS_DENY_CODES)[keyof typeof FS_DENY_CODES];
/** The subset of deny codes that are safe to auto-retry (the 429 throttle plus
 *  the transient 503 dependency faults). Mirrors `RETRYABLE_DENY_CODES`. */
export declare const FS_RETRYABLE_DENY_CODES: ReadonlySet<FsDenyCode>;
/** The fixed `limitCode` VALUES (the upgrade-affordance field, NOT wire codes).
 *  The open `resource:<name>` family is excluded — match it by prefix. Mirrors
 *  `LIMIT_CODE_VALUES`. */
export declare const FS_LIMIT_CODE_VALUES: readonly ["quota", "rate_limit", "credit", "subscriber_usage_limit"];
/** The open `resource:<name>` limitCode prefix. Mirrors
 *  `LIMIT_CODE_RESOURCE_PREFIX`. */
export declare const FS_LIMIT_CODE_RESOURCE_PREFIX: "resource:";
/** True when a deny code is in the auto-retryable set. */
export declare function isRetryableDenyCode(code: string): boolean;
/** HTTP statuses that, with a limit descriptor present, mint a limit/upgrade
 *  affordance (LimitExceededError) SDK-side. Mirrors `DENY_LIMIT_STATUSES`. */
export declare const FS_DENY_LIMIT_STATUSES: readonly [402, 403, 413, 429];
export type FsDenyLimitStatus = (typeof FS_DENY_LIMIT_STATUSES)[number];
/**
 * Checks whether an HTTP status can carry a limit error: `402`, `403`, `413`,
 * or `429`. A `503` is a transient throttle, never a plan limit, so it is not
 * included.
 *
 * @param status - The HTTP status code.
 * @returns `true` when `status` is in {@link FS_DENY_LIMIT_STATUSES}.
 * @category Errors
 */
export declare function isDenyLimitStatus(status: number): status is FsDenyLimitStatus;
/** The closed set of usage-limit classes. Mirrors the contracts `LimitClass`. */
export declare const FS_LIMIT_CLASSES: readonly ["quota", "rate", "concurrency", "capacity", "spend", "adaptive"];
/** The semantic class a usage-limit deny falls into. Mirrors `LimitClass`. */
export type FsLimitClass = (typeof FS_LIMIT_CLASSES)[number];
/**
 * Checks whether a string is a known limit class: `"quota"`, `"rate"`,
 * `"concurrency"`, `"capacity"`, `"spend"`, or `"adaptive"`.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is one of {@link FS_LIMIT_CLASSES}.
 * @category Errors
 */
export declare function isFsLimitClass(value: string): value is FsLimitClass;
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
export declare function classifyFsLimit(wireCode: string, limitCode: string | null, status: number): FsLimitClass | null;
