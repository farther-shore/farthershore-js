"use client";
// A5-amend (T11) — `useLimitStatus()`: a PROACTIVE, provider-neutral, ADVISORY
// read surface for CURRENT/RECENT limit state.
//
// DISTINCT from `useLimitState(err)` (use-limits.ts), which resolves the facet
// for a SPECIFIC caught error. This hook answers "what is the limit picture
// RIGHT NOW?" — the live rate budget, the last observed deny, current cooldown,
// concurrency saturation, recent provider throttling, last-deny-reason — without
// the caller holding a caught error.
//
// IT INVENTS NO BACKEND ENDPOINT. It composes only what the SDK already observes:
//   • the live `X-RateLimit-*` budget (published on every `fs.route` gateway call,
//     the `useRouteRateLimit` store), and
//   • the last LIMIT/throttle deny that left the transport (the `limitState`
//     store, recorded by `fireInterceptors`).
//
// It is therefore ADVISORY and STALE-PRONE — the gateway remains authoritative
// for the actual decision. The `freshness` flag and the `advisory: true` marker
// make that explicit so a UI never treats it as a hard pre-check.
import { useSyncExternalStore } from "react";
import { useFartherShore } from "./provider.js";
const DEFAULT_STALE_AFTER_MS = 60_000;
function toLastDeny(observed) {
    return {
        limitClass: observed.limitClass,
        ...(observed.unknownLimitClass !== undefined
            ? { unknownLimitClass: observed.unknownLimitClass }
            : {}),
        reaction: observed.reaction,
        limitOrigin: observed.limitOrigin,
        providerReason: observed.providerReason,
        reset: observed.reset,
        remaining: observed.remaining,
        limit: observed.limit,
        status: observed.status,
        code: observed.code,
        decisionId: observed.decisionId,
        observedAt: observed.observedAt,
    };
}
/** The soonest of two reset instants, ignoring nulls. */
function soonest(a, b) {
    if (a && b)
        return a.getTime() <= b.getTime() ? a : b;
    return a ?? b;
}
/**
 * Read the proactive, ADVISORY limit-state snapshot (T11). Subscribes to the
 * client's live rate-budget store AND the last-deny store (both via
 * `useSyncExternalStore`), so any `fs.route` call — a successful one that carries
 * `X-RateLimit-*`, or a deny — updates every `useLimitStatus()` in the tree.
 * SSR-safe (the server snapshot is the empty/unknown state).
 *
 * Advisory by construction: the gateway remains authoritative for the actual
 * decision. Use it to PRE-WARN a UI (a "you're near your limit" banner, a
 * disabled submit while saturated), never as a hard gate.
 */
export function useLimitStatus(options = {}) {
    const fs = useFartherShore();
    const staleAfterMs = options.staleAfterMs ?? DEFAULT_STALE_AFTER_MS;
    const now = options.now ?? (() => Date.now());
    const rateSnapshot = useSyncExternalStore(fs.rateLimit.subscribe, fs.rateLimit.get, () => null);
    const observed = useSyncExternalStore(fs.limitState.subscribe, fs.limitState.get, () => null);
    const remaining = rateSnapshot?.remaining ?? null;
    const rate = {
        remaining,
        resetAt: rateSnapshot?.resetAt ?? null,
        saturated: remaining !== null && remaining <= 0,
    };
    const lastDeny = observed ? toLastDeny(observed) : null;
    // A deny only drives the live flags while it is RECENT (not aged out). Older
    // denies still surface as `lastDeny` (for a reason/last-block display) but no
    // longer assert active saturation/throttle.
    const denyIsRecent = observed !== null && now() - observed.observedAt <= staleAfterMs;
    const concurrencySaturated = denyIsRecent && observed.limitClass === "concurrency";
    const providerThrottled = denyIsRecent &&
        (observed.limitOrigin === "provider" ||
            observed.limitClass === "adaptive");
    // Freshness: a live rate budget OR a recent deny is "fresh"; only an aged-out
    // deny is "stale"; nothing observed is "unknown".
    let freshness = "unknown";
    if (rateSnapshot !== null || denyIsRecent)
        freshness = "fresh";
    else if (observed !== null)
        freshness = "stale";
    const cooldownUntil = soonest(rate.resetAt, lastDeny?.reset ?? null);
    return {
        advisory: true,
        freshness,
        rate,
        lastDeny,
        concurrencySaturated,
        providerThrottled,
        cooldownUntil,
    };
}
