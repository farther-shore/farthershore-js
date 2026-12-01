import type { FartherShoreClient } from "../client.js";
import type { FsFetchOptions } from "../fetch.js";
import type { UsageRange } from "../resources/usage.js";
import type { ResourceRecord } from "../resources/resources.js";
/** A TanStack-Query-compatible plain object: `{ queryKey, queryFn }`. Every
 *  builder below returns this shape structurally — it is never imported from
 *  `@tanstack/react-query`, so no runtime dependency is created. */
export interface FsQueryOptions<T> {
    queryKey: readonly unknown[];
    queryFn: () => Promise<T>;
}
/**
 * Creates a plain fetcher function for your business's named integrations, for
 * use with SWR or any data cache that takes a fetcher. Each call delegates to
 * `client.integration(integrationId).fetch(path, opts)`.
 *
 * Usage: `createFsFetcher(fs)("billing-history", "/v1/charges")`.
 *
 * @param client - The client to send requests through.
 * @returns A fetcher `(integrationId, path, opts?) => Promise<Response>`.
 * @category Client
 */
export declare function createFsFetcher(client: FartherShoreClient): (integrationId: string, path: string, opts?: FsFetchOptions) => Promise<Response>;
/**
 * Builds TanStack Query-compatible `{ queryKey, queryFn }` objects for the
 * SDK's main reads (keys, usage, billing, plans, `me`, business), so you can
 * use your own query cache instead of the SDK's hooks. Needs no runtime
 * dependency on TanStack Query.
 *
 * `queryKey` matches the SDK's own read keys: `[resource, businessId,
 * organizationId, ...args]`. Reads that do not vary by organization (`plans`,
 * `business`) omit the organization segment.
 *
 * Not every resource is covered here — this targets the reads apps most
 * commonly wire into an external cache. For anything else, build the same
 * shape inline:
 *
 *   { queryKey: ["myThing", fs.context.businessId, id], queryFn: () => fs.resources("things").get(id) }
 *
 * or use `fsQueryOptions(fs).resource(name)` / `.resourceItem(name, id)` for
 * your business's resources.
 *
 * @param client - The client the query functions call.
 * @returns An object of builders, e.g. `fsQueryOptions(fs).keys.list()`.
 * @category Client
 */
export declare function fsQueryOptions(client: FartherShoreClient): {
    keys: {
        list: () => FsQueryOptions<Awaited<ReturnType<typeof client.keys.list>>>;
    };
    usage: {
        snapshot: (range?: UsageRange) => FsQueryOptions<Awaited<ReturnType<typeof client.usage.snapshot>>>;
    };
    billing: {
        subscription: () => FsQueryOptions<Awaited<ReturnType<typeof client.billing.subscription>>>;
    };
    plans: {
        list: () => FsQueryOptions<Awaited<ReturnType<typeof client.plans.list>>>;
    };
    me: () => FsQueryOptions<Awaited<ReturnType<typeof client.me>>>;
    business: {
        get: () => FsQueryOptions<Awaited<ReturnType<typeof client.business.get>>>;
    };
    /** A product-declared, quota-counted resource's list (rides the gateway).
     *  Generic escape hatch for resources beyond the named builders above. */
    resource: <T = unknown>(name: string) => FsQueryOptions<ResourceRecord<T>[]>;
    /** A single record of a product-declared resource by id. */
    resourceItem: <T = unknown>(name: string, id: string) => FsQueryOptions<ResourceRecord<T>>;
};
