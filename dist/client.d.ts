import { type FartherShoreConfig, type FartherShorePlatformConfig, type ClientContext } from "./config.js";
import { type CoreRequest } from "./http.js";
import { type ManagedIntegration } from "./integrations.js";
import { type BusinessResource } from "./resources/business.js";
import { type AuthResource } from "./resources/auth.js";
import { type KeysResource } from "./resources/keys.js";
import { type UsageResource } from "./resources/usage.js";
import { type UsageLimitsResource } from "./resources/usage-limits.js";
import { type BillingResource } from "./resources/billing.js";
import { type PlansResource } from "./resources/plans.js";
import { type AuditLogsResource, type NotificationsResource, type OrganizationsResource, type RbacResource, type TeamResource } from "./resources/account.js";
import { type EntitlementsResource } from "./resources/entitlements.js";
import { type RouteResource } from "./resources/route.js";
import { type ResourcesResource } from "./resources/resources.js";
import type { Bootstrap, LegalAcceptance, SubscriberContext } from "./types.js";
/**
 * Fire-and-forget cache warmers for navigation intent (sidebar hover/focus,
 * route preload). Each starts the same read-through-cached request the
 * destination page will make, so the page's hooks join the in-flight promise
 * instead of paying a fresh round-trip after the route renders. Bootstrap is
 * ensured first; all errors are swallowed — a hover is a hint, and the page's
 * own read surfaces any real failure.
 */
