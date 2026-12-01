"use client";
// Thin hooks over the client — each is a data-fetch (useAsync) plus, where it
// makes sense, the matching mutations (so a component never reaches for the raw
// client). All routing/auth still lives in the SDK.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, } from "react";
import { FartherShoreApiError, } from "../errors/index.js";
import { buildPinnedMeterUsageRows, } from "../format/catalog-display.js";
import { API_KEYS_RESOURCE } from "../flows/api-keys.js";
import { notifyResourceChanged, onResourceChanged, } from "../flows/kit/resource-signal.js";
import { useFartherShore } from "./provider.js";
import { useReadScope } from "./scope.js";
import { useAsync } from "./use-async.js";
export function useBootstrap() {
    const fs = useFartherShore();
    return useAsync(() => fs.bootstrap(), [fs], ["bootstrap", fs.context.businessId]);
}
export function useBusiness() {
    const fs = useFartherShore();
    return useAsync(() => fs.business.get(), [fs], ["business", fs.context.businessId]);
}
/** The product's declared counted-resource catalog (W5.1) — name + label +
 *  scope + per-plan cap. Resolved from `bootstrap()`, so it joins the memoized
 *  resolve round-trip (no extra fetch). */
export function useDeclaredResources() {
    const fs = useFartherShore();
    return useAsync(() => fs.business.resources(), [fs], ["declaredResources", fs.context.businessId]);
}
export function useSession() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.auth.getSession({ signal }), [fs, businessId, organizationId], ["session", businessId, organizationId]);
    return {
        ...state,
        async signOut() {
            await fs.auth.signOut();
            state.refetch();
        },
    };
}
export function useApiKeys() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.keys.list({ signal }), [fs, businessId, organizationId], ["apiKeys", businessId, organizationId]);
    // Stay in step with the other readers of the key list on this client (a
    // keys flow, another `useApiKeys`): refetch when one of them changes it, and
    // tell them when this hook does.
    const { refetch } = state;
    const onOtherChange = useCallback(() => void refetch(), [refetch]);
    useEffect(() => onResourceChanged(fs, API_KEYS_RESOURCE, onOtherChange), [fs, onOtherChange]);
    const changed = () => {
        state.refetch();
        notifyResourceChanged(fs, API_KEYS_RESOURCE, onOtherChange);
    };
    return {
        ...state,
        async create(input) {
            const key = await fs.keys.create(input);
            changed();
            return key;
        },
        async revoke(keyId) {
            await fs.keys.revoke(keyId);
            changed();
        },
        async rotate(keyId) {
            const key = await fs.keys.rotate(keyId);
            changed();
            return key;
        },
    };
}
export function useServiceAccounts(options) {
    const { fs, businessId, organizationId } = useReadScope();
    const enabled = options?.enabled ?? true;
    const state = useAsync(async () => {
        if (!enabled)
            return { accounts: [], approvals: [] };
        const [accountsPage, approvalsPage] = await Promise.all([
            fs.keys.serviceAccounts.list(),
            fs.keys.serviceAccounts.approvals.list(),
        ]);
        return { accounts: accountsPage.data, approvals: approvalsPage.data };
    }, [fs, businessId, organizationId, enabled], ["serviceAccounts", businessId, organizationId, enabled]);
    async function mutate(operation) {
        const result = await operation();
        state.refetch();
        return result;
    }
    return {
        ...state,
        create: (input) => mutate(() => fs.keys.serviceAccounts.create(input)),
        update: (serviceAccountId, input) => mutate(() => fs.keys.serviceAccounts.update(serviceAccountId, input)),
        rotate: (serviceAccountId) => mutate(() => fs.keys.serviceAccounts.rotate(serviceAccountId)),
        revoke: (serviceAccountId) => mutate(() => fs.keys.serviceAccounts.revoke(serviceAccountId)),
        approve: (approvalId, input) => mutate(() => fs.keys.serviceAccounts.approvals.approve(approvalId, input)),
        deny: (approvalId) => mutate(() => fs.keys.serviceAccounts.approvals.deny(approvalId)),
    };
}
export function useUsageLimits() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync(async (signal) => {
        let page = await fs.usageLimits.list({ signal });
        const rows = [...page.data];
        while (page.pagination.hasMore) {
            page = await fs.usageLimits.list({
                signal,
                limit: page.pagination.limit,
                offset: page.pagination.offset + page.pagination.limit,
            });
            rows.push(...page.data);
        }
        return rows;
    }, [fs, businessId, organizationId], ["usageLimits", businessId, organizationId]);
    async function mutate(operation) {
        const result = await operation();
        await state.refetch();
        return result;
    }
    return {
        ...state,
        create: (input) => mutate(() => fs.usageLimits.create(input)),
        update: (limitId, input) => mutate(() => fs.usageLimits.update(limitId, input)),
        remove: async (limitId) => {
            await mutate(() => fs.usageLimits.delete(limitId));
        },
    };
}
export function useUsage(range) {
    const { fs, businessId, organizationId } = useReadScope();
    // One round-trip via snapshot() — summary + events + billingBasis together —
    // instead of two separate calls, and it carries the basis the UI needs.
    return useAsync((signal) => fs.usage.snapshot(range, { signal }), [fs, businessId, organizationId, range?.from, range?.to], [
        "usage",
        businessId,
        organizationId,
        range?.from ?? null,
        range?.to ?? null,
    ]);
}
/**
 * The usage SUMMARY only — the quota counter — without the recent-activity
 * feed.
 *
 * `useUsage()` returns both in one request, which means the counter
 * waits for the recent activity read too. A surface that renders
 * only the counter should use this hook and let the feed load beside it, so the
 * number never has to flash a placeholder zero first.
 */
