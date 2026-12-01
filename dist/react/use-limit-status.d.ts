import type { FsLimitReaction, FsLimitOrigin } from "../errors/index.js";
import type { FsLimitClass } from "../deny-codes.js";
/** The live rate-budget facet of the limit picture (from `X-RateLimit-*`). */
export interface LimitStatusRate {
    /** Requests left in the current window, or null when unknown. */
    remaining: number | null;
    /** When the window resets, or null when unknown. */
    resetAt: Date | null;
    /** True when the budget is KNOWN to be exhausted (`remaining <= 0`) — the next
     *  call would 429. Conservative: an unknown budget never saturates. */
    saturated: boolean;
}
/** The last-observed deny facet (recent, advisory). */
export interface LimitStatusLastDeny {
    /** The semantic class, or null for an UNKNOWN/future class (T13). */
    limitClass: FsLimitClass | null;
    /** The raw class string when outside the closed mirror (T13). */
    unknownLimitClass?: string;
    /** The recommended client reaction. */
    reaction: FsLimitReaction;
    /** Platform vs provider origin. */
    limitOrigin: FsLimitOrigin;
    /** The provider-supplied reason verbatim, when relayed (adaptive deny). */
    providerReason: string | null;
    /** When the limit window resets, when known. */
    reset: Date | null;
    /** Units remaining at decision time, when known. */
    remaining: number | null;
    /** The cap hit, when known. */
    limit: number | null;
    /** The deny's HTTP status. */
    status: number;
    /** The deny's wire code. */
    code: string;
    /** The gateway decision id, when known. */
    decisionId: string | null;
    /** Wall-clock instant (epoch ms) the deny was observed. */
    observedAt: number;
}
/**
 * The proactive, advisory limit-state snapshot. Provider-neutral; stale-prone.
 * Every field is best-effort from what the SDK has already observed.
 */
export interface LimitStatus {
    /** Always true — this surface is ADVISORY; the gateway stays authoritative.
     *  A UI must not use it as a hard gate, only a hint. */
    advisory: true;
    /** How current the picture is:
     *   - `fresh`   — a live rate budget and/or a RECENT deny is informing it;
     *   - `stale`   — only an OLD deny is known (older than `staleAfterMs`);
     *   - `unknown` — nothing observed yet. */
    freshness: "fresh" | "stale" | "unknown";
    /** The live rate budget (the freshest signal). */
    rate: LimitStatusRate;
    /** The most-recent observed limit/throttle deny, or null when none seen. */
    lastDeny: LimitStatusLastDeny | null;
    /** True when the most-recent deny is a CONCURRENCY saturation ("wait for a
     *  slot") that hasn't aged out — a hint to throttle outbound concurrency. */
    concurrencySaturated: boolean;
    /** True when the most-recent deny is an upstream PROVIDER throttle (adaptive /
     *  provider-origin) that hasn't aged out — a hint to back off / fall back. */
    providerThrottled: boolean;
    /** When the current advisory cooldown ends (the soonest of the rate-budget
     *  reset and the last deny's reset), or null when none is known. */
    cooldownUntil: Date | null;
}
export interface UseLimitStatusOptions {
    /** A deny older than this (ms) reads as `stale` and stops driving the
     *  saturation/throttle flags. Default 60000 (1 min). */
    staleAfterMs?: number;
    /** Injectable clock (tests). Defaults to Date.now. */
    now?: () => number;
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
export declare function useLimitStatus(options?: UseLimitStatusOptions): LimitStatus;
