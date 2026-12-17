import { type ReadOptions, type ReadResource } from "../cache.js";
import type { ClientContext } from "../config.js";
import { type WriteResource } from "../flows/kit/resource-signal.js";
import { type CoreRequest } from "../http.js";
/** The product id, or a clear error telling the caller to bootstrap first. */
export declare function requireBusinessId(ctx: ClientContext): string;
/** Build a `/portal/businesses/:id/me…` path. */
export declare function mePath(businessId: string, suffix?: string): string;
export declare function readAccount<T>(ctx: ClientContext, resource: ReadResource, request: CoreRequest, options?: ReadOptions, bearer?: {
    token: string | null;
}): Promise<T>;
export declare function writeAccount<T>(ctx: ClientContext, write: WriteResource, request: CoreRequest): Promise<T>;
