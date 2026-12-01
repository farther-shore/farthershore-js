import { bustReadCache, cachedRead } from "../cache.js";
import { FartherShoreError } from "../errors/index.js";
import { coreFetch } from "../http.js";
import { mePath, requireBusinessId } from "./_shared.js";
function expectUsageLimitPage(value) {
    const page = value;
    if (!page ||
        !Array.isArray(page.data) ||
        !page.pagination ||
        !Number.isInteger(page.pagination.limit) ||
        !Number.isInteger(page.pagination.offset) ||
        typeof page.pagination.hasMore !== "boolean") {
        throw new FartherShoreError("Usage-limit list returned an invalid paginated response.");
    }
    // `ceiling` is typed required, but an SDK bundle can outlive the core that
    // serves it. Normalize a missing/non-object ceiling to `{}` here so every
    // consumer (the limits component dereferences `ceiling.limitCents`) reads a
    // real object instead of throwing on `undefined`. Belt-and-braces with the
    // `editing.ceiling ?? {}` / `served?.ceiling ?? {}` guards in
    // `src/components/usage-limits.tsx` — the pair is intentional, so a cleanup
    // that deletes this normalizer must keep those, and vice versa.
    const data = page.data.map((limit) => limit !== null &&
        typeof limit === "object" &&
        typeof limit.ceiling === "object" &&
        limit.ceiling !== null
        ? limit
        : { ...limit, ceiling: {} });
    return { ...page, data };
}
export function createUsageLimitsResource(ctx) {
    return {
        async list(options = {}) {
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, [
                "usageLimits.list",
                businessId,
                String(options.limit ?? 100),
                String(options.offset ?? 0),
            ], async () => {
                const response = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/usage-limits"),
                    query: { limit: options.limit, offset: options.offset },
                });
                return expectUsageLimitPage(response);
            });
        },
        async create(input) {
            const businessId = requireBusinessId(ctx);
            const result = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/usage-limits"),
                body: input,
            });
            bustReadCache(ctx);
            return result;
        },
        async update(limitId, input) {
            const businessId = requireBusinessId(ctx);
            const result = await coreFetch(ctx, {
                method: "PUT",
                path: mePath(businessId, `/usage-limits/${encodeURIComponent(limitId)}`),
                body: input,
            });
            bustReadCache(ctx);
            return result;
        },
        async delete(limitId) {
            const businessId = requireBusinessId(ctx);
            const result = await coreFetch(ctx, {
                method: "DELETE",
                path: mePath(businessId, `/usage-limits/${encodeURIComponent(limitId)}`),
            });
            bustReadCache(ctx);
            return result;
        },
    };
}
