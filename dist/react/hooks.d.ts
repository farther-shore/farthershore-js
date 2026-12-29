import { type RateLimitSnapshot } from "../errors/index.js";
import type { ApiKey, ApproveServiceAccountInput, AuditLogEntry, AuditLogPage, BillPreview, UnitBalances, Bootstrap, CancelSubscriptionResult, RestoreSubscriptionResult, ResourceLimitUsageMap, ChangePlanResult, CreatedApiKey, CreateServiceAccountInput, CreateUsageLimitInput, DeclaredResource, EntitlementSnapshot, NotificationPreferences, NotificationPreferencesPatch, OnboardingResult, Plan, Business, ResourceRecord, ResourceUsage, Session, ServiceAccount, ServiceAccountApprovalResponse, ServiceAccountCreateResponse, ServiceAccountDenyResponse, ServiceAccountRotationResponse, ServiceAccountUpdateResponse, PendingServiceAccountApproval, StartOnboardingInput, SubscribeInput, SubscribeResult, SubscriberContext, Subscription, SubscriptionContextsResult, TeamListResult, TeamMemberProductRolesUpdated, UpdateServiceAccountInput, UpdateUsageLimitInput, UsageBillingBasis, UsageEvent, UsagePolicyAdvisory, UsageSummary, MeterLabels, UsageLimit } from "../index.js";
import { type MeterUsageRow } from "../format/catalog-display.js";
import { type AsyncResult } from "./use-async.js";
export declare function useBootstrap(): AsyncResult<Bootstrap>;
export declare function useBusiness(): AsyncResult<Business>;
/** The product's declared counted-resource catalog (W5.1) — name + label +
 *  scope + per-plan cap. Resolved from `bootstrap()`, so it joins the memoized
 *  resolve round-trip (no extra fetch). */
export declare function useDeclaredResources(): AsyncResult<DeclaredResource[]>;
export interface SessionResult extends AsyncResult<Session> {
    signOut(): Promise<void>;
}
export declare function useSession(): SessionResult;
export interface ApiKeysResult extends AsyncResult<ApiKey[]> {
    create(input?: {
        label?: string;
        scopes?: string[];
        roleKeys?: string[];
        restrictedPermissions?: string[];
        /** Generic API-key creation is member-owned. */
        kind?: "PERSONAL";
        /** PERSONAL — mint FOR this member (`Membership.id`); admin-gated (D2a). */
        memberId?: string;
    }): Promise<CreatedApiKey>;
    revoke(keyId: string): Promise<void>;
    rotate(keyId: string): Promise<CreatedApiKey>;
}
export declare function useApiKeys(): ApiKeysResult;
export interface ServiceAccountProvisioningData {
    accounts: ServiceAccount[];
    approvals: PendingServiceAccountApproval[];
}
/**
 * Managed service-account lifecycle. Reads accounts and the caller's eligible
 * approvals together so every mutation can refresh both views atomically from
 * the component's perspective.
 */
export interface ServiceAccountsResult extends AsyncResult<ServiceAccountProvisioningData> {
    create(input: CreateServiceAccountInput): Promise<ServiceAccountCreateResponse>;
    update(serviceAccountId: string, input: UpdateServiceAccountInput): Promise<ServiceAccountUpdateResponse>;
    rotate(serviceAccountId: string): Promise<ServiceAccountRotationResponse>;
    revoke(serviceAccountId: string): Promise<void>;
    approve(approvalId: string, input?: ApproveServiceAccountInput): Promise<ServiceAccountApprovalResponse>;
    deny(approvalId: string): Promise<ServiceAccountDenyResponse>;
}
export declare function useServiceAccounts(options?: {
    /** Skip protected reads until the caller's service-account RBAC claim settles. */
    enabled?: boolean;
}): ServiceAccountsResult;
/** Subscriber-managed per-actor usage limits. Every successful mutation waits
 *  for its authoritative list refetch to commit before its promise resolves. */
export interface UsageLimitsResult extends AsyncResult<UsageLimit[]> {
    create(input: CreateUsageLimitInput): Promise<UsageLimit>;
    update(limitId: string, input: UpdateUsageLimitInput): Promise<UsageLimit>;
    remove(limitId: string): Promise<void>;
}
export declare function useUsageLimits(): UsageLimitsResult;
export interface UsageData {
    summary: UsageSummary;
    /** Identity-keyed current meter names for the `summary` keys. */
    meterLabels: MeterLabels;
    events: UsageEvent[];
    /** Whether the `requests` total reads as an event COUNT ("requests") or a
     *  weighted unit SUM ("usage") — drives the Requests-vs-Usage display so a
     *  per-call meter doesn't mislabel a summed total as a request count. */
    billingBasis: UsageBillingBasis;
    /** True when `summary` is an EXACT period total; false when it's a bounded
     *  sample (the UI flags "approximate"). */
    exact: boolean;
    /** Event count behind the `summary` total over the period. */
    sampledEvents: number;
    /** ISO bounds of the period the `summary` covers, or null. */
    periodStart: string | null;
    periodEnd: string | null;
    /** Aggregated advisory UsagePolicy from the freshest event, or null. */
    usagePolicy: UsagePolicyAdvisory | null;
}
export declare function useUsage(range?: {
    from?: string;
    to?: string;
}): AsyncResult<UsageData>;
/**
 * The usage SUMMARY only — the quota counter — without the recent-activity
 * feed.
 *
 * `useUsage()` returns both in one request, which means the counter
 * waits for the recent activity read too. A surface that renders
 * only the counter should use this hook and let the feed load beside it, so the
 * number never has to flash a placeholder zero first.
 */
