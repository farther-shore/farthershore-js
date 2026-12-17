"use client";
// The single composed read scope every org-scoped data hook (built-in or
// custom) should read from — one source for the client, the businessId, and
// the reactive org id, so a custom hook can't accidentally build a queryKey
// or dep array from a stale/partial scope.
import { useSyncExternalStore } from "react";
import { useFartherShore, useOptionalFartherShore } from "./provider.js";
import { useReactiveOrganizationId } from "./organization-context.js";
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
export function useReadScope() {
    const fs = useFartherShore();
    useIdentityGeneration(fs);
    const organizationId = useReactiveOrganizationId();
    return { fs, businessId: fs.context.businessId, organizationId };
}
/**
 * {@link useReadScope} for a hook that also works with no client in context
 * (it is handed its reads): `fs` is then null. A flow hook owns its flow per
 * this scope and gives the flow `() => clientScope(fs)` as its guard, so
 * nothing asked in one organization is answered in another.
 *
 * @internal
 */
export function useOptionalReadScope() {
    const fs = useOptionalFartherShore();
    useIdentityGeneration(fs);
    const organizationId = useReactiveOrganizationId();
    return { fs, businessId: fs?.context.businessId ?? null, organizationId };
}
function useIdentityGeneration(fs) {
    const generation = () => fs?.context.identityVersion;
    return useSyncExternalStore(fs?.readCache.subscribe ?? (() => () => { }), generation, generation);
}
