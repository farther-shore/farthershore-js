import { type ClientContext } from "../config.js";
/** The product id, or a clear error telling the caller to bootstrap first. */
export declare function requireBusinessId(ctx: ClientContext): string;
/** Build a `/portal/businesses/:id/me…` path. */
export declare function mePath(businessId: string, suffix?: string): string;
