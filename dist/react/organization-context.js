"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// Multi-org reactivity (W9.1a) — the React layer over src/organization.ts.
//
// The problem this solves: every data hook deps on `[fs]` alone, and the client
// reference NEVER changes, so switching org (which only mutated `ctx` inside the
// client) did not re-run any hook. This module threads the active org id into a
// React CONTEXT value; hooks add that reactive id to their dep arrays (see
// react/hooks.ts → useFsScope), so an org switch auto-refetches WITHOUT a
// provider remount (component state is preserved) and without per-hook rewrites
// beyond a one-line dep.
//
// Mounted automatically by <FartherShoreProvider>, so reactivity + persistence
// are AUTOMATIC once the provider is in the tree — no per-call dev step.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, } from "react";
import { resolveSelectedOrganizationId } from "../organization.js";
import { useFartherShore } from "./provider.js";
import { useAsync } from "./use-async.js";
import { DeferWorkspaceReadCtx, usePendingView } from "./mounted-context.js";
const OrganizationContext = createContext(null);
/**
 * Keeps track of the customer's active workspace (organization) for the tree,
 * so data refreshes when they switch and the choice survives reloads. You
 * normally never render it: `<FartherShoreProvider>` mounts it for you.
 *
 * It starts from the workspace the customer last used, then checks it against
 * the workspaces they belong to once those load. A saved workspace they no
 * longer belong to falls back to their default.
 *
 * @param props The tree that reads the active workspace.
 * @example
 * ```tsx
 * import {
 *   FartherShoreProvider,
 *   OrganizationProvider,
 * } from "@farthershore/farthershore-js/react";
 * import { OrgSwitcher } from "@farthershore/farthershore-js/components";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * // FartherShoreProvider already mounts OrganizationProvider; this shows
 * // where it sits in the tree.
 * export function App() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <OrganizationProvider>
 *         <OrgSwitcher />
 *       </OrganizationProvider>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 * @category Team
 */
