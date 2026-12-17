import { cachedRead } from "../cache.js";
import { FartherShoreNotReadyError } from "../errors/index.js";
import { afterWrite, } from "../flows/kit/resource-signal.js";
import { coreFetch } from "../http.js";
/** The product id, or a clear error telling the caller to bootstrap first. */
export function requireBusinessId(ctx) {
    if (!ctx.businessId) {
        throw new FartherShoreNotReadyError("product unknown — call fs.bootstrap() first, or pass businessId to createFartherShoreClient().");
    }
    return ctx.businessId;
}
/** Build a `/portal/businesses/:id/me…` path. */
export function mePath(businessId, suffix = "") {
    return `/portal/businesses/${encodeURIComponent(businessId)}/me${suffix}`;
}
export function readAccount(ctx, resource, request, options, bearer) {
    const org = request.organizationId === undefined
        ? ctx.organizationId
        : request.organizationId;
    return cachedRead(ctx, [resource, request.path, org, request.query], () => coreFetch(ctx, request, bearer), options);
}
export function writeAccount(ctx, write, request) {
    return afterWrite(ctx, write, () => coreFetch(ctx, request));
}
