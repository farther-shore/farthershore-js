import { type LimitFacet } from "../errors/index.js";
/**
 * Resolve the {@link LimitFacet} for a caught limit error — the single object a
 * UI branches on (class, reaction, retry-safe, must-modify, can-upgrade,
 * headroom). Returns null when `err` is not a usage-limit deny. Memoized on the
 * error identity, so it's stable across renders for the same caught value.
 */
export declare function useLimitState(err: unknown): LimitFacet | null;
export interface CooldownResult {
    /** Whole seconds left until the cooldown elapses; 0 once it has. */
    secondsRemaining: number;
    /** True while `secondsRemaining > 0`. */
    active: boolean;
}
export interface UseCooldownOptions {
    /** A `Retry-After` value — seconds (number) or the raw header string. Wins
     *  over `resetAt` when both are present. */
    retryAfterSeconds?: number | string | null;
    /** An absolute reset instant — a Date or unix-epoch ms. */
    resetAt?: Date | number | null;
    /** Injectable clock for tests (defaults to Date.now). */
    now?: () => number;
}
/**
 * A live cooldown countdown. Given a `Retry-After` (relative seconds) and/or a
 * `resetAt` (absolute instant), returns the whole seconds remaining, ticking
 * down each second until it reaches 0. SSR-safe: the first render computes a
 * static snapshot and the interval only starts after mount. The target is
 * recomputed when the inputs change, so feeding it a fresh caught error resets
 * the countdown.
 */
export declare function useCooldown(options?: UseCooldownOptions): CooldownResult;
export interface RequestPrecheck {
    /** True when the live rate-limit budget says the next gateway call would be
     *  throttled (remaining is known and 0) — disable the action / queue it. */
    blocked: boolean;
    /** Requests left in the current window, or null when unknown. */
    remaining: number | null;
    /** When the window resets, or null when unknown. */
    resetAt: Date | null;
}
/**
 * A cheap, reactive precheck over the live `X-RateLimit-*` budget (the most
 * recent gateway response). Lets a UI disable a submit / show a cooldown BEFORE
 * spending a round trip that would just 429. Conservative: `blocked` is only
 * true when the remaining count is KNOWN to be 0 — an unknown budget never
 * blocks (the request proceeds and the response carries the real verdict).
 */
export declare function useRequestPrecheck(): RequestPrecheck;