export function useUsageSummary(range) {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs.usage.snapshot(range, { signal, includeEvents: false }), [fs, businessId, organizationId, range?.from, range?.to], [
        "usage-summary",
        businessId,
        organizationId,
        range?.from ?? null,
        range?.to ?? null,
    ]);
}
/** Advisory UsagePolicy state for rendering billable/free/limited/provider-cost
 *  labels and cooldown prompts. It reads the same usage snapshot as useUsage. */
export function useUsagePolicy(range) {
    return useUsage(range);
}
export function useBilling() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.billing.subscription({ signal }), [fs, businessId, organizationId], ["billing", businessId, organizationId]);
    return {
        ...state,
        openBillingPortal: (input) => fs.billing.openBillingPortal(input),
        async cancel(input) {
            const res = await fs.billing.cancelSubscription(input);
            state.refetch();
            return res;
        },
        addFunds: (input) => fs.billing.addFunds(input),
        async restore() {
            const res = await fs.billing.restoreSubscription();
            state.refetch();
            return res;
        },
        async changePlan(input) {
            const res = await fs.billing.changePlan(input);
            if (!res.checkoutUrl && !res.portalRedirect)
                state.refetch();
            return res;
        },
    };
}
/**
 * The subscriber's current-window bill preview (`GET /me/bill-preview`) —
 * API-computed through the same rating and accounting rules as invoicing.
 * Honors `disclosure`: `transparent` carries windows / totals / nanodollar
 * allowance balances; `opaque` carries allowance shape only. Nanodollar fields
 * are decimal STRINGS — render with `format.formatNanos`, never `Number()`.
 *
 * Query key `["billPreview", businessId, organizationId]`. Re-reads whenever
 * an entitlement mutation busts the read cache (subscribe / change plan /
 * cancel / restore / migrate — the same wake `useBilling` / `useMe` get), and
 * on org switch.
 */
export function useBillPreview() {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs.billing.getBillPreview({ signal }), [fs, businessId, organizationId], ["billPreview", businessId, organizationId]);
}
/**
 * The signed-in subscriber's usage-unit balances (`GET /me/balance`) — one per
 * unit the account holds. A plan that discloses pricing carries exact decimal
 * amounts; an opaque plan carries only the share used and left. Format amounts
 * with `format.formatUnitBalance`, never `Number()`.
 *
 * Query key `["balances", businessId, organizationId]`. Re-reads on every
 * entitlement mutation (the same wake `useBillPreview` gets) and on org switch.
 */
