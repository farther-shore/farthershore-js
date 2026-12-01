// A5-amend (T7) — a consumer-facing bounded wait-then-retry affordance for a
// caught throttle.
//
// The transport already auto-retries GETs on a throttle (http.ts /
// withRetry). This helper is the IMPERATIVE complement a developer reaches for
// when THEY own the retry — e.g. a write (POST) gateway call that 429s with
// `concurrency_limit_exceeded` ("wait for a slot", T7), a rate limit, or an
// adaptive provider throttle. It wraps an arbitrary async op in a bounded loop
// that:
//
//   • retries ONLY when the thrown error is retry-safe — driven by the same
//     `_fs.reaction`/`retrySafe` signal `isRetryable` reads (T10). A
//     non-retry-safe deny (an `upgrade` spend cap, a `reduce_then_retry`
//     oversized request) is rethrown on the first attempt, never replayed;
//   • honors `Retry-After` for the wait, falling back to bounded exponential
//     backoff, both capped at `maxDelayMs` so a hostile/large hint can't hang;
//   • caps the attempt count (`maxAttempts`) so it never over-retries, then
//     rethrows the LAST throttle error.
//
// Pure + SSR-safe: the sleep primitive is injectable (default is a timer; no
// `window`). Contracts-free.
import { FartherShoreApiError, isRetryable, } from "./errors/index.js";
const DEFAULT_MAX_ATTEMPTS = 4;
const DEFAULT_BASE_DELAY_MS = 300;
const DEFAULT_MAX_DELAY_MS = 20_000;
function defaultSleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/** The wait (ms) before the next attempt: a `Retry-After` hint when the thrown
 *  error carried one, else exponential `base * 2^attempt`. Both capped. */
function waitMs(err, attempt, baseDelayMs, maxDelayMs) {
    const retryAfter = err instanceof FartherShoreApiError ? err.retryAfterSeconds : null;
    if (retryAfter !== null) {
        return Math.min(Math.max(0, retryAfter) * 1000, maxDelayMs);
    }
    return Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);
}
/** Reactions whose intent is explicitly "wait, then resend the same request".
 *  Used only for documentation/intent — the actual gate is {@link isRetryable},
 *  which reads the same `_fs.reaction`/`retrySafe` signal. */
export const WAIT_THEN_RETRY_REACTIONS = new Set(["backoff_retry", "wait_then_retry", "fallback"]);
/**
 * Runs an async operation and retries it, with a bounded wait, while it fails
 * with a throttle or temporary limit. Use it for calls the SDK does not retry
 * for you, such as writes (`POST`) to your API.
 *
 * It retries only while {@link isRetryable} holds for the thrown error. A
 * concurrency limit (wait for a free slot) or a rate limit is retried; a spend
 * or quota limit that needs an upgrade is rethrown immediately. Each wait uses
 * the error's `Retry-After` when present, else exponential backoff, capped at
 * `maxDelayMs`.
 *
 * @param op - The operation to run. It is called again for each retry.
 * @param options - Attempt limit, backoff, and wait cap. All optional.
 * @returns Whatever `op` resolves with.
 * @throws The error from the last attempt, or the first error that is not
 *   retryable.
 * @category Errors
 * @example
 * ```ts
 * import {
 *   createFartherShoreClient,
 *   retryWhileThrottled,
 * } from "@farthershore/farthershore-js";
 *
 * const fs = createFartherShoreClient();
 *
 * // Wait for a free slot on a write to your API.
 * const result = await retryWhileThrottled(
 *   () => fs.route.post<{ text: string }>("/complete", { prompt: "Hello" }),
 *   { maxAttempts: 5 },
 * );
 * ```
 */
export async function retryWhileThrottled(op, options = {}) {
    const maxAttempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
    const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
    const maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
    const sleep = options.sleep ?? defaultSleep;
    let lastErr;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        try {
            return await op();
        }
        catch (err) {
            lastErr = err;
            const isLast = attempt === maxAttempts - 1;
            // Stop on the final attempt OR a non-retry-safe error — the reaction/
            // status gate is `isRetryable` (envelope-authoritative, T10).
            if (isLast || !isRetryable(err))
                break;
            await sleep(waitMs(err, attempt, baseDelayMs, maxDelayMs));
        }
    }
    throw lastErr;
}