export declare function useUsageSummary(range?: {
    from?: string;
    to?: string;
}): AsyncResult<UsageData>;
export type UsagePolicyData = UsageData;
/** Advisory UsagePolicy state for rendering billable/free/limited/provider-cost
 *  labels and cooldown prompts. It reads the same usage snapshot as useUsage. */
export declare function useUsagePolicy(range?: {
    from?: string;
    to?: string;
}): AsyncResult<UsagePolicyData>;
export interface BillingResult extends AsyncResult<Subscription | null> {
    openBillingPortal(input?: {
        returnUrl?: string;
    }): Promise<{
        url: string;
    }>;
    /** Cancel the subscription — free ends immediately, paid is scheduled on
     *  the provider for the period boundary (`cancelsAt`). Optional `reason`
     *  (churn analytics) is sent to the API. Always refreshes the local
     *  subscription read: the cancel HAPPENED either way. */
    cancel(input?: {
        reason?: string;
    }): Promise<CancelSubscriptionResult>;
    /** Buy more prepaid balance — returns the provider checkout URL to send the
     *  subscriber to. Nothing is funded until they complete it, so this does NOT
     *  refresh the local read. */
    addFunds(input: {
        amountCents: number;
        successUrl?: string;
        cancelUrl?: string;
    }): Promise<{
        checkoutUrl: string;
    }>;
    /** Reverse a scheduled cancel — the platform lifts `cancel_at_period_end`
     *  (paid) or flips a CANCELLED free sub back to ACTIVE. Always refreshes the
     *  local subscription read: the restore HAPPENED either way. */
    restore(): Promise<RestoreSubscriptionResult>;
    /** Change plan inline or schedule it according to product policy. */
    changePlan(input: {
        compiledPlanId: string;
        offerFingerprint: string;
    }): Promise<ChangePlanResult>;
}
export declare function useBilling(): BillingResult;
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
export declare function useBillPreview(): AsyncResult<BillPreview>;
/**
 * The signed-in subscriber's usage-unit balances (`GET /me/balance`) — one per
 * unit the account holds. A plan that discloses pricing carries exact decimal
 * amounts; an opaque plan carries only the share used and left. Format amounts
 * with `format.formatUnitBalance`, never `Number()`.
 *
 * Query key `["balances", businessId, organizationId]`. Re-reads on every
 * entitlement mutation (the same wake `useBillPreview` gets) and on org switch.
 */
export declare function useBalances(): AsyncResult<UnitBalances>;
/** The product's plan catalog + the subscribe/checkout mutation. The data is
 *  the same plan list `bootstrap()` resolves; `subscribe()` starts checkout. */
export interface PlansResult extends AsyncResult<Plan[]> {
    subscribe(input: SubscribeInput): Promise<SubscribeResult>;
    /** The onboarding-view purchase path (`POST /onboarding`) — paid → checkoutUrl,
     *  free → inline activation (possibly with a one-time autoApiKey). */
    startOnboarding(input?: StartOnboardingInput): Promise<OnboardingResult>;
}
export declare function usePlans(): PlansResult;
/** Full subscriber context (`GET /me`) — lifecycle, trial, scheduled
 *  transition, eligibility-scoped plans. Null = onboarding. */