export function useBalances() {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs.billing.getBalances({ signal }), [fs, businessId, organizationId], ["balances", businessId, organizationId]);
}
export function usePlans() {
    const fs = useFartherShore();
    const state = useAsync(() => fs.plans.list(), [fs], ["plans", fs.context.businessId]);
    return {
        ...state,
        subscribe: (input) => fs.plans.subscribe(input),
        startOnboarding: (input) => fs.plans.startOnboarding(input),
    };
}
/** Full subscriber context (`GET /me`) — lifecycle, trial, scheduled
 *  transition, eligibility-scoped plans. Null = onboarding. */
export function useMe(options) {
    const { fs, businessId, organizationId } = useReadScope();
    const requestOrganizationId = options?.organizationId === undefined
        ? organizationId
        : options.organizationId;
    return useAsync((signal) => fs.me({ signal, organizationId: options?.organizationId }), [fs, businessId, requestOrganizationId], ["me", businessId, requestOrganizationId]);
}
export function usePinnedPlan() {
    const me = useMe();
    const plan = useMemo(() => {
        const data = me.data;
        if (!data || typeof data !== "object")
            return undefined;
        return data.currentPlan;
    }, [me.data]);
    return { plan };
}
/**
 * Usage rows derived from the subscriber's PINNED plan (`GET /me`'s
 * `displayDims` + `rules`) rather than the latest catalog meter list — so the
 * "used / N included" figures match the entitlement the subscriber is actually
 * billed under, even after the product's catalog drifts.
 *
 * Combines {@link useUsage} (the exact period summary + basis) with
 * {@link useMe} (the pinned display surface) and {@link useBusiness} (meter
 * labels/units). A drop-in alternative to the catalog-derived rows
 * {@link UsageCard} builds by default; optional, no new required dev step.
 */
export function usePinnedUsageRows(range) {
    const usage = useUsage(range);
    const me = useMe();
    const product = useBusiness();
    const subscriber = me.data?.subscriber ?? null;
    const billingBasis = usage.data?.billingBasis ?? "requests";
    const summary = usage.data?.summary ?? {};
    const meters = product.data?.meters ?? [];
    const rows = useMemo(() => buildPinnedMeterUsageRows(subscriber
        ? { displayDims: subscriber.displayDims, rules: subscriber.rules }
        : null, summary, meters, billingBasis), [subscriber, summary, meters, billingBasis]);
    return {
        rows,
        loading: usage.isLoading || me.isLoading || product.isLoading,
        error: usage.error ?? me.error ?? product.error,
    };
}
/** Multi-org subscription contexts (the org switcher's data). */
export function useSubscriptionContexts(strict = false) {
    const fs = useFartherShore();
    return useAsync((signal) => fs.organizations.contexts({ signal, strict }), [fs, strict], ["subscriptionContexts", fs.context.businessId]);
}
export function useTeam() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.team.list({ signal }), [fs, businessId, organizationId], ["team", businessId, organizationId]);
    return {
        ...state,
        async remove(membershipId) {
            await fs.team.remove(membershipId);
            state.refetch();
        },
        async assignRoles(membershipId, roles) {
            const m = await fs.team.assignRoles(membershipId, roles);
            state.refetch();
            return m;
        },
    };
}
/** The subscriber's per-category notification preferences (opt-out model).
 *  Reads on mount + org switch; `update()` patches and refetches. Non-degrading:
 *  a read failure surfaces on `.error` (drives the page's error state). */
export function useNotificationPreferences() {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.notifications.preferences({ signal }), [fs, businessId, organizationId], ["notificationPreferences", businessId, organizationId]);
    return {
        ...state,
        async update(patch) {
            const next = await fs.notifications.updatePreferences(patch);
            state.refetch();
            return next;
        },
    };
}
/** Subscriber audit log, refetched when the (serialized) filters change — now
 *  including `from`/`to`/`actorUserId` (W9.1d), which the resource already
 *  forwards. Also re-runs on an org switch (reactive scope). */
