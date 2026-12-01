import { type FartherShoreApiError, type LimitExceededError } from "./errors/index.js";
export type FetchLike = typeof fetch;
/**
 * Automatic-retry policy for transient failures. Retry is ON by default with
 * sensible bounds — a developer who configures nothing already gets correct
 * back-off behaviour on throttles (429), the transient gateway/dependency faults
 * (502/503/504), and network failures (DNS/connection). This block only TUNES or
 * opts out.
 *
 * Only reads (GET) are ever retried; write methods
 * (POST/PATCH/PUT/DELETE) and aborted requests are never retried.
 */
export interface RetryConfig {
    /** Total attempts including the first (so `2` = one retry). Default 3.
     *  Set to `1` to disable retry. */
    maxAttempts?: number;
    /** Predicate deciding whether a thrown error is retryable. Defaults to the
     *  canonical {@link isRetryable} (429 + transient 502/503/504 + network faults
     *  + the named retryable deny codes). */
    retryOn?: (err: unknown) => boolean;
    /** Honor a `Retry-After` header for the backoff delay when present. Default
     *  true. */
    respectRetryAfter?: boolean;
    /** Override the delay primitive (tests inject a no-op; default is a
     *  timer-based sleep). Not part of the public surface — internal/testing. */
    sleep?: (ms: number) => Promise<void>;
}
/** Resolved retry policy with all defaults applied (internal). */
export interface ResolvedRetryConfig {
    maxAttempts: number;
    retryOn: (err: unknown) => boolean;
    respectRetryAfter: boolean;
    sleep: (ms: number) => Promise<void>;
}
/** The backoff delay (ms) for the Nth retry (0-based): a Retry-After hint when
 *  present + honored, else exponential `base * 2^attempt`, both capped. */
export declare function backoffDelayMs(attempt: number, retryAfterSeconds: number | null, cfg: ResolvedRetryConfig): number;
/**
 * Platform-injected runtime config. Portals served through the Farther Shore
 * edge get a `window.__FS_CONFIG__` script injected into their HTML (the
 * site-shell worker's inject-meta pass), carrying the per-environment platform
 * values — so a portal bundle ships env-agnostic and `createFartherShoreClient()`
 * works with zero config. For standalone clients and platform harnesses,
 * explicit config wins over injected values. In a managed portal the shell's
 * same-origin route is authoritative and explicit Core overrides are ignored.
 */
export interface FsRuntimeConfig {
    /**
     * Set only by the Farther Shore site shell. A managed portal must never use
     * the SDK's standalone production fallback: it has to receive a valid
     * same-environment Core route from that shell.
     */
    managedPortal?: boolean;
    /** Platform Core base URL for this environment. */
    coreUrl?: string;
    /** The hosted sign-in connection for `hosted`-strategy environments
     *  (public values). On a platform-served portal it is the ONLY connection
     *  the managed sign-in layer uses. */
    clerk?: {
        publishableKey?: string;
        signInUrl?: string;
        /** Hosted sign-UP page. Optional: the SDK derives it from `signInUrl` when
         *  the edge does not inject one. */
        signUpUrl?: string;
        satelliteDomain?: string;
    };
    /** The business this portal serves; injected by the edge, else discovered
     *  by bootstrap(). */
    businessId?: string;
    /** The serving edge proxies `/_fs/api/*` to core, so requests should go
     *  SAME-ORIGIN. See {@link resolveCoreUrl}. */
    coreProxy?: boolean;
    /** Local placeholder-data mode (the CLI's local preview injects it).
     *  Ignored on a platform-served portal. */
    mock?: boolean;
}
/**
 * Reads the runtime config the platform injects into a served portal
 * (`window.__FS_CONFIG__`).
 *
 * Every field is optional because the injected payload and your bundled SDK
 * version can differ.
 *
 * @returns The injected config, or `null` outside the browser or when none was
 *   injected.
 * @category Client
 */
export declare function readRuntimeConfig(): FsRuntimeConfig | null;
/** Returns the current session bearer token (the signed-in user's session token or a
 *  test-user session token), or null/undefined when signed out. May be async. */
export type TokenProvider = () => string | null | undefined | Promise<string | null | undefined>;
/**
 * The builder-facing client config — the ONLY shape `createFartherShoreClient`
 * accepts. Every field here is something a builder legitimately owns at the app
 * layer: their session provider, their org scope, their fetch impl, mock mode,
 * observability hooks. It contains NO platform-infrastructure knobs.
 *
 * Platform routing/plumbing (`coreUrl`, `portalHost`, `businessId`,
 * `gatewayUrl`, `environmentId`) is deliberately absent: the edge injects it via
 * `window.__FS_CONFIG__` and the SDK discovers the rest at `bootstrap()`, so a
 * builder calls `createFartherShoreClient()` with zero config. Our own harnesses
 * that must steer a client at a non-prod environment use the internal channel
 * ({@link FartherShorePlatformConfig} via
 * `@farthershore/farthershore-js/internal`) — never this type.
 */