export declare function useMe(options?: {
    /** Request-local scope. `null` omits the organization header without
     * changing the provider's selected workspace. */
    organizationId?: string | null;
}): AsyncResult<SubscriberContext | null>;
export declare function usePinnedPlan(): {
    plan: Plan | null | undefined;
};
export interface PinnedUsageRowsResult {
    /** Usage rows built from the subscriber's PINNED plan display surface. */
    rows: MeterUsageRow[];
    loading: boolean;
    error: Error | null;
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
export declare function usePinnedUsageRows(range?: {
    from?: string;
    to?: string;
}): PinnedUsageRowsResult;
/** Multi-org subscription contexts (the org switcher's data). */
export declare function useSubscriptionContexts(strict?: boolean): AsyncResult<SubscriptionContextsResult>;
export interface TeamResult extends AsyncResult<TeamListResult> {
    remove(membershipId: string): Promise<void>;
    /** Set-replace a member's Managed-RBAC product-role assignment;
     *  `[]` clears it. Refetches the list on success. UX only — the gateway
     *  `permission` constraint is the security boundary. */
    assignRoles(membershipId: string, roles: string[]): Promise<TeamMemberProductRolesUpdated>;
}
export declare function useTeam(): TeamResult;
export interface NotificationPreferencesResult extends AsyncResult<NotificationPreferences> {
    /** Apply a PARTIAL patch (send only what changed) and refetch on success. */
    update(patch: NotificationPreferencesPatch): Promise<NotificationPreferences>;
}
/** The subscriber's per-category notification preferences (opt-out model).
 *  Reads on mount + org switch; `update()` patches and refetches. Non-degrading:
 *  a read failure surfaces on `.error` (drives the page's error state). */
export declare function useNotificationPreferences(): NotificationPreferencesResult;
/** The audit-log read filters.
 *  Mirrors {@link AuditLogsResource.list} (the resource already forwards every
 *  field) so changing any one refetches. */
export interface AuditLogFilters {
    action?: string;
    actorUserId?: string;
    decision?: "ALLOW" | "DENY";
    from?: string;
    to?: string;
    cursor?: string;
    limit?: number;
    /**
     * Request-local workspace override. `null` omits the organization header and
     * therefore reads the user's default subscription; it never mutates the
     * provider's selected workspace.
     */
    organizationId?: string | null;
}
/** Subscriber audit log, refetched when the (serialized) filters change — now
 *  including `from`/`to`/`actorUserId` (W9.1d), which the resource already
 *  forwards. Also re-runs on an org switch (reactive scope). */
export declare function useAuditLogs(filters?: AuditLogFilters): AsyncResult<AuditLogPage>;
export interface PaginatedAuditLogsResult {
    /** All items accumulated across the pages loaded so far (deduped by id). */
    items: AuditLogEntry[];
    loading: boolean;
    error: Error | null;
    /** True while a `loadMore()` page is in flight (distinct from the initial
     *  `loading`). */
    loadingMore: boolean;
    /** True when the server reported another cursor — i.e. `loadMore()` will
     *  fetch more. */
    hasMore: boolean;
    /** Append the next page (the "Load older" UX). No-op while a fetch is in
     *  flight or when there is no next cursor. */
    loadMore(): void;
    /** Discard accumulated pages and re-fetch from the first page. */
    reset(): void;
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
export declare function usePaginatedAuditLogs(filters?: Omit<AuditLogFilters, "cursor">): PaginatedAuditLogsResult;
/**
 * The current subscriber's enforced limit map from the pinned plan version.
 * Reads the same cached `/me` snapshot
 * `useMe()` does — signed-out callers resolve to empty maps (so gate UI can
 * render disabled/upsell without a separate auth guard).
 */
export declare function useEntitlements(): AsyncResult<EntitlementSnapshot>;
/**
 * Per-resource `{ limit, current }` for the pinned plan — the "N of M"
 * surface (e.g. api_keys: 3 of 5). The LIMIT side lives in the `/me`
 * snapshot, but `current` is a live count, so this reads the dedicated
 * `/me/resource-limit-usage` route. Signed-out / no subscription → an empty map.
 */
export declare function useResourceLimitUsage(): AsyncResult<ResourceLimitUsageMap>;
/**
 * The live `X-RateLimit-*` budget observed on the most recent `fs.route` gateway
 * call (W8.5) — `{ remaining, resetAt }`, or null until the first gateway
 * response carried the headers. Subscribes to the client's rate-limit store
 * (via `useSyncExternalStore`), so any `fs.route.get/getWithMeta` updates every
 * `<RateLimitDisplay>` in the tree. SSR-safe (the server snapshot is null).
 */
export declare function useRouteRateLimit(): RateLimitSnapshot | null;
export interface ResourcesListResult<T = unknown> extends AsyncResult<ResourceRecord<T>[]> {
    /** Create a record — throws `LimitExceededError` at the plan cap. */
    create(payload: T): Promise<ResourceRecord<T>>;
    /** Replace a record's payload. */
    update(id: string, payload: T): Promise<ResourceRecord<T>>;
    /** Delete a record (frees one unit of the quota). */
    remove(id: string): Promise<void>;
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
export declare function useResourcesList<T = unknown>(name: string): ResourcesListResult<T>;
/**
 * A single record of a product-declared resource (W5.3): wraps
 * `fs.resources(name).get(id)`. A 404 resolves to `null` (the record doesn't
 * exist) rather than an error, so callers branch on `data === null`. Re-runs
 * when `name`/`id` change.
 */
export declare function useResource<T = unknown>(name: string, id: string): AsyncResult<ResourceRecord<T> | null>;
/**
 * Authoritative `{ count, cap }` usage for a product-declared resource (W5.2) —
 * reads core (the system of record), so it works for backend-managed resources
 * the SDK can't `list()`. Signed-out / no subscription → `{ count: 0, cap: null }`.
 */
export declare function useResourceUsage(name: string): AsyncResult<ResourceUsage>;