export function useAuditLogs(filters) {
    const { fs, businessId, organizationId } = useReadScope();
    const requestOrganizationId = filters?.organizationId === undefined
        ? organizationId
        : filters.organizationId;
    return useAsync((signal) => fs.auditLogs.list({ ...filters, signal }), [
        fs,
        businessId,
        requestOrganizationId,
        filters?.action,
        filters?.actorUserId,
        filters?.decision,
        filters?.from,
        filters?.to,
        filters?.cursor,
        filters?.limit,
    ], [
        "auditLogs",
        businessId,
        requestOrganizationId,
        filters?.action ?? null,
        filters?.actorUserId ?? null,
        filters?.decision ?? null,
        filters?.from ?? null,
        filters?.to ?? null,
        filters?.cursor ?? null,
        filters?.limit ?? null,
    ]);
}
/**
 * Audit log with ACCUMULATING cursor pagination (W9.1d) — the "Load older" UX.
 * Unlike {@link useAuditLogs} (which REPLACES the page when the cursor changes),
 * `loadMore()` APPENDS the next page to `items`, deduping by entry id (so a row
 * that straddles a page boundary isn't shown twice). The first page (and a full
 * reset) re-runs whenever the non-cursor filters — or the active org — change.
 *
 * `filters.cursor` is ignored here: pagination is owned internally (the first
 * page starts uncursored; `loadMore` advances from the server's `nextCursor`).
 */
