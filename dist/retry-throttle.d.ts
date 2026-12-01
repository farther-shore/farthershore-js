import { type FsLimitReaction } from "./errors/index.js";
/** Options for {@link retryWhileThrottled}. All optional — the defaults give a
 *  sensible bounded wait-for-slot policy out of the box. */
export interface RetryWhileThrottledOptions {
    /** Total attempts including the first (so `3` = up to 2 retries). Values
     *  below 1 count as 1.
     *  @default 4 */
    maxAttempts?: number;
    /** Base for the exponential backoff (ms) used when no `Retry-After` is
     *  present on the thrown error.
     *  @default 300 */
    baseDelayMs?: number;
    /** Ceiling (ms) on any single wait — caps both a `Retry-After` hint and the
     *  exponential backoff so a long hint can't hang the caller.
     *  @default 20000 */
    maxDelayMs?: number;
    /** Replaces the wait between attempts, e.g. a no-op in tests. Defaults to a
     *  timer-based sleep. */
    sleep?: (ms: number) => Promise<void>;
}
/** Reactions whose intent is explicitly "wait, then resend the same request".
 *  Used only for documentation/intent — the actual gate is {@link isRetryable},
 *  which reads the same `_fs.reaction`/`retrySafe` signal. */
export declare const WAIT_THEN_RETRY_REACTIONS: ReadonlySet<FsLimitReaction>;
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
export declare function retryWhileThrottled<T>(op: () => Promise<T>, options?: RetryWhileThrottledOptions): Promise<T>;
