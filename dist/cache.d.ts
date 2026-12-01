import type { ClientContext } from "./config.js";
export interface ReadCacheEntry {
    at: number;
    promise: Promise<unknown>;
}
export declare function cachedRead<T>(ctx: ClientContext, parts: ReadonlyArray<string | null | undefined>, fn: () => Promise<T>): Promise<T>;
/**
 * Drop every cached read — after any mutation, auth change, or org switch.
 *
 * Clearing ONLY. Mounted readers keep their current data until something else
 * re-runs them, which is correct for a resource mutation: the hook that
 * performed it refetches itself, and the rest of the screen did not change.
 * When the change is one no reader can see coming — a new identity, a moved
 * entitlement — use {@link bustReadCacheAndWake} instead.
 */
export declare function bustReadCache(ctx: ClientContext): void;
/**
 * Drop every cached read AND wake every mounted reader so it refetches.
 *
 * For changes that invalidate what is ALREADY on screen rather than merely what
 * would be read next — a new session/identity, or a moved entitlement. Nothing
 * else re-runs those reads: the surfaces showing them did not initiate the
 * change and have no dep that moved, so without a wake they render pre-change
 * data for the rest of the session. Two shipped bugs came from exactly that: a
 * `setSessionToken()` landing after a 401 left the payment gate open (its `/me`
 * read had FAILED, and failures evict rather than cache — so there was no entry
 * to drop, only a live reader to poke), and sibling billing surfaces kept the
 * old plan after `changePlan()`.
 *
 * Listeners are woken unconditionally, never gated on the cache being
 * non-empty, precisely because the failed-read case leaves nothing cached.
 *
 * NOT for resource mutations. Waking every reader on a key/team/plan write also
 * re-runs unrelated reads, and a refetch that resolves the active org can
 * REMOUNT the subtree — which destroys component state a user still needs, e.g.
 * the one-time API-key secret held in `<ApiKeysPanel>`. Mutations bust and
 * refetch their own hook; that is enough.
 */
export declare function bustReadCacheAndWake(ctx: ClientContext): void;
/**
 * Reset everything an ENTITLEMENT-MUTATING action invalidates (W6.3): the read
 * cache AND the cached short-lived gateway context token. A plan change /
 * cancel / restore / subscribe can change what the edge grants, so the
 * next feature call must re-mint a token reflecting the new entitlement instead
 * of riding the stale one. Use this (not bare {@link bustReadCache}) after any
 * mutation that can move the subscriber's entitlement.
 */
export declare function bustEntitlementCaches(ctx: ClientContext): void;
