// Reads of one resource share a request while it is in flight and for a short
// window after it succeeds. Failures are never cached, and one caller's abort
// never cancels a read others are waiting for. A write drops every answer, and
// what a read it overtook brings back is never remembered.
import { clearAutoApiKey } from "./auto-key.js";
import { FartherShoreAbortError } from "./errors/index.js";
/** A different customer is signed in: drop everything the last one could see. */
export function changeIdentity(ctx) {
    ctx.identityVersion++;
    clearAutoApiKey(ctx);
    ctx.browserSessionAuthenticated = false;
    ctx.gatewayContextTokenInflight = null;
    bustEntitlementCaches(ctx);
}
export function assertIdentity(ctx, generation, organizationId = ctx.organizationId) {
    if (ctx.identityVersion !== generation ||
        ctx.organizationId !== organizationId)
        throw new FartherShoreAbortError();
}
const READ_TTL_MS = 15_000;
export function readOptions(signal, fresh) {
    return { signal, fresh };
}
export function cachedRead(ctx, parts, fn, options, 
/** False for data the builder's own routes change without telling us: share
 *  the request in flight, never its answer. */
keep = true) {
    const generation = ctx.identityVersion;
    const key = JSON.stringify([generation, ctx.organizationId, ...parts]);
    const hit = ctx.readCache.get(key);
    if (!options?.fresh && hit && Date.now() - hit.at < READ_TTL_MS)
        return hit.promise;
    // Everyone waiting follows the newest request for these parts, if one was
    // made since. An overtaken read never repeats itself: it may hold an old
    // credential, and steady writes would keep it from ever finishing.
    // They wait for that request only, not for whatever overtakes it in turn.
    const newer = () => {
        const current = ctx.readCache.get(key) ?? entry;
        return current.request === request
            ? undefined
            : current.request.then((value) => {
                assertIdentity(ctx, generation);
                return value;
            });
    };
    const request = fn();
    const promise = request.then((value) => {
        assertIdentity(ctx, generation);
        const next = newer();
        if (next)
            return next;
        entry.pending = false;
        if (keep)
            entry.at = Date.now();
        else if (ctx.readCache.get(key) === entry)
            ctx.readCache.delete(key);
        return value;
    }, (error) => {
        const next = newer();
        if (next)
            return next;
        ctx.readCache.delete(key);
        throw error;
    });
    const entry = hit ?? {
        at: 0,
        request,
        promise,
        pending: true,
    };
    entry.at = Date.now();
    entry.request = request;
    entry.promise = promise;
    entry.pending = true;
    for (const [other, { at, pending }] of ctx.readCache)
        if (!pending && Date.now() - at >= READ_TTL_MS)
            ctx.readCache.delete(other);
    ctx.readCache.set(key, entry);
    return promise;
}
/** Clear without waking: a workspace switch already re-keys scoped readers, so
 *  waking them too would send every read twice. */
export function bustReadCache(ctx) {
    ctx.readCache.clear();
}
/** Clear and re-run every mounted reader, including one whose read failed and
 *  so left nothing cached. Not for resource writes: use `afterWrite`. */
export function bustReadCacheAndWake(ctx) {
    bustReadCache(ctx);
    for (const listener of ctx.readCacheListeners)
        listener();
}
/** After anything that can change what the customer may use. The token goes
 *  first, so a woken read cannot ride the old one. */
export function bustEntitlementCaches(ctx) {
    ctx.gatewayContextToken = null;
    bustReadCacheAndWake(ctx);
}
