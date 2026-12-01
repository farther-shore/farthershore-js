"use client";
// Fix #10 — the limit-state React hooks. A thin reactive layer over the pure
// limit primitives in errors/index.ts (deriveLimitFacet) + the rate-limit parsers —
// they re-derive NOTHING, they compose the already-classified facet into the
// reactive shapes a UI renders:
//
//   • useLimitState(err)   — the resolved LimitFacet for a caught limit error
//     (null when not a limit), memoized.
//   • useCooldown(until)   — a live countdown (seconds remaining) over a
//     Retry-After / reset target, ticking each second; SSR-safe.
//   • useRequestPrecheck() — a cheap "would a request be blocked right now?"
//     gate from the live X-RateLimit-* budget, so a UI can disable a button
//     before spending a round trip.
import { useEffect, useMemo, useRef, useState } from "react";
import { deriveLimitFacet, parseRetryAfterSeconds, } from "../errors/index.js";
import { useRouteRateLimit } from "./hooks.js";
/**
 * Resolve the {@link LimitFacet} for a caught limit error — the single object a
 * UI branches on (class, reaction, retry-safe, must-modify, can-upgrade,
 * headroom). Returns null when `err` is not a usage-limit deny. Memoized on the
 * error identity, so it's stable across renders for the same caught value.
 */
export function useLimitState(err) {
    return useMemo(() => deriveLimitFacet(err), [err]);
}
/** Resolve the absolute target instant (epoch ms) a cooldown ends at, from
 *  either a Retry-After value (seconds string/number → now + n) or an absolute
 *  Date/epoch-ms reset. Returns null when neither is usable. */
function resolveTargetMs(retryAfter, resetAt, nowMs) {
    if (retryAfter !== null && retryAfter !== undefined) {
        const secs = typeof retryAfter === "number"
            ? Number.isFinite(retryAfter)
                ? retryAfter
                : null
            : parseRetryAfterSeconds(retryAfter);
        if (secs !== null)
            return nowMs + Math.max(0, secs) * 1000;
    }
    if (resetAt !== null && resetAt !== undefined) {
        const ms = resetAt instanceof Date ? resetAt.getTime() : resetAt;
        if (Number.isFinite(ms))
            return ms;
    }
    return null;
}
/**
 * A live cooldown countdown. Given a `Retry-After` (relative seconds) and/or a
 * `resetAt` (absolute instant), returns the whole seconds remaining, ticking
 * down each second until it reaches 0. SSR-safe: the first render computes a
 * static snapshot and the interval only starts after mount. The target is
 * recomputed when the inputs change, so feeding it a fresh caught error resets
 * the countdown.
 */
export function useCooldown(options = {}) {
    const { retryAfterSeconds = null, resetAt = null, now } = options;
    const nowFn = now ?? (() => Date.now());
    // Pin the clock fn in a ref so the effect doesn't re-subscribe each render
    // when an inline `now` is passed.
    const nowRef = useRef(nowFn);
    nowRef.current = nowFn;
    const resetKey = resetAt instanceof Date ? resetAt.getTime() : resetAt;
    // The absolute target instant — recomputed only when the inputs change.
    // Keyed on `retryAfterSeconds` + `resetKey` (the numeric value of resetAt) so a
    // fresh `new Date(sameTime)` each render doesn't churn the memo. (resetAt is
    // read inside but resetKey is its stable scalar — no exhaustive-deps rule is
    // configured in this package, so this is the intended, churn-free key set.)
    const targetMs = useMemo(() => resolveTargetMs(retryAfterSeconds, resetAt, nowRef.current()), [retryAfterSeconds, resetKey]);
    const compute = () => {
        if (targetMs === null)
            return 0;
        return Math.max(0, Math.ceil((targetMs - nowRef.current()) / 1000));
    };
    const [secondsRemaining, setSecondsRemaining] = useState(compute);
    useEffect(() => {
        // Re-seed on a target change (e.g. a new error), then tick each second.
        setSecondsRemaining(compute());
        if (targetMs === null)
            return;
        const id = setInterval(() => {
            const left = Math.max(0, Math.ceil((targetMs - nowRef.current()) / 1000));
            setSecondsRemaining(left);
            if (left <= 0)
                clearInterval(id);
        }, 1000);
        return () => clearInterval(id);
    }, [targetMs]);
    return { secondsRemaining, active: secondsRemaining > 0 };
}
/**
 * A cheap, reactive precheck over the live `X-RateLimit-*` budget (the most
 * recent gateway response). Lets a UI disable a submit / show a cooldown BEFORE
 * spending a round trip that would just 429. Conservative: `blocked` is only
 * true when the remaining count is KNOWN to be 0 — an unknown budget never
 * blocks (the request proceeds and the response carries the real verdict).
 */
export function useRequestPrecheck() {
    const snapshot = useRouteRateLimit();
    const remaining = snapshot?.remaining ?? null;
    const resetAt = snapshot?.resetAt ?? null;
    return { blocked: remaining !== null && remaining <= 0, remaining, resetAt };
}
