import type { ClientContext } from "../config.js";
import type { CreateUsageLimitInput, UpdateUsageLimitInput, UsageLimit, UsageLimitDeleteResult, UsageLimitListResponse } from "../types.js";
export interface UsageLimitsResource {
    /** List the current subscriber organization's visible per-actor limits.
     *  `options.signal` is accepted for source compatibility but does not cancel
     *  the shared cached fetch; the cache owns the request lifecycle. */
    list(options?: {
        signal?: AbortSignal;
        limit?: number;
        offset?: number;
    }): Promise<UsageLimitListResponse>;
    /** Create a subscriber-authored usage limit. */
    create(input: CreateUsageLimitInput): Promise<UsageLimit>;
    /** Update mutable value, mode, or threshold fields. */
    update(limitId: string, input: UpdateUsageLimitInput): Promise<UsageLimit>;
    /** Permanently remove a subscriber-authored usage limit. */
    delete(limitId: string): Promise<UsageLimitDeleteResult>;
}
export declare function createUsageLimitsResource(ctx: ClientContext): UsageLimitsResource;