export interface PrefetchSurface {
    /** Warm the host→business resolve (joins the memoized bootstrap). */
    boot(): void;
    /** Warm `GET /me` (subscriber context) for dashboard/account surfaces. */
    me(): void;
    /** Warm the default usage snapshot (what `<UsageCard>`/the usage page read). */
    usage(): void;
    /** Warm the summary-only usage read (the quota counter without the
     *  activity feed). */
    usageSummary(): void;
    /** Warm the API-key list. */
    apiKeys(): void;
    /** Warm the subscription read (billing surfaces). */
    subscription(): void;
    /** Warm the current-window bill preview (what `<BillPreviewCard>` reads). */
    billPreview(): void;
    /** Warm the usage-unit balances (what `<BalanceCard>` reads). */
    balances(): void;
}
export interface FartherShoreClient {
    /** The client's resolved runtime context (`coreUrl`, `portalHost`, `businessId`,
     *  auth/scoping state, …). `coreUrl`/`portalHost` are LAZY getters — reading
     *  them performs the `window.__FS_CONFIG__`/`location.host` resolution
     *  (`coreUrl` falls back to the production platform); everything else is a
     *  live snapshot of the client's current state. Mainly for
     *  introspection/tests — prefer the typed resources for actual calls. */
    readonly context: ClientContext;
    /** Resolve + cache the business/env/gateway for the current portal host. Safe
     *  to call repeatedly (memoized). */
    bootstrap(): Promise<Bootstrap>;
    /** Set the consumer API key used for Gateway feature calls. */
    setApiKey(key: string | null): void;
    /** Set the Farther Shore session bearer directly (e.g. from your own sign-in). */
    setSessionToken(token: string | null): void;
    /** Install/replace a live token source resolved per request (short-lived
     *  session tokens). `<FartherShoreRoot>` wires this automatically for
     *  managed sign-in; pass null to uninstall. Re-asserting the function already
     *  installed is a no-op (cached reads are kept). When a different ACCOUNT
     *  signs in behind a provider — a new function or the same one — call
     *  `invalidate({ accountChanged: true })`. */
    setTokenProvider(provider: (() => string | null | Promise<string | null>) | null): void;
    /** Rescope subsequent API calls to an owning org (the multi-org
     *  subscription-context switcher) — sets the `x-fs-organization-id` header.
     *  Pass null to return to the user's default subscription. Self-persists the
     *  choice (restored after its signed-in owner is confirmed). Re-asserting the current
     *  organization is a no-op apart from persisting it: cached reads and the
     *  gateway context token are kept. */
    setOrganizationId(organizationId: string | null): void;
    /** The active org id scoping API calls, or null (the user's default
     *  subscription). Saved choices affect routing only after their signed-in
     *  owner is confirmed. Scoped requests require identity confirmation. */
    getOrganizationId(): string | null;
    /** Imperative organization scope as an external store. This keeps a mounted
     * React provider in sync when an application calls `setOrganizationId()`
     * directly rather than using the managed org switcher. */
    readonly organizationScope?: {
        subscribe(listener: () => void): () => void;
    };
    /** Install/replace the global 401 reaction (fired by the transport on a 401
     *  for an authed call). `<FartherShoreRoot>` / `<FsAuthProvider>` wire this
     *  automatically for managed mid-session recovery (persona sign-out / session
     *  refresh); pass null to uninstall. A config-level `onUnauthorized` still
     *  fires first. */
    setOnUnauthorized(handler: ((err: import("./errors/index.js").FartherShoreApiError) => void) | null): void;
    /** Drop every cached API read (and the short-lived gateway context token), so
     *  the next `me()` / list call goes to the network. Use after an out-of-band
     *  state change the SDK can't observe — e.g. polling `me()` for webhook lag to
     *  settle after returning from checkout (see `reconcileAfterCheckout`). */
    invalidate(options?: {
        /** A different person is signed in: also forget the workspace choice and
         *  any one-time key on screen, and discard answers still on their way. */
        accountChanged?: boolean;
    }): void;
    /** The last `X-RateLimit-*` snapshot observed on any `fs.route` gateway call,
     *  with a subscribe primitive — the external store the SDK's rate-limit UI
     *  reads (W8.5). `get()` is null until the first gateway response carried the
     *  headers; `subscribe` notifies on every change. */
    readonly rateLimit: {
        get(): import("./errors/index.js").RateLimitSnapshot | null;
        subscribe(listener: () => void): () => void;
    };
    /** A5-amend (T11) — the last LIMIT/throttle deny observed leaving the
     *  transport, with a subscribe primitive — the external store the SDK's
     *  limit-status UI reads. ADVISORY (the freshest known RECENT deny, not a live
     *  poll — the gateway stays authoritative). `get()` is null until the first
     *  limit deny is observed; `subscribe` notifies on every change. */
    readonly limitState: {
        get(): import("./errors/index.js").ObservedLimitDeny | null;
        subscribe(listener: () => void): () => void;
    };
    /** Read-cache invalidation as an external store. `subscribe` fires when a
     *  change invalidates what is ALREADY on screen: a new session/identity
     *  (`setSessionToken`, sign-in/sign-out) or a moved entitlement (any billing
     *  or plan action, and `invalidate()`).
     *
     *  It deliberately does NOT fire on an org switch (org-scoped hooks refetch
     *  from their own deps) or on an ordinary resource mutation (the hook that
     *  performed it refetches itself).
     *
     *  The SDK's components subscribe automatically and refetch what they
     *  show. Imperative reads such as `fs.team.list()` return a snapshot and do
     *  not subscribe: subscribe here to re-run them, and for any other state
     *  held outside the SDK (a store, an imperative cache of your own) that must
     *  be invalidated in step with ours. */
    readonly readCache: {
        subscribe(listener: () => void): () => void;
    };
    /** The business this frontend runs for (resolved via bootstrap). */
    readonly business: BusinessResource;
    /** Consumer session: current identity, server-owned persona logout, and
     * short-lived Gateway context-token minting. */
    readonly auth: AuthResource;
    /** The consumer's API keys (list / create / revoke / rotate). */
    readonly keys: KeysResource;
    /** Per-dimension usage totals + recent events for this business. */
    readonly usage: UsageResource;
    /** Subscriber-managed per-actor usage limits. */
    readonly usageLimits: UsageLimitsResource;
    /** The consumer's subscription and billing portal. */
    readonly billing: BillingResource;
    /** The business's plan catalog + the subscribe/checkout flow. */
    readonly plans: PlansResource;
    /** Full subscriber context (`GET /me`): lifecycle, trial, scheduled
     *  transition, eligibility-scoped plans. Null when signed out / no
     *  subscriber. */
    me(opts?: {
        signal?: AbortSignal;
        /** `null` omits the organization header without changing the shared
         * client selection; `undefined` uses that selection. */
        organizationId?: string | null;
    }): Promise<SubscriberContext | null>;
    /** Record legal-document acceptances for the current subscriber/org. */
    acceptLegal(acceptances: LegalAcceptance[]): Promise<void>;
    /** Multi-org subscription contexts (the org switcher's data). */
    readonly organizations: OrganizationsResource;
    /** Team management on the current subscription. */
    readonly team: TeamResource;
    /** Managed-RBAC management on the current subscription (settings, the
     *  derived permission catalog, role CRUD) — team-org OWNER/ADMIN only.
     *  Configures UX + minted-token claims; the gateway's `permission` check
     *  is the security boundary. */
    readonly rbac: RbacResource;
    /** The subscriber's per-category notification preferences (opt-out model):
     *  `get` the current state, `update` a partial patch. */
    readonly notifications: NotificationsResource;
    /** The subscriber-side audit log (cursor-paged). */
    readonly auditLogs: AuditLogsResource;
    /** Current subscriber entitlement maps from the pinned plan version. */
    readonly entitlements: EntitlementsResource;
    /** Navigation-intent data warmers — see {@link PrefetchSurface}. */
    readonly prefetch: PrefetchSurface;
    /**
     * One-line, zero-config calls to your business's enforced gateway — host,
     * auth, surface, and businessId all auto-resolved from the hosted context.
     * `fs.route.post("/forecast", { city })`. Limit responses surface as
     * `LimitExceededError` so the upgrade prompt works on any call.
     */
    readonly route: RouteResource;
    /**
     * Typed CRUD over a product-declared, quota-counted resource. Rides the
     * gateway (which diverts to core, the system of record); `create` throws
     * `LimitExceededError` at the plan cap. `fs.resources("widgets").list()`.
     */
    resources<T = unknown>(name: string): ResourcesResource<T>;
    /** Bound named-integration helper: `fs.integration("crm").fetch(...)`. */
    integration(id: string): ManagedIntegration;
    /**
     * Generic authenticated API call — the escape hatch for platform endpoints
     * the typed resources don't model yet (e.g. a product's `/me/team`,
     * `/me/audit-logs`). The API counterpart to {@link invoke}:
     * it attaches the session bearer + the host/env/org scoping headers and maps
     * non-2xx to {@link FartherShoreApiError}, exactly like the typed resources —
     * the caller only supplies the path and the response type. Prefer a typed
     * resource (`fs.usage`, `fs.keys`, …) when one exists.
     */
    core<T>(req: CoreRequest): Promise<T>;
}
/**
 * Creates the client your portal uses to call the platform and your business's
 * API. On a platform-served portal it needs no config at all.
 *
 * The platform injects the connection details into the page, `portalHost`
 * defaults to `window.location.host`, and the business is discovered at
 * {@link FartherShoreClient.bootstrap}. Those reads are lazy (never at
 * construction, only when something is actually resolved, e.g. the first
 * request), so `createFartherShoreClient()` never throws.
 *
 * The optional `config` carries only app-level options
 * ({@link FartherShoreConfig}: `getToken`, `organizationId`, `apiKey`, `mock`,
 * `fetch`, `retry`, and the error hooks). Platform routing values (host,
 * business, environment) are not accepted here; the platform supplies them.
 * They are stripped at runtime too, not merely rejected by TypeScript, so a
 * plain-JS or `as any` caller cannot set them through this entry point.
 *
 * @param config - App-level client options. Every field is optional.
 * @returns A {@link FartherShoreClient} bound to the current portal.
 * @category Client
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const fs = createFartherShoreClient(); // platform-served portal
 * const { business, plans } = await fs.bootstrap();
 * const keys = await fs.keys.list();
 * ```
 */
export declare function createFartherShoreClient(config?: FartherShoreConfig): FartherShoreClient;
/**
 * PLATFORM-INTERNAL client factory — identical to {@link createFartherShoreClient}
 * but also accepts the platform-infrastructure knobs in
 * {@link FartherShorePlatformConfig} (coreUrl/portalHost/businessId/gatewayUrl/
 * environmentId). Explicit values here win over the edge-injected
 * `window.__FS_CONFIG__`, which is what lets our own harnesses (this repo's
 * tests + the dev-portal-template dev bridge) steer a client at a non-production
 * environment.
 *
 * Exposed ONLY through the `@farthershore/farthershore-js/internal` subpath —
 * never re-exported from the package root — so it stays out of builder types,
 * autocomplete, docs, and examples. If you are writing product/app code and
 * reach for this, STOP: you want zero-config {@link createFartherShoreClient}
 * and the edge-injected channel.
 */
export declare function createFartherShoreClientWithPlatformConfig(config?: FartherShorePlatformConfig): FartherShoreClient;
