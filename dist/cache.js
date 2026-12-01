// Session-scoped read-through cache — the prefetch foundation.
//
// Reads backing the portal's hot pages share one short-lived entry per
// (endpoint, args, org): an in-flight promise is joined (dedupe) and a fresh
// value is reused within the TTL, so `fs.prefetch.*` fired on nav hover /
// route intent makes the destination page's own hook ADOPT the same request
// instead of issuing a second one. Failures are never cached (entries evict
// on rejection), and every client mutation busts the whole cache — a small
// read surface kept always-correct beats fine-grained invalidation here.
//
// Callers' AbortSignals deliberately do NOT cancel shared reads (one
// unmounting component must not poison the entry for everyone else); the
// short TTL bounds staleness instead.
const READ_TTL_MS = 15_000;
export function cachedRead(ctx, parts, fn) {
    const key = [...parts, ctx.organizationId ?? ""].join("|");
    const now = Date.now();
    const hit = ctx.readCache.get(key);
    if (hit && now - hit.at < READ_TTL_MS)
        return hit.promise;
    const promise = fn();
    ctx.readCache.set(key, { at: now, promise });
    promise.catch(() => {
        if (ctx.readCache.get(key)?.promise === promise) {
            ctx.readCache.delete(key);
        }
    });
    return promise;
}
/**
 * Drop every cached read — after any mutation, auth change, or org switch.
 *
 * Clearing ONLY. Mounted readers keep their current data until something else
 * re-runs them, which is correct for a resource mutation: the hook that
 * performed it refetches itself, and the rest of the screen did not change.
 * When the change is one no reader can see coming — a new identity, a moved
 * entitlement — use {@link bustReadCacheAndWake} instead.
 */
export function bustReadCache(ctx) {
    ctx.readCache.clear();
}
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
export function bustReadCacheAndWake(ctx) {
    bustReadCache(ctx);
    for (const listener of ctx.readCacheListeners)
        listener();
}
/**
 * Reset everything an ENTITLEMENT-MUTATING action invalidates (W6.3): the read
 * cache AND the cached short-lived gateway context token. A plan change /
 * cancel / restore / subscribe can change what the edge grants, so the
 * next feature call must re-mint a token reflecting the new entitlement instead
 * of riding the stale one. Use this (not bare {@link bustReadCache}) after any
 * mutation that can move the subscriber's entitlement.
 */
export function bustEntitlementCaches(ctx) {
    // Token first, THEN clear+wake: the wake re-runs mounted reads, and one that
    // raced ahead of this line would ride the very entitlement token it was just
    // invalidated for.
    ctx.gatewayContextToken = null;
    // Woken, not merely cleared: an entitlement move changes what surfaces the
    // caller never touched are showing (the stale-plan-after-migrate bug).
    bustReadCacheAndWake(ctx);
}