export function OrganizationProvider({ children }) {
    const fs = useFartherShore();
    // Under <FartherShoreRoot> the reconcile hold below shows the Root pending
    // view (its splash / the host shell skeleton) rather than a blank frame.
    const pendingView = usePendingView();
    const subscribeToOrganizationScope = useCallback((listener) => fs.organizationScope?.subscribe(listener) ?? (() => { }), [fs]);
    const clientOrganizationId = useSyncExternalStore(subscribeToOrganizationScope, fs.getOrganizationId, fs.getOrganizationId);
    // Observe selection intent separately from the header id. In particular,
    // `setOrganizationId(null)` can change no header at all (null → null) while
    // still changing "auto-select a workspace" into "use my default
    // subscription". An id-only external-store snapshot would miss that update.
    const clientOrganizationSelection = useSyncExternalStore(subscribeToOrganizationScope, () => fs.context.organizationSelection, () => fs.context.organizationSelection);
    const organizationIdentityScope = useSyncExternalStore(subscribeToOrganizationScope, () => fs.context.organizationIdentityScope, () => fs.context.organizationIdentityScope);
    // The org list is org-INDEPENDENT (Core returns every context regardless of
    // the active scope), so ordinary workspace switches do not refetch it.
    // An identity reset must mask the old list synchronously: reconciling a
    // cleared selection against it can restore the previous person's workspace
    // and unmount the auth bridge while logout's authoritative re-read is pending.
    //
    // Under the managed Root the FIRST read waits for the readiness gate's
    // post-sign-in request (see DeferWorkspaceReadCtx): no read before auth is
    // known. Until then there is no list and nothing loading. Scope reconciliation
    // can temporarily unmount the descendant auth bridge; its cleanup wakes this
    // loader after removing the bearer provider. Wait for reinstallation instead
    // of issuing an anonymous read. Persona cookies and standalone credentials
    // remain valid sources, and ordinary providers keep their existing reads.
    const deferFirstRead = useContext(DeferWorkspaceReadCtx);
    const [readRequested, setReadRequested] = useState(!deferFirstRead);
    const { data: contexts, isLoading: listLoading, error, refetch: refetchList, } = useAsync((signal) => readRequested &&
        (!deferFirstRead ||
            fs.context.mockMode ||
            fs.context.tokenProvider !== null ||
            fs.context.sessionToken !== null ||
            fs.context.getToken !== undefined ||
            fs.context.browserSessionAuthenticated)
        ? fs.organizations.contexts({ signal, strict: true })
        : Promise.resolve(null), [fs, readRequested, deferFirstRead, organizationIdentityScope], [
        "subscriptionContexts",
        fs.context.businessId,
        readRequested,
        organizationIdentityScope,
    ]);
    const loading = readRequested && listLoading;
    const refetchOrganizations = useCallback(() => {
        setReadRequested(true);
        return refetchList();
    }, [refetchList]);
    // The reactive id. Seeded from the client's current scope (restored from the
    // persisted store at client creation). `setOrganization`, imperative client
    // updates, and the reconcile effect below can update this reactive mirror.
    const [organizationId, setOrganizationId] = useState(() => fs.getOrganizationId());
    // Retain whether the current scope was explicitly selected. In particular,
    // `null` means "use my default subscription" while undefined means "choose
    // a workspace from the contexts response." The visible organization id alone
    // cannot encode that distinction because both states send no org header.
    const [organizationSelection, setOrganizationSelection] = useState(() => fs.context.organizationSelection === undefined
        ? (fs.getOrganizationId() ?? undefined)
        : fs.context.organizationSelection);
    // Applications can intentionally rescope an SDK client imperatively. Adopt
    // that external-store update into React state so scopeSynchronized resolves
    // on the next render instead of withholding this provider's children.
    useEffect(() => {
        if (clientOrganizationId !== organizationId) {
            setOrganizationId(clientOrganizationId);
        }
        if (clientOrganizationSelection !== organizationSelection) {
            setOrganizationSelection(clientOrganizationSelection === undefined
                ? (clientOrganizationId ?? undefined)
                : clientOrganizationSelection);
        }
    }, [
        clientOrganizationId,
        clientOrganizationSelection,
        organizationId,
        organizationSelection,
    ]);
    // Derive the reconciled scope during render. Waiting for the persistence
    // effect below creates one render where loading is false but hooks and
    // onboarding still use the stale/null scope; a fast customer can submit the
    // plan form for the wrong workspace in that gap.
    const resolvedOrganizationId = contexts
        ? resolveSelectedOrganizationId(contexts, organizationSelection)
        : organizationId;
    const scopeSynchronized = !contexts ||
        (resolvedOrganizationId === organizationId &&
            fs.getOrganizationId() === resolvedOrganizationId);
    const setOrganization = useCallback((next) => {
        // Write through: client (token + read-cache bust + persist) and context.
        fs.setOrganizationId(next);
        setOrganizationId(next);
        setOrganizationSelection(next);
    }, [fs]);
    // Persist the synchronously derived canonical id when contexts or an
    // explicit selection change. ONE resolution path is shared with boot.
    useEffect(() => {
        if (!contexts)
            return;
        if (resolvedOrganizationId !== organizationId) {
            // setOrganizationId also busts the read cache + persists, so a stale
            // persisted id that no longer names a held subscription is rewritten to
            // the resolved fallback (the next reload restores a VALID org).
            fs.setOrganizationId(resolvedOrganizationId);
            setOrganizationId(resolvedOrganizationId);
            setOrganizationSelection(resolvedOrganizationId);
        }
    }, [contexts, fs, organizationId, resolvedOrganizationId]);
    const value = useMemo(() => ({
        // Never advertise a reactive scope that the request client has not
        // adopted yet. Descendants are held below during the one reconciliation
        // render, so their effects cannot pair this id with stale client headers.
        organizationId,
        organizationSelection,
        organizations: contexts?.contexts ?? [],
        setOrganization,
        loading: loading || !scopeSynchronized,
        error,
        refetchOrganizations,
    }), [
        organizationId,
        organizationSelection,
        contexts,
        setOrganization,
        loading,
        error,
        scopeSynchronized,
        refetchOrganizations,
    ]);
    return (_jsx(OrganizationContext.Provider, { value: value, children: scopeSynchronized ? children : (pendingView ?? null) }));
}
/**
 * The active org, the org list, and the switcher (W9.1a). Reactive: switching
 * via `setOrganization` re-runs every data hook (they depend on the reactive
 * org id) under the new scope, and persists across reloads.
 *
 * Returns a stable shape even outside an <OrganizationProvider> (i.e. when only
 * a bare <FartherShoreProvider> hasn't mounted the org layer) so callers don't
 * need a guard — `organizationId` is null and `setOrganization` is a no-op.
 */
export function useOrganization() {
    const ctx = useContext(OrganizationContext);
    if (ctx)
        return ctx;
    return EMPTY_ORGANIZATION;
}
const EMPTY_ORGANIZATION = {
    organizationId: null,
    organizationSelection: undefined,
    organizations: [],
    setOrganization: () => { },
    loading: false,
    error: null,
    refetchOrganizations: () => Promise.resolve(),
};
/** The reactive active-org id alone — the value hooks fold into their dep
 *  arrays so an org switch refetches. Null outside an <OrganizationProvider>
 *  (a bare provider tree still works; it just never reacts to a switch). */
export function useReactiveOrganizationId() {
    return useContext(OrganizationContext)?.organizationId ?? null;
}
