// The client factory. Frontend code creates one client — on a platform-served
// portal with ZERO config — then expresses intent: `fs.usage.summary()`,
// `fs.keys.list()`, `fs.route.get("/forecast")`. The client owns ALL routing:
// Core vs Gateway, auth, host/env scoping.
//
// `createFartherShoreClient` is the public builder entrypoint and accepts only
// the builder-facing {@link FartherShoreConfig}. Platform-infrastructure knobs
// (coreUrl/portalHost/businessId/gatewayUrl/environmentId) are NOT builder
// config — they arrive via the edge-injected `window.__FS_CONFIG__` and
// bootstrap discovery. Our own harnesses that must point a client at a non-prod
// environment use `createFartherShoreClientWithPlatformConfig` via the
// `@farthershore/farthershore-js/internal` subpath.
import { buildContext, isMockMode, stripPlatformOverrides, } from "./config.js";
import { resolveBootstrap } from "./bootstrap.js";
import { FartherShoreNotReadyError } from "./errors/index.js";
import { bustReadCache, bustReadCacheAndWake, bustEntitlementCaches, } from "./cache.js";
import { coreFetch } from "./http.js";
import { createManagedIntegration, } from "./integrations.js";
import { createBusinessResource, } from "./resources/business.js";
import { createAuthResource } from "./resources/auth.js";
import { createKeysResource } from "./resources/keys.js";
import { createUsageResource } from "./resources/usage.js";
import { createUsageLimitsResource, } from "./resources/usage-limits.js";
import { createBillingResource, } from "./resources/billing.js";
import { createPlansResource } from "./resources/plans.js";
import { createAccountSurface, } from "./resources/account.js";
import { createEntitlementsResource, } from "./resources/entitlements.js";
import { createRouteResource } from "./resources/route.js";
import { createResourcesResource, } from "./resources/resources.js";
import { persistOrganizationId, readPersistedOrganizationSelection, clearOrganizationSelection, restoreOrganizationSelection, } from "./organization.js";
let mockModeBannerShown = false;
function installMockTransport(ctx) {
    if (!mockModeBannerShown) {
        mockModeBannerShown = true;
        console.info("FartherShore mock mode — placeholder data, no live backend");
    }
    let transport = null;
    let transportPromise = null;
    ctx.fetch = async (input, init) => {
        if (!transport) {
            transportPromise ??= import("./mock/transport.js").then((m) => m.mockFetch);
            transport = await transportPromise;
        }
        return transport(input, init);
    };
    ctx.sessionToken = "fs_mock_session";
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
export function createFartherShoreClient(config = {}) {
    // Runtime strip: physically remove the platform-infrastructure keys so they
    // can never reach buildContext through the public entry, regardless of how the
    // caller typed (or didn't type) the object. The /internal factory below is the
    // only path that honors them.
    return createFartherShoreClientWithPlatformConfig(stripPlatformOverrides(config));
}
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
export function createFartherShoreClientWithPlatformConfig(config = {}) {
    // buildContext returns coreUrl/portalHost as LAZY getters — this call does
    // no window/location/__FS_CONFIG__ reads itself, so construction can never
    // throw for a missing coreUrl (only a later read of ctx.coreUrl can).
    const ctx = buildContext(config);
    if (isMockMode(config)) {
        installMockTransport(ctx);
    }
    // Explicit configuration wins. Saved browser intent remains quarantined
    // until the managed identity bridge confirms its owner. Public discovery
    // preserves it; inherited scoped requests are blocked until confirmation.
    if (config.organizationId === undefined) {
        if (isMockMode(config)) {
            // Mock mode has one fixed visitor and no identity bridge, so nothing
            // would ever confirm a quarantined selection: a reload would block
            // every account read. The saved choice is that visitor's own.
            const saved = readPersistedOrganizationSelection();
            if (saved !== undefined) {
                ctx.organizationId = saved;
                ctx.organizationSelection = saved;
            }
        }
        else {
            restoreOrganizationSelection(ctx);
        }
    }
    let cached = null;
    let inflight = null;
    let bootstrapRevision = 0;
    function ensureBootstrap() {
        if (cached)
            return Promise.resolve(cached);
        if (!inflight) {
            const revision = bootstrapRevision;
            const assertCurrent = () => {
                if (revision !== bootstrapRevision)
                    throw new FartherShoreNotReadyError("Portal bootstrap was invalidated; retry with the current client scope.");
            };
            const pending = resolveBootstrap(ctx, assertCurrent)
                .then((b) => {
                assertCurrent();
                cached = b;
                return b;
            })
                .finally(() => {
                if (inflight === pending)
                    inflight = null;
            });
            inflight = pending;
        }
        return inflight;
    }
    const account = createAccountSurface(ctx);
    const keys = createKeysResource(ctx);
    const usage = createUsageResource(ctx);
    const usageLimits = createUsageLimitsResource(ctx);
    const billing = createBillingResource(ctx);
    const entitlements = createEntitlementsResource({
        ctx,
        me: account.me,
    });
    // Navigation-intent warmers: ensure bootstrap, start the cached read, drop
    // the result. cachedRead dedupes in-flight requests, so the destination
    // page's hook joins this request instead of re-issuing it.
    function warm(read) {
        void ensureBootstrap()
            .then(read)
            .catch(() => { });
    }
    const prefetch = {
        boot: () => {
            void ensureBootstrap().catch(() => { });
        },
        me: () => warm(() => account.me()),
        usage: () => warm(() => usage.snapshot()),
        usageSummary: () => warm(() => usage.snapshot(undefined, { includeEvents: false })),
        apiKeys: () => warm(() => keys.list()),
        subscription: () => warm(() => billing.subscription()),
        billPreview: () => warm(() => billing.getBillPreview()),
        balances: () => warm(() => billing.getBalances()),
    };
    return {
        context: ctx,
        bootstrap: ensureBootstrap,
        setApiKey(key) {
            ctx.apiKey = key;
            // A new credential may well be valid — let recovery fire again.
            ctx.managedRecoveryLatched = false;
        },
        setSessionToken(token) {
            // Same value → nothing changed → full no-op. Not an optimization: hosts
            // legitimately re-assert the current token (render bodies, effects that
            // re-run), and busting + waking on a no-op re-assert turns each one into
            // a fleet-wide refetch burst. The 2026-07-29 stage portal outage was this
            // amplification feeding core's per-IP rate limit.
            if (token === ctx.sessionToken)
                return;
            if (token === null)
                clearOrganizationSelection(ctx);
            ctx.sessionToken = token;
            // A new credential may well be valid — let recovery fire again.
            ctx.managedRecoveryLatched = false;
            ctx.gatewayContextToken = null;
            // A genuinely new identity — never serve another session's reads, and
            // WAKE the surfaces already showing the old one. A token arriving after a
            // 401 (BYO-auth hosts resolve it asynchronously) is the case that
            // matters: nothing else re-runs those reads, so a clear-only bust left
            // the payment gate rendering its signed-out result all session.
            bustReadCacheAndWake(ctx);
        },
        setTokenProvider(provider) {
            // Closures can't be value-compared, so the wake keys on the INSTALL
            // TRANSITION instead: none→provider (the BYO "token source just became
            // available" moment — the late-401 gate fix) and provider→none (sign-out
            // shaped) clear + wake; a DIFFERENT provider→provider is a re-install of
            // a source for the same session and only clears. Waking on re-installs
            // amplified the managed bridge's (then per-render) re-install into a
            // fleet-wide refetch burst (the 2026-07-29 stage portal outage).
            //
            // The SAME function re-asserted is a full no-op: nothing about the
            // credential source changed. (The managed Clerk bridge installs one
            // function in its first render and re-asserts it on mount; that
            // re-assert used to clear the cache right after the authz overlay had
            // issued its `/me`, so the next reader fetched it again.)
            //
            // CONTRACT: any provider change that moves the IDENTITY — including an
            // account switch behind the SAME installed function — must be
            // accompanied by `invalidate()`. The client cannot see inside the
            // closure, so the CALLER signals real replacement. The managed Clerk
            // bridge does this (it watches the resolved user id and invalidates on
            // change); a BYO host swapping accounts owes the same call.
            if (provider === ctx.tokenProvider)
                return;
            const hadProvider = ctx.tokenProvider != null;
            const hasProvider = provider != null;
            ctx.tokenProvider = provider;
            // A new credential may well be valid — let recovery fire again.
            ctx.managedRecoveryLatched = false;
            ctx.gatewayContextToken = null;
            if (hadProvider !== hasProvider) {
                bustReadCacheAndWake(ctx);
            }
            else if (hasProvider) {
                // Re-install: keep the pre-0.23.0 semantics exactly — drop cached
                // reads (cheap, safe) without re-running everything on screen.
                bustReadCache(ctx);
            }
        },
        setOrganizationId(organizationId) {
            // Re-asserting the CURRENT scope is not a rescope. Hosts legitimately
            // do it (a layout seeding the scope on mount, a reconcile that resolves
            // to what is already applied), and clearing the read cache there threw
            // away exactly the reads the next screen was about to join: right after
            // sign-in the portal refetched every dashboard read the moment its
            // shell mounted. Same id AND same selection intent keeps the cache and
            // the minted gateway token; anything else is a real switch.
            const unchanged = organizationId === ctx.organizationId &&
                ctx.organizationSelection === organizationId;
            ctx.organizationId = organizationId;
            ctx.organizationSelection = organizationId;
            ctx.organizationSelectionRestored = false;
            // Self-persist (W9.1b): the next reload restores this org via
            // readPersistedOrganizationSelection at client creation. Best-effort/SSR-safe.
            persistOrganizationId(organizationId);
            if (unchanged)
                return;
            ctx.gatewayContextToken = null;
            // Rescoping changes what every /me read returns. Clear only, NO wake:
            // org-scoped hooks carry `organizationId` in their deps (useReadScope),
            // so the switch already refetches them — waking as well would issue every
            // read twice per switch.
            bustReadCache(ctx);
            for (const listener of ctx.organizationListeners)
                listener();
        },
        getOrganizationId() {
            return ctx.organizationId;
        },
        organizationScope: {
            subscribe(listener) {
                ctx.organizationListeners.add(listener);
                return () => ctx.organizationListeners.delete(listener);
            },
        },
        setOnUnauthorized(handler) {
            ctx.onUnauthorizedManaged = handler ?? undefined;
        },
        invalidate() {
            // Bust the read cache AND the gateway context token: an out-of-band state
            // change (e.g. a Stripe webhook landing during checkout reconciliation)
            // can move both the subscriber detail and what the edge grants.
            bustEntitlementCaches(ctx);
            bootstrapRevision += 1;
            cached = null;
            inflight = null;
        },
        rateLimit: {
            get: () => ctx.lastRateLimit,
            subscribe(listener) {
                ctx.rateLimitListeners.add(listener);
                return () => ctx.rateLimitListeners.delete(listener);
            },
        },
        limitState: {
            get: () => ctx.lastLimitDeny,
            subscribe(listener) {
                ctx.limitDenyListeners.add(listener);
                return () => ctx.limitDenyListeners.delete(listener);
            },
        },
        readCache: {
            subscribe(listener) {
                ctx.readCacheListeners.add(listener);
                return () => ctx.readCacheListeners.delete(listener);
            },
        },
        business: createBusinessResource(ensureBootstrap),
        auth: createAuthResource(ctx),
        keys,
        usage,
        usageLimits,
        billing,
        plans: createPlansResource(ctx, ensureBootstrap),
        me: account.me,
        acceptLegal: account.acceptLegal,
        organizations: account.organizations,
        team: account.team,
        rbac: account.rbac,
        notifications: account.notifications,
        auditLogs: account.auditLogs,
        entitlements,
        prefetch,
        route: createRouteResource(ctx),
        resources: (name) => createResourcesResource(ctx, name),
        integration: (id) => createManagedIntegration(ctx, id),
        core: (req) => coreFetch(ctx, req),
    };
}
