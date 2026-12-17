import type { ClientContext } from "./config.js";
import type { ReadResource } from "./flows/kit/resource-signal.js";
/** A different customer is signed in: drop everything the last one could see. */
export declare function changeIdentity(ctx: ClientContext): void;
export declare function assertIdentity(ctx: ClientContext, generation: number, organizationId?: string | null): void;
export interface ReadOptions {
    signal?: AbortSignal | null;
    fresh?: boolean;
}
export interface ReadCacheEntry {
    at: number;
    /** The request itself; `promise` is what its callers are answered with. */
    request: Promise<unknown>;
    promise: Promise<unknown>;
    pending: boolean;
}
export type { ReadResource } from "./flows/kit/resource-signal.js";
export declare function readOptions(signal: AbortSignal, fresh: boolean): {
    signal: AbortSignal;
    fresh: boolean;
};
export declare function cachedRead<T>(ctx: ClientContext, parts: readonly [ReadResource, ...unknown[]], fn: () => Promise<T>, options?: ReadOptions, 
/** False for data the builder's own routes change without telling us: share
 *  the request in flight, never its answer. */
keep?: boolean): Promise<T>;
/** Clear without waking: a workspace switch already re-keys scoped readers, so
 *  waking them too would send every read twice. */
export declare function bustReadCache(ctx: ClientContext): void;
/** Clear and re-run every mounted reader, including one whose read failed and
 *  so left nothing cached. Not for resource writes: use `afterWrite`. */
export declare function bustReadCacheAndWake(ctx: ClientContext): void;
/** After anything that can change what the customer may use. The token goes
 *  first, so a woken read cannot ride the old one. */
export declare function bustEntitlementCaches(ctx: ClientContext): void;