export function usePaginatedAuditLogs(filters) {
    const { fs, businessId, organizationId } = useReadScope();
    const requestOrganizationId = filters?.organizationId === undefined
        ? organizationId
        : filters.organizationId;
    // Serialize the non-cursor filters so a filter/org change re-keys the first
    // page (and clears the accumulation) without a new object identity per render
    // forcing a refetch.
    const filterKey = JSON.stringify([
        businessId,
        requestOrganizationId,
        filters?.action ?? null,
        filters?.actorUserId ?? null,
        filters?.decision ?? null,
        filters?.from ?? null,
        filters?.to ?? null,
        filters?.limit ?? null,
    ]);
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    // The next cursor to fetch — null means "first page", and once a page returns
    // a null nextCursor there is nothing more.
    const lastCursor = pages.length
        ? (pages[pages.length - 1]?.nextCursor ?? null)
        : null;
    const exhausted = pages.length > 0 && lastCursor === null;
    // A monotonically increasing token so a late response from a superseded
    // filter/page never lands in state (the useAsync active-flag equivalent for
    // imperative loads).
    const reqRef = useRef(0);
    const fetchPage = useCallback(async (cursor, append) => {
        const token = ++reqRef.current;
        if (append)
            setLoadingMore(true);
        else
            setLoading(true);
        setError(null);
        try {
            const page = await fs.auditLogs.list({
                ...filters,
                cursor,
                // do not forward an outer cursor — pagination is owned here
            });
            if (token !== reqRef.current)
                return; // superseded
            setPages((prev) => (append ? [...prev, page] : [page]));
        }
        catch (e) {
            if (token !== reqRef.current)
                return;
            setError(e instanceof Error ? e : new Error(String(e)));
        }
        finally {
            if (token === reqRef.current) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
        // filters is spread by value above; filterKey captures the meaningful
        // identity so we depend on it rather than the unstable object.
    }, [fs, filterKey]);
    // First page on mount + whenever the filter/org key changes. Resets the
    // accumulation.
    useEffect(() => {
        setPages([]);
        void fetchPage(undefined, false);
        // `fetchPage` is intentionally omitted: it is keyed on the same `filterKey`,
        // so depending on `filterKey` alone re-runs the first page on the meaningful
        // change without an extra identity churn.
    }, [filterKey]);
    const items = useMemo(() => {
        const byId = new Map();
        for (const page of pages) {
            for (const item of page.items) {
                if (!byId.has(item.id))
                    byId.set(item.id, item);
            }
        }
        return [...byId.values()];
    }, [pages]);
    const loadMore = useCallback(() => {
        if (loading || loadingMore || exhausted || lastCursor == null)
            return;
        void fetchPage(lastCursor, true);
    }, [loading, loadingMore, exhausted, lastCursor, fetchPage]);
    const reset = useCallback(() => {
        setPages([]);
        void fetchPage(undefined, false);
    }, [fetchPage]);
    return {
        items,
        loading,
        error,
        loadingMore,
        hasMore: !exhausted,
        loadMore,
        reset,
    };
}
/**
 * The current subscriber's enforced limit map from the pinned plan version.
 * Reads the same cached `/me` snapshot
 * `useMe()` does — signed-out callers resolve to empty maps (so gate UI can
 * render disabled/upsell without a separate auth guard).
 */
export function useEntitlements() {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync(() => fs.entitlements.snapshot(), [fs, businessId, organizationId], ["entitlements", businessId, organizationId]);
}
/**
 * Per-resource `{ limit, current }` for the pinned plan — the "N of M"
 * surface (e.g. api_keys: 3 of 5). The LIMIT side lives in the `/me`
 * snapshot, but `current` is a live count, so this reads the dedicated
 * `/me/resource-limit-usage` route. Signed-out / no subscription → an empty map.
 */
export function useResourceLimitUsage() {
    const { fs, businessId, organizationId } = useReadScope();
    // No per-caller signal — the resource read-through cache owns the fetch
    // lifecycle (like usePlans/useBootstrap); useAsync's active-flag guard makes
    // unmount safe without aborting a shared read.
    return useAsync(() => fs.entitlements.resourceLimitUsage(), [fs, businessId, organizationId], ["resourceLimitUsage", businessId, organizationId]);
}
/**
 * The live `X-RateLimit-*` budget observed on the most recent `fs.route` gateway
 * call (W8.5) — `{ remaining, resetAt }`, or null until the first gateway
 * response carried the headers. Subscribes to the client's rate-limit store
 * (via `useSyncExternalStore`), so any `fs.route.get/getWithMeta` updates every
 * `<RateLimitDisplay>` in the tree. SSR-safe (the server snapshot is null).
 */
export function useRouteRateLimit() {
    const fs = useFartherShore();
    return useSyncExternalStore(fs.rateLimit.subscribe, fs.rateLimit.get, () => null);
}
/**
 * List + mutate a product-declared, quota-counted resource (rides the gateway,
 * which diverts to core). `create` surfaces `LimitExceededError` at the cap —
 * pair with `<UpgradePrompt>`.
 *
 * W5.3 — mutations are OPTIMISTIC: create/update return the authoritative record
 * from core, so the local list reconciles immediately (insert / patch / drop)
 * WITHOUT a full refetch, then the next dep-change/refresh reconciles against
 * the server. A mutation that throws (e.g. a cap deny) never touches the list.
 * The local mutation results reset on a scope change (org/resource) and are
 * reconciled when a refetched server list includes those records. Hosts must
 * also guard late mutation responses when switching organizations.
 */
export function useResourcesList(name) {
    const { fs, businessId, organizationId } = useReadScope();
    const state = useAsync((signal) => fs.resources(name).list({ signal }), [fs, businessId, organizationId, name], ["resourcesList", businessId, organizationId, name]);
    // A local optimistic overlay applied on top of the fetched list. Each entry
    // patches the corresponding record; the list re-derives from `state.data`
    // every render. A refetch does NOT automatically supersede the overlay — the
    // overlay is keyed by record id, so a stale entry would keep masking the
    // server row forever. Two mechanisms keep it honest:
    //   1) it RESETS on a scope change (organizationId / name) so optimistic records from
    //      one org/resource never leak into another (B3);
    //   2) it PRUNES entries the refetched `state.data` already reflects, so a
    //      superseded optimistic upsert/removal can't permanently mask the server.
    const [overlay, setOverlay] = useState(() => ({ upserts: new Map(), removed: new Set() }));
    // B3 — reset the overlay when the read scope changes (same deps as the read).
    // A switch to another org or resource starts from a clean optimistic slate.
    useEffect(() => {
        setOverlay({ upserts: new Map(), removed: new Set() });
    }, [businessId, organizationId, name]);
    // B3 — once a fresh server READ lands (state.data identity changes — NOT an
    // in-place optimistic mutation, which never touches state.data), the server is
    // authoritative for every id it returned. Drop overlay entries that read has
    // superseded so a stale optimistic copy can't permanently mask a server change:
    //   - an upsert whose id the server list now CONTAINS (any version) → the
    //     refetched row replaces the optimistic copy (an upsert for an id the
    //     server hasn't returned yet — a pending optimistic insert — is KEPT);
    //   - a removal whose id is already absent from the server list (the delete
    //     landed server-side, so the local hide is redundant).
    // Effect deps are `[state.data]`: it runs on mount and on each refetch, never
    // on a mutation alone (those mutate `overlay`, not `state.data`).
    useEffect(() => {
        const base = state.data;
        if (base == null)
            return;
        const serverIds = new Set(base.map((r) => r.id));
        setOverlay((prev) => {
            let changed = false;
            const upserts = new Map(prev.upserts);
            for (const id of prev.upserts.keys()) {
                if (serverIds.has(id)) {
                    upserts.delete(id);
                    changed = true;
                }
            }
            const removed = new Set(prev.removed);
            for (const id of prev.removed) {
                if (!serverIds.has(id)) {
                    removed.delete(id);
                    changed = true;
                }
            }
            return changed ? { upserts, removed } : prev;
        });
    }, [state.data]);
    const data = useMemo(() => {
        const base = state.data ?? null;
        if (base == null)
            return base;
        const byId = new Map(base.map((r) => [r.id, r]));
        for (const [id, record] of overlay.upserts)
            byId.set(id, record);
        for (const id of overlay.removed)
            byId.delete(id);
        return [...byId.values()];
    }, [state.data, overlay]);
    const upsert = useCallback((record) => {
        setOverlay((prev) => {
            const upserts = new Map(prev.upserts);
            upserts.set(record.id, record);
            const removed = new Set(prev.removed);
            removed.delete(record.id);
            return { upserts, removed };
        });
    }, []);
    const drop = useCallback((id) => {
        setOverlay((prev) => {
            const upserts = new Map(prev.upserts);
            upserts.delete(id);
            const removed = new Set(prev.removed);
            removed.add(id);
            return { upserts, removed };
        });
    }, []);
    return {
        ...state,
        data,
        async create(payload) {
            const record = await fs.resources(name).create(payload);
            upsert(record); // optimistic insert from the returned record
            return record;
        },
        async update(id, payload) {
            const record = await fs.resources(name).update(id, payload);
            upsert(record); // optimistic patch from the returned record
            return record;
        },
        async remove(id) {
            await fs.resources(name).delete(id);
            drop(id); // optimistic removal
        },
    };
}
/**
 * A single record of a product-declared resource (W5.3): wraps
 * `fs.resources(name).get(id)`. A 404 resolves to `null` (the record doesn't
 * exist) rather than an error, so callers branch on `data === null`. Re-runs
 * when `name`/`id` change.
 */
export function useResource(name, id) {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs
        .resources(name)
        .get(id, { signal })
        .catch((err) => {
        if (err instanceof FartherShoreApiError && err.status === 404) {
            return null;
        }
        throw err;
    }), [fs, businessId, organizationId, name, id], ["resource", businessId, organizationId, name, id]);
}
/**
 * Authoritative `{ count, cap }` usage for a product-declared resource (W5.2) —
 * reads core (the system of record), so it works for backend-managed resources
 * the SDK can't `list()`. Signed-out / no subscription → `{ count: 0, cap: null }`.
 */
export function useResourceUsage(name) {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs.resources(name).count({ signal }), [fs, businessId, organizationId, name], ["resourceUsage", businessId, organizationId, name]);
}
