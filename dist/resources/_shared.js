import { FartherShoreNotReadyError } from "../errors/index.js";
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