export interface FartherShoreConfig {
    /** Owning org id for org-owned subscriptions (the `x-fs-organization-id`
     *  header / `organizationId` query). Usually set at runtime via
     *  `fs.setOrganizationId()` / the managed org switcher rather than here. */
    organizationId?: string | null;
    /** The consumer API key (`fsk_…`) used to authenticate calls to your
     *  business's API through the gateway. Settable later via `fs.setApiKey()`. */
    apiKey?: string;
    /** Returns the current session token for platform calls, or nothing when
     *  signed out. Browser sign-in sessions use this; test personas use the
     *  platform's same-origin HttpOnly cookie instead. */
    getToken?: TokenProvider;
    /** Injectable fetch (tests / non-browser runtimes). Defaults to global fetch. */
    fetch?: FetchLike;
    /** Automatic-retry policy for transient failures (429 + transient 502/503/504
     *  + network faults). Retry is ON by default; this only tunes/opts out. See
     *  {@link RetryConfig}. */
    retry?: RetryConfig;
    /** Optional global hook fired (before the error is thrown) on EVERY non-2xx /
     *  network failure that leaves the transport. Observability only — it does not
     *  swallow the error. Default behaviour is unchanged when unset. */
    onError?: (err: FartherShoreApiError | unknown) => void;
    /** Optional global hook fired (before throw) when the error is a
     *  {@link LimitExceededError} — a single place to surface an upgrade prompt. */
    onLimitExceeded?: (err: LimitExceededError) => void;
    /** Optional global hook fired (before throw) on a `401` — a single place to
     *  trigger re-auth. */
    onUnauthorized?: (err: FartherShoreApiError) => void;
    /** Render a local portal with deterministic placeholder data and no live
     *  backend/auth. Also enabled by `window.__FS_CONFIG__.mock === true`.
     *  Local development and tests only: a portal the platform serves ignores
     *  it and always signs visitors in with the platform's login. */
    mock?: boolean;
}
/**
 * Platform-infrastructure knobs — NOT part of the builder-facing config.
 *
 * These are exactly the values the edge injects via `window.__FS_CONFIG__` (or
 * the SDK discovers at `bootstrap()`): where Core is, which host/product/env
 * this portal serves, where the Gateway lives. A builder never sets them —
 * pointing any of them at the wrong place is the class of footgun this split
 * exists to make unrepresentable. They live ONLY on the internal
 * `@farthershore/farthershore-js/internal` channel, so our own harnesses (this
 * repo's tests + the dev-portal-template dev bridge) can steer a client at a
 * non-production environment without the knobs ever surfacing in builder types,
 * autocomplete, docs, or examples.
 */
export interface FartherShorePlatformOverrides {
    /** Platform Core base URL. Defaults to the production platform; platform-served
     *  portals receive a per-environment value via `window.__FS_CONFIG__` (see
     *  {@link FsRuntimeConfig}). Explicit config is a platform-internal override
     *  (e.g. a test/harness pointing at a non-prod environment). */
    coreUrl?: string;
    /** Portal host that identifies the product/env to Core. Defaults to
     *  `globalThis.location.host` in the browser. */
    portalHost?: string;
    /** Pin the product id. Usually omitted — `bootstrap()` discovers it from the
     *  portal host. */
    businessId?: string;
    /** Ephemeral/preview environment id (scopes test-mode + env-branch reads). */
    environmentId?: string | null;
    /** Override the Gateway origin. Normally derived from the product's
     *  `runtimeHostname` discovered at bootstrap. */
    gatewayUrl?: string;
}
/**
 * The full config `buildContext` composes: the builder-facing
 * {@link FartherShoreConfig} plus the platform-internal
 * {@link FartherShorePlatformOverrides}. Reachable ONLY through
 * `@farthershore/farthershore-js/internal` — the public
 * `createFartherShoreClient` narrows to {@link FartherShoreConfig}.
 */
export type FartherShorePlatformConfig = FartherShoreConfig & FartherShorePlatformOverrides;
/**
 * The platform-infrastructure keys the PUBLIC `createFartherShoreClient` factory
 * STRIPS at runtime. TypeScript's excess-property check only rejects object
 * LITERALS, so `const x = { coreUrl }; createFartherShoreClient(x)` (or any plain
 * JS) would otherwise leak these into `buildContext`. The `satisfies` clause pins
 * this list to {@link FartherShorePlatformOverrides} — adding an override key
 * without listing it here is a compile error.
 */
