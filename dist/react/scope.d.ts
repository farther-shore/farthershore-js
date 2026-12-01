import type { FartherShoreClient } from "../client.js";
/** The composed read scope: the client, its resolved businessId, and the
 *  reactive active-org id. */
export interface ReadScope {
    /** The client from React context. */
    fs: FartherShoreClient;
    /** The client's resolved business id (`fs.context.businessId`), or null
     *  before `bootstrap()`/`resolve()` has discovered it. */
    businessId: string | null;
    /** The reactive active-org id. Null
     *  outside an `<OrganizationProvider>` or when no org is selected. */
    organizationId: string | null;
}
/**
 * The reactive read scope shared by every org-scoped data hook: the client,
 * its businessId, and the active org id from the org context (W9.1a).
 *
 * **Custom hooks that read org-scoped data must use this** instead of calling
 * `useFartherShore()` directly — folding `organizationId` (and `businessId`)
 * into a hook's dep array / queryKey is what makes an org switch auto-refetch
 * (the client reference itself is stable, so `[fs]` alone never reacts, and a
 * queryKey built without `businessId`/`organizationId` can collide across
 * scopes). Example:
 *
 * ```ts
 * function useMyResource() {
 *   const { fs, businessId, organizationId } = useReadScope();
 *   return useAsync(
 *     (signal) => fs.resources("widgets").list({ signal }),
 *     [fs, businessId, organizationId],
 *     ["widgets", businessId, organizationId],
 *   );
 * }
 * ```
 *
 * `organizationId` is null outside an `<OrganizationProvider>` (a bare
 * provider tree behaves exactly as before — it just never reacts to a
 * switch).
 */
export declare function useReadScope(): ReadScope;
/**
 * {@link useReadScope} for a hook that also works with no client in context
 * (it is handed its reads): `fs` is then null. A flow hook owns its flow per
 * this scope and gives the flow `() => clientScope(fs)` as its guard, so
 * nothing asked in one organization is answered in another.
 *
 * @internal
 */
export declare function useOptionalReadScope(): Omit<ReadScope, "fs"> & {
    fs: FartherShoreClient | null;
};
