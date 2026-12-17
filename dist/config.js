// Client configuration + the shared request context the resources read.
//
// The whole point of the SDK: frontend code never sees Core/Gateway URLs, auth
// endpoints, or routing rules. It configures the client ONCE (often with no
// config at all) and expresses intent (`fs.usage.summary()`); the SDK owns
// where the request goes and how it's authenticated.
import { FartherShoreConfigError, isRetryable, } from "./errors/index.js";
import { FS_PUBLIC_ERROR_COPY } from "./errors/public-copy.js";
const DEFAULT_MAX_ATTEMPTS = 3;
/** Base for the exponential backoff (ms) used when no Retry-After is present. */
const BACKOFF_BASE_MS = 300;
/** Cap on any single backoff sleep (ms) so a long Retry-After can't hang a UI. */
const BACKOFF_CAP_MS = 20_000;
function defaultSleep(ms) {
    // SSR-safe: setTimeout exists in both Node and the browser; no `window`.
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function resolveRetryConfig(config) {
    return {
        maxAttempts: Math.max(1, config?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS),
        retryOn: config?.retryOn ?? isRetryable,
        respectRetryAfter: config?.respectRetryAfter ?? true,
        sleep: config?.sleep ?? defaultSleep,
    };
}
/** The backoff delay (ms) for the Nth retry (0-based): a Retry-After hint when
 *  present + honored, else exponential `base * 2^attempt`, both capped. */
export function backoffDelayMs(attempt, retryAfterSeconds, cfg) {
    if (cfg.respectRetryAfter && retryAfterSeconds !== null) {
        return Math.min(retryAfterSeconds * 1000, BACKOFF_CAP_MS);
    }
    return Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_CAP_MS);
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
export function readRuntimeConfig() {
    const cfg = globalThis.__FS_CONFIG__;
    if (!cfg || typeof cfg !== "object")
        return null;
    return cfg;
}
/**
 * The platform-infrastructure keys the PUBLIC `createFartherShoreClient` factory
 * STRIPS at runtime. TypeScript's excess-property check only rejects object
 * LITERALS, so `const x = { coreUrl }; createFartherShoreClient(x)` (or any plain
 * JS) would otherwise leak these into `buildContext`. The `satisfies` clause pins
 * this list to {@link FartherShorePlatformOverrides} — adding an override key
 * without listing it here is a compile error.
 */
export const PLATFORM_OVERRIDE_KEYS = [
    "coreUrl",
    "portalHost",
    "businessId",
    "environmentId",
    "gatewayUrl",
];
// If this line errors, add the missing FartherShorePlatformOverrides key to
// PLATFORM_OVERRIDE_KEYS above.
const _platformOverrideKeysExhaustive = true;
void _platformOverrideKeysExhaustive;
/**
 * Return a shallow copy of `config` with every platform-infrastructure key
 * removed. The public factory calls this so those knobs are reachable ONLY
 * through `createFartherShoreClientWithPlatformConfig` (the `/internal` subpath),
 * making the leak structurally impossible rather than merely type-discouraged.
 */
export function stripPlatformOverrides(config) {
    const clone = {
        ...config,
    };
    for (const key of PLATFORM_OVERRIDE_KEYS)
        delete clone[key];
    return clone;
}
function trimTrailingSlash(u) {
    let end = u.length;
    while (end > 0 && u[end - 1] === "/")
        end -= 1;
    return u.slice(0, end);
}
/** Lazily resolve `coreUrl`: the platform-injected `window.__FS_CONFIG__`
 *  identifies a managed portal, whose same-origin route overrides even an
 *  internal explicit target. Only marker-absent standalone clients use the
 *  explicit platform override or the public production default. */
export const DEFAULT_CORE_URL = "https://core.farthershore.com";
/** Same-origin mount point for core when the serving edge proxies it. Must
 *  match `CORE_PROXY_PREFIX` in apps/site-shell-worker/src/core-proxy.ts. */
export const CORE_PROXY_PATH = "/_fs/api";
// The site shell installs `__FS_CONFIG__` before any builder script and makes
// the property non-writable/non-configurable. Snapshotting the managed route is
// a second boundary: even a test harness or an unexpected mutable embedding
// cannot demote an already-managed client to the standalone production default
// or redirect it to an arbitrary direct origin between Core calls.
let managedPortalRouteSnapshot;
// Taken in the same moment as the route snapshot, copied field by field into
// a frozen object only this module can reach: once the SDK has seen the
// platform's sign-in connection, no later page code can swap it (the shell
// also deep-freezes what it injects).
let managedSignInSnapshot;
function snapshotSignInConnection(clerk) {
    if (!clerk || typeof clerk !== "object")
        return null;
    const c = clerk;
    const text = (v) => typeof v === "string" && v !== "" ? v : undefined;
    const publishableKey = text(c.publishableKey);
    if (!publishableKey)
        return null;
    const signInUrl = text(c.signInUrl);
    const signUpUrl = text(c.signUpUrl);
    const satelliteDomain = text(c.satelliteDomain);
    return Object.freeze({
        publishableKey,
        ...(signInUrl ? { signInUrl } : {}),
        ...(signUpUrl ? { signUpUrl } : {}),
        ...(satelliteDomain ? { satelliteDomain } : {}),
    });
}
function snapshotManagedPortalRoute(runtime) {
    if (managedPortalRouteSnapshot !== undefined) {
        return managedPortalRouteSnapshot;
    }
    if (runtime?.managedPortal !== true)
        return null;
    managedSignInSnapshot = snapshotSignInConnection(runtime.clerk);
    const coreUrl = validRuntimeCoreUrl(runtime.coreUrl);
    managedPortalRouteSnapshot =
        coreUrl && runtime.coreProxy === true ? Object.freeze({ coreUrl }) : null;
    return managedPortalRouteSnapshot;
}
/** Test-only reset for the module-scoped managed routing snapshot. */
export function _resetManagedPortalRouteSnapshot() {
    managedPortalRouteSnapshot = undefined;
    managedSignInSnapshot = undefined;
}
/** On a platform-served portal, the platform's sign-in connection as the SDK
 *  first saw it (null when the platform injected none); null elsewhere. */
export function managedSignInConnection() {
    if (!isPlatformServedPortal())
        return null;
    return managedSignInSnapshot ?? null;
}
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
export function isPlatformServedPortal() {
    const runtime = readRuntimeConfig();
    if (runtime?.managedPortal === true)
        snapshotManagedPortalRoute(runtime);
    return managedPortalRouteSnapshot !== undefined;
}
function resolveCoreUrl(config) {
    const runtime = readRuntimeConfig();
    const managedRoute = snapshotManagedPortalRoute(runtime);
    // The managed shell capability is stronger than even the /internal explicit
    // override. Builder JavaScript must never turn a managed portal into a direct
    // Core client. A managed route always uses the shell's same-origin proxy.
    if (runtime?.managedPortal === true ||
        managedPortalRouteSnapshot !== undefined) {
        if (!managedRoute || typeof location === "undefined") {
            // The visitor cannot repair a deployment setting: tell them the portal
            // is unavailable, and keep the diagnostic for developers on `cause`.
            throw new FartherShoreConfigError(FS_PUBLIC_ERROR_COPY.portalUnavailable, new Error("Managed portal is missing a valid same-origin platform configuration"));
        }
        return `${trimTrailingSlash(location.origin)}${CORE_PROXY_PATH}`;
    }
    // Explicit config remains the standalone / platform-harness override. The
    // managed branch above intentionally wins before this point.
    if (config.coreUrl)
        return trimTrailingSlash(config.coreUrl);
    const injectedCoreUrl = validRuntimeCoreUrl(runtime?.coreUrl);
    if (runtime?.coreProxy === true &&
        injectedCoreUrl &&
        typeof location !== "undefined") {
        return `${trimTrailingSlash(location.origin)}${CORE_PROXY_PATH}`;
    }
    return injectedCoreUrl ?? DEFAULT_CORE_URL;
}
/** Runtime config crosses an independently deployed Worker/SDK boundary.
 * Treat malformed input as absent rather than coercing it into an outbound
 * target. Managed portals then take the fail-closed branch above. */
function validRuntimeCoreUrl(value) {
    if (typeof value !== "string" || !value.trim())
        return null;
    try {
        const url = new URL(value.trim());
        if ((url.protocol !== "https:" && url.protocol !== "http:") ||
            !url.hostname ||
            url.username ||
            url.password ||
            url.search ||
            url.hash) {
            return null;
        }
        return trimTrailingSlash(value.trim());
    }
    catch {
        return null;
    }
}
/** Lazily resolve `portalHost`: explicit config wins; `location.host` (browser
 *  only) is the fallback. Read on every call for the same reason as {@link
 *  resolveCoreUrl} — `location` must never be touched at construction time. */
function resolvePortalHost(config) {
    const portalHost = config.portalHost ??
        (typeof globalThis !== "undefined" &&
            globalThis.location?.host
            ? globalThis.location.host
            : null);
    return portalHost ? portalHost.toLowerCase() : null;
}
/** Mock mode (placeholder data, a fake signed-in owner, no network) is for
 *  local development and tests only: a platform-served portal never enters it,
 *  whatever the config or the page says. */
export function isMockMode(config) {
    if (isPlatformServedPortal())
        return false;
    return config.mock === true || readRuntimeConfig()?.mock === true;
}
// Explicit routing is a construction-time override, separate from routing
// discovered by bootstrap. Keep this internal so the client context surface
// does not need another configuration field.
const configuredGatewayUrls = new WeakMap();
export function resolveBootstrapGatewayUrl(ctx, discoveredGatewayUrl) {
    return configuredGatewayUrls.get(ctx) ?? discoveredGatewayUrl;
}
export function buildContext(config) {
    const mockMode = isMockMode(config);
    const fetchImpl = config.fetch ??
        (!mockMode && typeof fetch !== "undefined"
            ? fetch.bind(globalThis)
            : undefined);
    if (!fetchImpl) {
        if (!mockMode) {
            throw new FartherShoreConfigError("createFartherShoreClient: no global fetch; pass `fetch` in the config");
        }
    }
    // coreUrl/portalHost are exposed as getters (not eagerly-computed fields) so
    // window/location/__FS_CONFIG__ are read LAZILY — never at client
    // construction. A missing coreUrl only throws when something actually reads
    // it (i.e. when a request is attempted), never at `createFartherShoreClient()`.
    const ctx = {
        get coreUrl() {
            return resolveCoreUrl(config);
        },
        get portalHost() {
            return resolvePortalHost(config);
        },
        identityVersion: 0,
        readCache: new Map(),
        businessId: config.businessId ?? readRuntimeConfig()?.businessId ?? null,
        environmentId: config.environmentId ?? null,
        organizationId: config.organizationId ?? null,
        organizationSelection: config.organizationId,
        organizationListeners: new Set(),
        gatewayUrl: config.gatewayUrl ? trimTrailingSlash(config.gatewayUrl) : null,
        apiKey: config.apiKey ?? null,
        gatewayContextToken: null,
        gatewayContextTokenInflight: null,
        sessionToken: null,
        browserSessionAuthenticated: false,
        getToken: config.getToken,
        tokenProvider: null,
        fetch: fetchImpl ??
            (async () => {
                throw new FartherShoreConfigError("FartherShore mock mode transport was not installed");
            }),
        retry: resolveRetryConfig(config.retry),
        onError: config.onError,
        onLimitExceeded: config.onLimitExceeded,
        onUnauthorized: config.onUnauthorized,
        onUnauthorizedManaged: undefined,
        lastRateLimit: null,
        rateLimitListeners: new Set(),
        lastLimitDeny: null,
        limitDenyListeners: new Set(),
        readCacheListeners: new Set(),
        mockMode,
    };
    if (ctx.gatewayUrl)
        configuredGatewayUrls.set(ctx, ctx.gatewayUrl);
    return ctx;
}
/** Resolve a bearer token for a Core request: an explicitly installed session
 *  token wins, then a runtime-installed provider (the managed Clerk bridge),
 *  then the configured provider. Persona cookies are sent by fetch itself. */
export async function resolveToken(ctx) {
    if (ctx.sessionToken)
        return ctx.sessionToken;
    if (ctx.tokenProvider) {
        try {
            const t = await ctx.tokenProvider();
            if (t)
                return t;
        }
        catch {
            // A failed token read reads as signed-out, never as a crashed data layer.
        }
    }
    if (ctx.getToken) {
        try {
            const t = await ctx.getToken();
            return t ?? null;
        }
        catch {
            // A failed token read reads as signed-out, never as a crashed data layer.
        }
    }
    return null;
}