export declare const PLATFORM_OVERRIDE_KEYS: readonly ["coreUrl", "portalHost", "businessId", "environmentId", "gatewayUrl"];
/**
 * Return a shallow copy of `config` with every platform-infrastructure key
 * removed. The public factory calls this so those knobs are reachable ONLY
 * through `createFartherShoreClientWithPlatformConfig` (the `/internal` subpath),
 * making the leak structurally impossible rather than merely type-discouraged.
 */
export declare function stripPlatformOverrides(config: FartherShoreConfig): FartherShoreConfig;
/** Mutable, per-client runtime context the resources share. Bootstrap fills in
 *  the discovered product/env/gateway; sign-in fills in the session token. */
export interface ClientContext {
    /** Platform Core base URL. LAZY: resolved on read as explicit config >
     *  injected `window.__FS_CONFIG__` > the production platform default —
     *  never throws. Reading this property is what performs the lazy window
     *  read; never read it at module scope or client-construction time. */
    readonly coreUrl: string;
    /** Portal host identifying the product/env to Core. LAZY — see {@link
     *  coreUrl}; defaults to `location.host` in the browser, read on access. */
    readonly portalHost: string | null;
    businessId: string | null;
    environmentId: string | null;
    organizationId: string | null;
    /**
     * The organization selection before it is reconciled against subscription
     * contexts. Unlike `organizationId`, undefined means no explicit selection;
     * null is a durable request for the user's default subscription. Internal
     * runtime state used by the React organization provider.
     */
    organizationSelection?: string | null;
    /** Whether the initial selection came from browser storage, rather than host config. */
    organizationSelectionRestored?: boolean;
    /** Workspace lists belong to one identity; replaced when its selection is cleared. */
    organizationIdentityScope?: object;
    /** Subscribers notified when the imperative organization scope changes. */
    organizationListeners: Set<() => void>;
    /** Read-through cache backing `fs.prefetch.*` (see cache.ts). */
    readCache: Map<string, import("./cache.js").ReadCacheEntry>;
    gatewayUrl: string | null;
    apiKey: string | null;
    /** Cached short-lived gateway context token for browser-session feature
     *  calls. Cleared whenever session/org scope changes. */
    gatewayContextToken: {
        token: string;
        expiresAt: string;
        cacheKey: string;
    } | null;
    /** In-flight context-token mint, keyed by cacheKey — SINGLE-FLIGHT coalescing
     *  so concurrent feature calls share ONE mint instead of stampeding Core
     *  (W6.3). Cleared as soon as the mint settles. Internal. */
    gatewayContextTokenInflight: {
        cacheKey: string;
        promise: Promise<import("./types.js").GatewayContextToken>;
    } | null;
    /** Explicit session bearer (for Clerk/advanced integrations), falling back
     *  to the configured `getToken` provider. Persona sessions are HttpOnly
     *  cookies and never enter JavaScript. */
    sessionToken: string | null;
    /** True after a cookie-authenticated Core request succeeds. This lets a
     *  later 401 trigger managed recovery without treating an anonymous first
     *  `/me` read as a lapsed session. Contains no credential. */
    browserSessionAuthenticated: boolean;
    getToken?: TokenProvider;
    /** Runtime-installed token provider (e.g. the managed Clerk bridge inside
     *  `<FartherShoreRoot>`). Wins over `config.getToken`; an explicitly set
     *  `sessionToken` still wins over both. */
    tokenProvider: TokenProvider | null;
    fetch: FetchLike;
    /** Resolved automatic-retry policy (defaults applied). */
    retry: ResolvedRetryConfig;
    /** Resolved global interceptors (all optional; default no-ops elsewhere). */
    onError?: (err: unknown) => void;
    onLimitExceeded?: (err: LimitExceededError) => void;
    onUnauthorized?: (err: FartherShoreApiError) => void;
    /** Runtime-installed 401 reaction (the managed auth layer's mid-session
     *  recovery), wired by `<FsAuthProvider>` via `setOnUnauthorized`. Fires AFTER
     *  the config-level `onUnauthorized`. Internal. */
    onUnauthorizedManaged?: (err: FartherShoreApiError) => void;
    /**
     * LATCH: managed auth recovery has already fired for the CURRENT credential.
     *
     * The interceptor de-dupe is per-ERROR-OBJECT, which only collapses one
     * logical failure surfacing through nested transports. A dashboard runs many
     * independent reads concurrently, so a single lapsed session produces MANY
     * distinct 401 errors — each firing its own recovery, each remounting the
     * surface, each triggering a fresh round of reads. That feedback loop was
     * measured at ~274 requests in 25s from ONE dashboard (~650/min against
     * core's 100/min portal limit): the portal rate-limited itself.
     *
     * Recovery is a per-SESSION event, not a per-request one. Cleared whenever a
     * new credential is installed, so a genuinely re-authed session can recover
     * again.
     */
    managedRecoveryLatched?: boolean;
    /** Last `X-RateLimit-*` snapshot observed on a gateway response (W8.5) — fed
     *  by `fs.route.getWithMeta`, read by the rate-limit store. Null until the first
     *  gateway call that carried the headers. Internal. */
    lastRateLimit: import("./errors/index.js").RateLimitSnapshot | null;
    /** Subscribers notified when `lastRateLimit` changes (the rate-limit
     *  external store). Internal. */
    rateLimitListeners: Set<() => void>;
    /** A5-amend (T11) — the last LIMIT/throttle deny observed leaving the
     *  transport, recorded by `fireInterceptors`. ADVISORY: the freshest known
     *  RECENT deny, not a live poll (the gateway stays authoritative). Read by
     *  the limit-status store. Null until the first limit deny is observed. Internal. */
    lastLimitDeny: import("./errors/index.js").ObservedLimitDeny | null;
    /** Subscribers notified when `lastLimitDeny` changes (the limit-status
     *  external store). Internal. */
    limitDenyListeners: Set<() => void>;
    /** Subscribers notified when the read cache is BUSTED (auth change, org
     *  switch, entitlement mutation) — every mounted SDK data read refetches.
     *
     *  Clearing the cache alone only stops the NEXT read from being served stale;
     *  it does not re-run the reads already on screen. Without this notification a
     *  `setSessionToken` after a 401 leaves every mounted surface showing the
     *  signed-out result until something happens to remount it. Internal. */
    readCacheListeners: Set<() => void>;
    /** True when all SDK-owned network/auth paths are served by the local mock
     *  transport. Internal, read by the managed auth layer. */
    mockMode: boolean;
}
/** Lazily resolve `coreUrl`: the platform-injected `window.__FS_CONFIG__`
 *  identifies a managed portal, whose same-origin route overrides even an
 *  internal explicit target. Only marker-absent standalone clients use the
 *  explicit platform override or the public production default. */
