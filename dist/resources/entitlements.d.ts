import type { SubscriberContext } from "../types.js";
import { type ClientContext } from "../config.js";
export interface EntitlementSnapshot {
    /** True when an ACTIVE subscriber context backed this snapshot. */
    hasSubscriber: boolean;
    /** Resource limits on the current subscriber's pinned plan. */
    resourceLimits: Record<string, number>;
}
/** One resource's enforced cap and the caller's current usage. */
export interface ResourceLimitUsage {
    limit: number;
    current: number;
}
/** Per-resource `{ limit, current }`. Undeclared resources are unlimited. */
export type ResourceLimitUsageMap = Record<string, ResourceLimitUsage>;
export interface EntitlementsResource {
    /** Read the current subscriber's entitlement maps. Signed-out users get
     *  empty maps so app code can render disabled/upsell states without a
     *  separate auth guard. */
    snapshot(): Promise<EntitlementSnapshot>;
    /** Numeric resource limit, or null when absent. */
    resourceLimit(key: string): Promise<number | null>;
    /** Per-resource `{ limit, current }` for the pinned plan (`N of M`). The
     *  LIMIT side lives in the `/me` snapshot, but `current` is a live count, so
     *  this reads the dedicated `/me/resource-limit-usage` route. Read-through cached
     *  (the cache owns the fetch lifecycle, like the other `/me` reads — no
     *  per-caller signal). Signed-out / no subscription → an empty map. */
    resourceLimitUsage(): Promise<ResourceLimitUsageMap>;
}
export declare function createEntitlementsResource(input: {
    ctx: ClientContext;
    me: (options?: {
        signal?: AbortSignal;
    }) => Promise<SubscriberContext | null>;
}): EntitlementsResource;
