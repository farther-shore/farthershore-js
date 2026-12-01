import { type ClientContext } from "../config.js";
import type { UsageEvent, UsageSnapshot, UsageSummary } from "../types.js";
export interface UsageRange {
    from?: string;
    to?: string;
}
export interface UsageResource {
    /** Dimension → total for the period (requests/tokens/computeMs/dollars…).
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle); the read is unmount-safe
     *  via the hook's active-flag and bounded by the cache TTL. */
    summary(range?: UsageRange, opts?: {
        signal?: AbortSignal;
    }): Promise<UsageSummary>;
    /** The most-recent usage events (platform caps this list).
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle); the read is unmount-safe
     *  via the hook's active-flag and bounded by the cache TTL. */
    events(range?: UsageRange, opts?: {
        signal?: AbortSignal;
    }): Promise<UsageEvent[]>;
    /** Everything in one round-trip: per-dimension totals + recent events + the
     *  billing basis (the "Requests" vs "Usage" meter-label hint).
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle); the read is unmount-safe
     *  via the hook's active-flag and bounded by the cache TTL. */
    snapshot(range?: UsageRange, opts?: {
        signal?: AbortSignal;
        includeEvents?: boolean;
    }): Promise<UsageSnapshot>;
}
export declare function createUsageResource(ctx: ClientContext): UsageResource;