export declare const DEFAULT_CORE_URL = "https://core.farthershore.com";
/** Same-origin mount point for core when the serving edge proxies it. Must
 *  match `CORE_PROXY_PREFIX` in apps/site-shell-worker/src/core-proxy.ts. */
export declare const CORE_PROXY_PATH = "/_fs/api";
/** The platform-injected hosted sign-in connection, as first seen. */
export interface ManagedSignInConnection {
    readonly publishableKey: string;
    readonly signInUrl?: string;
    readonly signUpUrl?: string;
    readonly satelliteDomain?: string;
}
/** Test-only reset for the module-scoped managed routing snapshot. */
export declare function _resetManagedPortalRouteSnapshot(): void;
/** On a platform-served portal, the platform's sign-in connection as the SDK
 *  first saw it (null when the platform injected none); null elsewhere. */
export declare function managedSignInConnection(): ManagedSignInConnection | null;
/**
 * True on a portal the platform serves: the site shell (a builder's portal or
 * the hosted template) or a local preview that mirrors it. The shell announces
 * it with the non-writable `__FS_CONFIG__.managedPortal`, and the first sighting
 * latches in the managed-route snapshot, so later page code cannot demote it.
 *
 * On such a portal login is always the platform's: the managed sign-in layer
 * mounts whatever `skipAuth` says, it uses only the injected sign-in
 * connection, it takes the auth strategy from the platform, and mock mode is
 * off. Local development and tests (no shell marker) keep those knobs.
 */
export declare function isPlatformServedPortal(): boolean;
/** Mock mode (placeholder data, a fake signed-in owner, no network) is for
 *  local development and tests only: a platform-served portal never enters it,
 *  whatever the config or the page says. */
export declare function isMockMode(config: Pick<FartherShoreConfig, "mock">): boolean;
export declare function resolveBootstrapGatewayUrl(ctx: ClientContext, discoveredGatewayUrl: string): string;
export declare function buildContext(config: FartherShorePlatformConfig): ClientContext;
/** Resolve a bearer token for a Core request: an explicitly installed session
 *  token wins, then a runtime-installed provider (the managed Clerk bridge),
 *  then the configured provider. Persona cookies are sent by fetch itself. */
export declare function resolveToken(ctx: ClientContext): Promise<string | null>;
