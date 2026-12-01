// Test-only constructors for the SDK's typed errors — so a consumer's test
// suite can assert `catch` branches (upgrade prompts, retry/backoff, generic
// API-error handling) without hand-rolling the real constructor arguments.
// Thin wrappers over the real classes from `../errors/index.js` (Task 7) —
// never a parallel error hierarchy.
import { FartherShoreApiError, FartherShoreRateLimitedError, LimitExceededError, } from "../errors/index.js";
/**
 * Builds a rate-limited error (a `429` throttle) so you can test your
 * component's backoff and retry branch.
 *
 * @param overrides - Fields to set on the error. Anything you omit uses a
 *   default.
 * @returns A `FartherShoreRateLimitedError` with status `429`.
 * @category Testing
 * @example
 * ```ts
 * import { mockRateLimited } from "@farthershore/farthershore-js/test-utils";
 * import { FartherShoreRateLimitedError } from "@farthershore/farthershore-js/errors";
 *
 * const err = mockRateLimited({ retryAfterSeconds: 5 });
 * console.log(err instanceof FartherShoreRateLimitedError, err.retryAfterSeconds); // true 5
 * ```
 */
export function mockRateLimited(overrides = {}) {
    return new FartherShoreRateLimitedError(429, overrides.code ?? "rate_limited", overrides.message ?? "Rate limit exceeded", null, overrides.retryAfterSeconds ?? null, null);
}
/**
 * Builds a limit-exceeded error (a plan, quota, or spend limit was hit) so you
 * can test your component's upgrade-prompt branch.
 *
 * @param overrides - Fields to set on the error. Anything you omit uses a
 *   default.
 * @returns A `LimitExceededError`, status `402` unless you override it.
 * @category Testing
 * @example
 * ```ts
 * import { mockLimitExceeded } from "@farthershore/farthershore-js/test-utils";
 *
 * const err = mockLimitExceeded({
 *   descriptor: { limitCode: "resource:projects", dimension: "projects", currentCapacity: 3 },
 * });
 * console.log(err.status, err.limitCode); // 402 "resource:projects"
 * ```
 */
export function mockLimitExceeded(overrides = {}) {
    const descriptor = {
        limitCode: overrides.descriptor?.limitCode ?? "resource:widgets",
        dimension: overrides.descriptor?.dimension ?? "widgets",
        currentCapacity: overrides.descriptor?.currentCapacity ?? 0,
    };
    return new LimitExceededError(overrides.status ?? 402, overrides.code ?? "limit_exceeded", overrides.message ?? "Limit exceeded", null, descriptor, null, null);
}
/**
 * Builds a generic API error so you can test error handling that branches on
 * `status` or `code`.
 *
 * @param status - The HTTP status, e.g. `404`.
 * @param code - The error code, e.g. `"not_found"`.
 * @param message - The error message. Defaults to `API error (<status> <code>)`.
 * @returns A `FartherShoreApiError` with the given status and code.
 * @category Testing
 * @example
 * ```ts
 * import { mockApiError } from "@farthershore/farthershore-js/test-utils";
 * import { FartherShoreApiError } from "@farthershore/farthershore-js/errors";
 *
 * const err = mockApiError(404, "not_found");
 * console.log(err instanceof FartherShoreApiError, err.status, err.code); // true 404 "not_found"
 * ```
 */
export function mockApiError(status, code, message) {
    return new FartherShoreApiError(status, code, message ?? `API error (${status} ${code})`, null);
}
