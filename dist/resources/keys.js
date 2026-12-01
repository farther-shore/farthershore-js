import { coreFetch } from "../http.js";
import { bustReadCache, cachedRead } from "../cache.js";
import { FartherShoreError } from "../errors/index.js";
import { mePath, requireBusinessId } from "./_shared.js";
function mapKey(k) {
    return {
        id: k.id,
        keyPrefix: k.keyPrefix,
        label: k.label ?? null,
        // Normalize the platform enum casing (ACTIVE/REVOKED) to a stable lowercase
        // SDK contract so consumers can compare against "active"/"revoked".
        status: (k.status ?? "").toLowerCase(),
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt ?? null,
        revokedAt: k.revokedAt ?? null,
        kind: k.kind,
        memberId: k.memberId ?? null,
        serviceAccountId: k.serviceAccountId ?? null,
        serviceAccountName: k.serviceAccountName ?? null,
        createdBy: k.createdBy ?? null,
    };
}
function withSecret(k) {
    return { ...mapKey(k), secret: k.plaintext ?? k.rawKey ?? "" };
}
function expectPage(value, name) {
    const page = value;
    if (!page ||
        !Array.isArray(page.data) ||
        !page.pagination ||
        !Number.isInteger(page.pagination.limit) ||
        !Number.isInteger(page.pagination.offset) ||
        typeof page.pagination.hasMore !== "boolean") {
        throw new FartherShoreError(`${name} returned an invalid paginated response.`);
    }
    return page;
}
function requireRequestedPermissions(value) {
    if (!Array.isArray(value) || value.length === 0) {
        throw new FartherShoreError("At least one permission is required.");
    }
}
function requireServiceAccountUpdate(input) {
    if (input.requestedPermissions === undefined &&
        input.usageLimit === undefined) {
        throw new FartherShoreError("At least one of requestedPermissions or usageLimit is required.");
    }
    if (input.requestedPermissions !== undefined) {
        requireRequestedPermissions(input.requestedPermissions);
    }
}
export function createKeysResource(ctx) {
    return {
        async list() {
            // Read-through cached (cache.ts): a hover-prefetch and the page's own
            // hook share one request. The cache owns the fetch lifecycle, so the
            // caller's AbortSignal is deliberately not threaded through.
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, ["keys.list", businessId], async () => {
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/api-keys"),
                });
                return raw.map(mapKey);
            });
        },
        async create(input = {}) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/api-keys"),
                body: {
                    label: input.label,
                    scopes: input.scopes,
                    roleKeys: input.roleKeys,
                    restrictedPermissions: input.restrictedPermissions,
                    kind: input.kind,
                    memberId: input.memberId,
                },
            });
            bustReadCache(ctx);
            return withSecret(raw);
        },
        async revoke(keyId) {
            const businessId = requireBusinessId(ctx);
            await coreFetch(ctx, {
                method: "DELETE",
                path: mePath(businessId, `/api-keys/${encodeURIComponent(keyId)}`),
            });
            bustReadCache(ctx);
        },
        async rotate(keyId) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, `/api-keys/${encodeURIComponent(keyId)}/rotate`),
            });
            bustReadCache(ctx);
            return withSecret(raw);
        },
        serviceAccounts: {
            async list(options = {}) {
                const businessId = requireBusinessId(ctx);
                return cachedRead(ctx, [
                    "keys.serviceAccounts.list",
                    businessId,
                    String(options.limit ?? 100),
                    String(options.offset ?? 0),
                ], async () => {
                    const response = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/service-accounts"),
                        query: { limit: options.limit, offset: options.offset },
                        signal: options.signal,
                    });
                    return expectPage(response, "Service-account list");
                });
            },
            async create(input) {
                const businessId = requireBusinessId(ctx);
                requireRequestedPermissions(input.requestedPermissions);
                const result = await coreFetch(ctx, {
                    method: "POST",
                    path: mePath(businessId, "/service-accounts"),
                    body: {
                        name: input.name,
                        requestedPermissions: input.requestedPermissions,
                        scopes: input.scopes,
                        usageLimit: input.usageLimit,
                    },
                });
                bustReadCache(ctx);
                return result;
            },
            async update(serviceAccountId, input) {
                const businessId = requireBusinessId(ctx);
                requireServiceAccountUpdate(input);
                const result = await coreFetch(ctx, {
                    method: "PATCH",
                    path: mePath(businessId, `/service-accounts/${encodeURIComponent(serviceAccountId)}`),
                    body: {
                        requestedPermissions: input.requestedPermissions,
                        usageLimit: input.usageLimit,
                    },
                });
                bustReadCache(ctx);
                return result;
            },
            async rotate(serviceAccountId) {
                const businessId = requireBusinessId(ctx);
                const result = await coreFetch(ctx, {
                    method: "POST",
                    path: mePath(businessId, `/service-accounts/${encodeURIComponent(serviceAccountId)}/rotate`),
                    body: {},
                });
                bustReadCache(ctx);
                return result;
            },
            async revoke(serviceAccountId) {
                const businessId = requireBusinessId(ctx);
                await coreFetch(ctx, {
                    method: "POST",
                    path: mePath(businessId, `/service-accounts/${encodeURIComponent(serviceAccountId)}/revoke`),
                    body: {},
                });
                bustReadCache(ctx);
            },
            approvals: {
                async list(options = {}) {
                    const businessId = requireBusinessId(ctx);
                    return cachedRead(ctx, [
                        "keys.serviceAccounts.approvals.list",
                        businessId,
                        String(options.limit ?? 100),
                        String(options.offset ?? 0),
                    ], async () => {
                        const response = await coreFetch(ctx, {
                            method: "GET",
                            path: mePath(businessId, "/service-account-approvals"),
                            query: { limit: options.limit, offset: options.offset },
                            signal: options.signal,
                        });
                        return expectPage(response, "Service-account approval list");
                    });
                },
                async approve(approvalId, input = {}) {
                    const businessId = requireBusinessId(ctx);
                    const result = await coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, `/service-account-approvals/${encodeURIComponent(approvalId)}/approve`),
                        body: { grantedPermissions: input.grantedPermissions },
                    });
                    bustReadCache(ctx);
                    return result;
                },
                async deny(approvalId) {
                    const businessId = requireBusinessId(ctx);
                    const result = await coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, `/service-account-approvals/${encodeURIComponent(approvalId)}/deny`),
                        body: {},
                    });
                    bustReadCache(ctx);
                    return result;
                },
            },
        },
    };
}
