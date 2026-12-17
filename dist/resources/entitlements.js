import { coreFetch } from "../http.js";
import { cachedRead } from "../cache.js";
import { FartherShoreApiError } from "../errors/index.js";
import { mePath, requireBusinessId } from "./_shared.js";
/** A 401/403/404 from a `/me`-scoped read means "signed out / no
 *  subscription" — the entitlement reads degrade to empty rather than throw,
 *  so app code renders disabled/upsell states without a separate auth guard
 *  (mirrors `account.me`). */
function isAuthOrMissing(err) {
    return (err instanceof FartherShoreApiError &&
        (err.status === 401 || err.status === 403 || err.status === 404));
}
function entitlementMaps(context) {
    const subscriber = context?.subscriber;
    return {
        hasSubscriber: subscriber != null,
        resourceLimits: subscriber?.resourceLimits ?? {},
    };
}
export function createEntitlementsResource(input) {
    const { ctx } = input;
    async function snapshot(options) {
        return entitlementMaps(await input.me(options));
    }
    async function resourceLimitUsage(options) {
        const businessId = requireBusinessId(ctx);
        // Read-through cached (cache.ts) like the other /me reads, so a hover
        // prefetch + the hook's own read share one round-trip. The cache owns the
        // fetch lifecycle — a caller's AbortSignal deliberately does NOT cancel a
        // SHARED read (one unmount must not poison the entry for everyone else);
        // the short TTL bounds staleness instead. A signed-out / no-subscription
        // caller degrades to an empty map (never throws).
        return cachedRead(ctx, ["resourceLimitUsage", businessId], () => coreFetch(ctx, {
            method: "GET",
            path: mePath(businessId, "/resource-limit-usage"),
            recoverAuth: false, // best-effort: 401 → empty map, no re-auth loop
        }), options)
            .then((raw) => raw ?? {})
            .catch((err) => {
            if (isAuthOrMissing(err))
                return {};
            throw err;
        });
    }
    const entitlements = {
        snapshot,
        async resourceLimit(key) {
            const maps = await snapshot();
            const value = maps.resourceLimits[key];
            return typeof value === "number" ? value : null;
        },
        resourceLimitUsage,
    };
    return entitlements;
}
