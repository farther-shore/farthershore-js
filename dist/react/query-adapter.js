// Task 6 — the TanStack Query / SWR adapter.
//
// The SDK's data hooks (Task 4) are the batteries-included path; this module
// is the escape hatch for apps that already run TanStack Query or SWR and
// want the SDK's typed resources wired into THEIR cache instead of the
// built-in `useAsync`. Both builders return STRUCTURAL plain objects — this
// module has NO runtime dependency on `@tanstack/react-query` or `swr`;
// neither library is imported here, so the bundle stays framework-agnostic
// and tree-shakeable (a consumer who never imports this subpath never pays
// for it).
//
//   import { useQuery } from "@tanstack/react-query";
//   import { fsQueryOptions } from "@farthershore/farthershore-js/react";
//
//   const { data } = useQuery(fsQueryOptions(fs).keys.list());
//
//   import useSWR from "swr";
//   import { createFsFetcher } from "@farthershore/farthershore-js/react";
//
//   const fetcher = createFsFetcher(fs);
//   const { data } = useSWR("https://api.example.com/x", fetcher);
//
// `queryKey` mirrors the Task-4 hook shape (`[resource, businessId,
// organizationId, ...args]`) so a TanStack Query cache built from this
// adapter and the built-in hooks' `AsyncResult.queryKey` invalidate/collide
// consistently.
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
export function createFsFetcher(client) {
    return (integrationId, path, opts) => client.integration(integrationId).fetch(path, opts);
}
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
export function fsQueryOptions(client) {
    const businessId = () => client.context.businessId;
    const organizationId = () => client.context.organizationId;
    return {
        keys: {
            list: () => ({
                queryKey: ["apiKeys", businessId(), organizationId()],
                queryFn: () => client.keys.list(),
            }),
        },
        usage: {
            snapshot: (range) => ({
                queryKey: [
                    "usage",
                    businessId(),
                    organizationId(),
                    range?.from ?? null,
                    range?.to ?? null,
                ],
                queryFn: () => client.usage.snapshot(range),
            }),
        },
        billing: {
            subscription: () => ({
                queryKey: ["billing", businessId(), organizationId()],
                queryFn: () => client.billing.subscription(),
            }),
        },
        plans: {
            list: () => ({
                queryKey: ["plans", businessId()],
                queryFn: () => client.plans.list(),
            }),
        },
        me: () => ({
            queryKey: ["me", businessId(), organizationId()],
            queryFn: () => client.me(),
        }),
        business: {
            get: () => ({
                queryKey: ["business", businessId()],
                queryFn: () => client.business.get(),
            }),
        },
        /** A product-declared, quota-counted resource's list (rides the gateway).
         *  Generic escape hatch for resources beyond the named builders above. */
        resource: (name) => ({
            queryKey: ["resourcesList", businessId(), organizationId(), name],
            queryFn: () => client.resources(name).list(),
        }),
        /** A single record of a product-declared resource by id. */
        resourceItem: (name, id) => ({
            queryKey: ["resource", businessId(), organizationId(), name, id],
            queryFn: () => client.resources(name).get(id),
        }),
    };
}
