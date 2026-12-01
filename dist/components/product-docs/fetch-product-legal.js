// Per-product legal MDX fetch helper.
//
// Fetches a full public CDN URL from `boot.business.legal.documents[kind].url`.
// 404 is the canonical "not published" signal and is memoized; transport and
// 5xx failures are evicted so a later render can retry.
async function fetchProductLegalMdxUncached(url) {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        if (res.status === 404)
            return { cacheable: true, text: null };
        if (!res.ok) {
            console.warn(`[product-legal] Non-OK fetch for ${url}: ${res.status} ${res.statusText}`);
            return { cacheable: false, text: null };
        }
        return { cacheable: true, text: await res.text() };
    }
    catch (err) {
        console.warn(`[product-legal] Failed to fetch ${url}:`, err instanceof Error ? err.message : err);
        return { cacheable: false, text: null };
    }
}
const legalCache = new Map();
/** Test seam — clear the session-scoped legal-doc memo between cases. */
export function _resetProductLegalCache() {
    legalCache.clear();
}
export function fetchProductLegalMdx(url) {
    if (!url)
        return Promise.resolve(null);
    const hit = legalCache.get(url);
    if (hit)
        return hit;
    const promise = fetchProductLegalMdxUncached(url).then((result) => {
        if (!result.cacheable)
            legalCache.delete(url);
        return result.text;
    });
    legalCache.set(url, promise);
    return promise;
}
// NOTE: there is deliberately no platform-legal fallback helper here. A
// business's legal document exists only when its builder authored it; the
// platform's own terms govern the BUILDER's use of Farther Shore, not the
// subscriber's use of the builder's product, so presenting them as a stand-in
// for unpublished business terms was misleading. The portal footer links the
// platform terms separately, as an attribution link.
