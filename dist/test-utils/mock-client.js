// A fully-typed FartherShoreClient double for host test suites. Every resource
// provides empty reads and explicit mutation failures so a component
// tree renders without crashing under `<FartherShoreTestProvider>` even with NO
// overrides. `overrides` deep-merges onto the defaults so a test only has to
// specify the slice it cares about (e.g. `{ keys: { list } }`) — every sibling
// resource/method on the client keeps its default.
//
// CONTRACTS-FREE: this module ships in the published `dist/test-utils` — it
// must never import `@farthershore/contracts` (checked by
// scripts/check-dist-contracts-free.mjs over the whole dist tree).
import { createMockTeamResource, createMockTeamState, } from "../mock/team-roles.js";
import { bustEntitlementCaches } from "../cache.js";
// A plain, mergeable record — excludes functions, arrays, and non-plain
// objects (Map/Date/etc.), which the merge treats as opaque leaves to replace.
function isPlainObject(value) {
    if (typeof value !== "object" || value === null)
        return false;
    if (Array.isArray(value))
        return false;
    if (typeof value === "function")
        return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}
/**
 * Deep-merges `override` onto `base`, the same way
 * {@link createMockFartherShoreClient} applies its overrides. Use it to build
 * your own layered mocks.
 *
 * Nested plain objects merge key by key, so overriding one method
 * (`{ keys: { list } }`) keeps every sibling method from `base`. Functions,
 * arrays, and other non-plain values replace the base value wholesale.
 *
 * @param base - The starting object. It is not mutated.
 * @param override - A deep-partial set of values to apply on top of `base`.
 * @returns A new object with `override` merged onto `base`.
 * @category Testing
 */
export function deepMergeClient(base, override) {
    if (!isPlainObject(base) || !isPlainObject(override)) {
        // A non-plain-object override (a function, array, primitive, or class
        // instance) always wins outright — this is the "replace, don't merge into
        // a function" rule.
        return override ?? base;
    }
    const merged = { ...base };
    for (const key of Object.keys(override)) {
        const overrideValue = override[key];
        const baseValue = base[key];
        merged[key] =
            isPlainObject(baseValue) && isPlainObject(overrideValue)
                ? deepMergeClient(baseValue, overrideValue)
                : overrideValue;
    }
    return merged;
}
function notReady(name) {
    // Intentionally NOT a bare `Error` — a mutation a test didn't override
    // should fail loudly and typed, exactly like a real unhandled SDK failure
    // would, rather than a silent success.
    throw new (class MockNotOverriddenError extends Error {
        constructor() {
            super(`createMockFartherShoreClient(): "${name}" was called but has no default ` +
                `implementation — pass an override, e.g. createMockFartherShoreClient({ ... }).`);
            this.name = "MockNotOverriddenError";
        }
    })();
}
function defaultBootstrap() {
    return {
        schemaVersion: 1,
        business: {
            id: "mock-business",
            slug: "mock-business",
            name: "Mock Business",
            description: null,
            branding: {
                displayName: "Mock Business",
                iconUrl: null,
                logoUrl: null,
                description: null,
            },
            gatewayHost: "mock-business.gateway.test",
            portalHost: "mock-business.portal.test",
            docsBaseUrl: null,
            docsEnabled: true,
            featuredCompiledPlanId: null,
            meters: [],
        },
        environment: null,
        branding: {
            displayName: "Mock Business",
            iconUrl: null,
            logoUrl: null,
            description: null,
        },
        plans: [],
        frontendReleaseHash: null,
        availableModules: [],
        declaredResources: [],
    };
}
function defaultEntitlementSnapshot() {
    return { hasSubscriber: false, resourceLimits: {} };
}
function defaultMe() {
    return Promise.resolve(null);
}
function defaultContext() {
    // A minimal, non-throwing context — real clients resolve `coreUrl` lazily
    // from `window.__FS_CONFIG__`/config; the mock never needs a real network
    // origin, only a stable readable snapshot the hooks/scope code can read
    // synchronously (`fs.context.businessId`, etc.).
    return {
        coreUrl: "https://mock.farthershore.test",
        portalHost: "mock-business.portal.test",
        businessId: "mock-business",
        environmentId: null,
        organizationId: null,
        organizationListeners: new Set(),
        identityVersion: 0,
        readCache: new Map(),
        readCacheListeners: new Set(),
        gatewayUrl: null,
        apiKey: null,
        gatewayContextToken: null,
        gatewayContextTokenInflight: null,
        sessionToken: null,
        browserSessionAuthenticated: false,
        tokenProvider: null,
        fetch: (() => Promise.resolve(new Response(null, { status: 200 }))),
        retry: {
            maxAttempts: 1,
            retryOn: () => false,
            respectRetryAfter: false,
            sleep: () => Promise.resolve(),
        },
        lastRateLimit: null,
        rateLimitListeners: new Set(),
        lastLimitDeny: null,
        limitDenyListeners: new Set(),
        mockMode: false,
    };
}
function defaultRouteResource() {
    return {
        fetch: () => Promise.resolve(new Response(null, { status: 200 })),
        get: () => Promise.resolve(undefined),
        getWithMeta: () => Promise.resolve({
            data: undefined,
            rateLimit: { remaining: null, resetAt: null },
        }),
        post: () => Promise.resolve(undefined),
        put: () => Promise.resolve(undefined),
        patch: () => Promise.resolve(undefined),
        delete: () => Promise.resolve(undefined),
    };
}
function defaultResourcesResource() {
    return {
        list: () => Promise.resolve([]),
        get: (id) => notReady(`resources(...).get(${id})`),
        create: (payload) => notReady(`resources(...).create(${JSON.stringify(payload)})`),
        update: (id) => notReady(`resources(...).update(${id})`),
        delete: () => Promise.resolve(),
        count: () => Promise.resolve({ count: 0, cap: null }),
    };
}
function defaultAccount(teamOptions) {
    const organizations = {
        contexts: () => Promise.resolve({
            contexts: [],
            defaultOrganizationId: "",
            selectedOrganizationId: null,
        }),
    };
    const teamState = createMockTeamState(teamOptions ?? {});
    const team = createMockTeamResource(teamState);
    if (!teamOptions) {
        // Preserve zero-configuration rendering defaults while all mutations use
        // the same fail-closed authority boundary as a seeded mock.
        team.list = async () => ({ ok: true, members: [], availableRoles: [] });
        team.invites.list = async () => [];
        team.roles.list = async () => ({
            catalog: [],
            roles: [],
            caller: {
                ownerTier: false,
                independentOwner: false,
                grantable: [],
                actions: [],
            },
        });
    }
    const rbac = {
        settings: {
            get: async () => structuredClone(teamState.rbacSettings),
            update: async (input) => {
                teamState.rbacSettings = {
                    enabled: input.enabled,
                    ...(input.defaultRoleKey
                        ? { defaultRoleKey: input.defaultRoleKey }
                        : {}),
                };
                return structuredClone(teamState.rbacSettings);
            },
        },
        catalog: () => Promise.resolve([]),
        roles: {
            list: () => Promise.resolve([]),
            create: (input) => notReady(`rbac.roles.create(${JSON.stringify(input)})`),
            update: (roleKey) => notReady(`rbac.roles.update(${roleKey})`),
            remove: () => Promise.resolve(),
        },
        componentPolicies: {
            update: (input) => notReady(`rbac.componentPolicies.update(${JSON.stringify(input)})`),
        },
        accessRequests: {
            create: (input) => notReady(`rbac.accessRequests.create(${JSON.stringify(input)})`),
            list: () => Promise.resolve([]),
            mine: () => Promise.resolve({ requests: [], permissions: [] }),
            resolve: (requestId, action) => notReady(`rbac.accessRequests.resolve(${requestId}, ${action})`),
        },
    };
    const notifications = {
        preferences: () => Promise.resolve({
            master: false,
            categories: {},
        }),
        updatePreferences: (patch) => notReady(`notifications.updatePreferences(${JSON.stringify(patch)})`),
    };
    const auditLogs = {
        list: () => Promise.resolve({ items: [], nextCursor: null }),
    };
    return {
        me: defaultMe,
        acceptLegal: () => Promise.resolve(),
        organizations,
        team,
        rbac,
        notifications,
        auditLogs,
    };
}
function defaultAuth() {
    return {
        getSession: () => Promise.resolve({
            authenticated: false,
            subscriber: null,
            authSession: null,
        }),
        signOut: () => Promise.resolve(),
        setToken: () => { },
        gatewayContextToken: () => Promise.resolve({
            token: "mock-gateway-context-token",
            expiresAt: new Date(0).toISOString(),
        }),
    };
}
function defaultKeys() {
    return {
        list: () => Promise.resolve([]),
        create: (input) => notReady(`keys.create(${JSON.stringify(input)})`),
        revoke: () => Promise.resolve(),
        rotate: (keyId) => notReady(`keys.rotate(${keyId})`),
        serviceAccounts: {
            list: () => Promise.resolve({
                data: [],
                pagination: { limit: 100, offset: 0, hasMore: false },
            }),
            create: (input) => notReady(`keys.serviceAccounts.create(${JSON.stringify(input)})`),
            update: (serviceAccountId, input) => notReady(`keys.serviceAccounts.update(${serviceAccountId}, ${JSON.stringify(input)})`),
            rotate: (serviceAccountId) => notReady(`keys.serviceAccounts.rotate(${serviceAccountId})`),
            revoke: () => Promise.resolve(),
            approvals: {
                list: () => Promise.resolve({
                    data: [],
                    pagination: { limit: 100, offset: 0, hasMore: false },
                }),
                approve: (approvalId, input) => notReady(`keys.serviceAccounts.approvals.approve(${approvalId}, ${JSON.stringify(input)})`),
                deny: (approvalId) => notReady(`keys.serviceAccounts.approvals.deny(${approvalId})`),
            },
        },
    };
}
function defaultUsage() {
    return {
        summary: () => Promise.resolve({}),
        events: () => Promise.resolve([]),
        snapshot: () => Promise.resolve({
            summary: {},
            meterLabels: {},
            events: [],
            billingBasis: "requests",
            exact: true,
            sampledEvents: 0,
            periodStart: null,
            periodEnd: null,
            usagePolicy: null,
        }),
    };
}
function defaultUsageLimits() {
    return {
        list: () => Promise.resolve({
            data: [],
            pagination: { limit: 100, offset: 0, hasMore: false },
        }),
        create: (input) => notReady(`usageLimits.create(${JSON.stringify(input)})`),
        update: (limitId, input) => notReady(`usageLimits.update(${limitId}, ${JSON.stringify(input)})`),
        delete: () => Promise.resolve({ id: "mock-usage-limit", deleted: true }),
    };
}
function defaultBilling() {
    return {
        subscription: () => Promise.resolve(null),
        openBillingPortal: () => Promise.resolve({ url: "https://mock.farthershore.test/billing-portal" }),
        cancelSubscription: () => Promise.resolve({
            subscription: undefined,
            cancelsAt: null,
            raw: null,
        }),
        addFunds: (input) => notReady(`billing.addFunds(${JSON.stringify(input)})`),
        restoreSubscription: () => Promise.resolve({
            subscription: undefined,
            cancelAtPeriodEnd: false,
            raw: null,
        }),
        changePlan: (input) => notReady(`billing.changePlan(${JSON.stringify(input)})`),
        // The empty transparent preview Core serves a caller with no subscription.
        getBillPreview: () => Promise.resolve({
            currency: "usd",
            disclosure: "transparent",
            recurringFeeCents: 0,
            hasBillingPeriod: true,
            topUpsAvailable: false,
            windows: [],
            invoices: [],
            totals: {
                ratedNanos: "0",
                fundedNanos: "0",
                estimatedUnbilledUsageNanos: "0",
            },
            allowances: [],
            outstandingDebtNanos: "0",
            usageRating: {
                pendingEventCount: 0,
                unratableEventCount: 0,
                oldestUnratedServedAt: null,
            },
        }),
        // The empty list Core serves a caller with no subscription.
        getBalances: () => Promise.resolve({ disclosure: "opaque", balances: [] }),
    };
}
function defaultPlans() {
    return {
        list: () => Promise.resolve([]),
        getPlanOffers: () => Promise.resolve([]),
        subscribe: (input) => notReady(`plans.subscribe(${JSON.stringify(input)})`),
        startOnboarding: (input) => notReady(`plans.startOnboarding(${JSON.stringify(input)})`),
    };
}
function defaultEntitlements() {
    return {
        snapshot: () => Promise.resolve(defaultEntitlementSnapshot()),
        resourceLimit: () => Promise.resolve(null),
        resourceLimitUsage: () => Promise.resolve({}),
    };
}
function defaultBusiness() {
    return {
        get: () => Promise.resolve(defaultBootstrap().business),
        resources: () => Promise.resolve([]),
    };
}
function defaultPrefetch() {
    return {
        boot: () => { },
        me: () => { },
        usage: () => { },
        usageSummary: () => { },
        apiKeys: () => { },
        subscription: () => { },
        billPreview: () => { },
        balances: () => { },
    };
}
/** Build the DEFAULT client every `createMockFartherShoreClient()` call starts
 *  from before `overrides` is deep-merged in. Every read defaults to an
 *  empty/falsy value (`[]`, `null`, `false`, `{}`); every mutation a test
 *  didn't explicitly enable fails closed. Team mutations use the same typed
 *  authority errors as the transport; other unimplemented mutations throw
 *  `MockNotOverriddenError`. */
function buildDefaultClient(options) {
    const ctx = defaultContext();
    const account = defaultAccount(options.team);
    return {
        context: ctx,
        bootstrap: () => Promise.resolve(defaultBootstrap()),
        setApiKey: () => { },
        setSessionToken: () => { },
        setTokenProvider: () => { },
        setOrganizationId: (organizationId) => {
            ctx.organizationId = organizationId;
            for (const listener of ctx.organizationListeners)
                listener();
        },
        getOrganizationId: () => ctx.organizationId,
        organizationScope: {
            subscribe(listener) {
                ctx.organizationListeners.add(listener);
                return () => ctx.organizationListeners.delete(listener);
            },
        },
        setOnUnauthorized: () => { },
        // REAL, not a stub: `invalidate()` is observable through the hooks — it
        // wakes every mounted `useAsync`. A no-op here would let a test "pass"
        // against behavior the real client does not have.
        invalidate: () => bustEntitlementCaches(ctx),
        rateLimit: {
            get: () => null,
            subscribe: () => () => { },
        },
        limitState: {
            get: () => null,
            subscribe: () => () => { },
        },
        // REAL, not a stub — see `invalidate` above. `useAsync` subscribes here, so
        // an inert stub would silently disable cache-invalidation refetch for every
        // hook rendered against a mock client.
        readCache: {
            subscribe(listener) {
                ctx.readCacheListeners.add(listener);
                return () => ctx.readCacheListeners.delete(listener);
            },
        },
        business: defaultBusiness(),
        auth: defaultAuth(),
        keys: defaultKeys(),
        usage: defaultUsage(),
        usageLimits: defaultUsageLimits(),
        billing: defaultBilling(),
        plans: defaultPlans(),
        me: defaultMe,
        acceptLegal: account.acceptLegal,
        organizations: account.organizations,
        team: account.team,
        rbac: account.rbac,
        notifications: account.notifications,
        auditLogs: account.auditLogs,
        entitlements: defaultEntitlements(),
        prefetch: defaultPrefetch(),
        route: defaultRouteResource(),
        resources: () => defaultResourcesResource(),
        integration: () => ({
            fetch: () => Promise.resolve(new Response(null, { status: 200 })),
            transport: () => Promise.resolve(new Response(null, { status: 200 })),
            url: () => "http://localhost/_fs/secure/mock",
        }),
        core: () => notReady("core(...)"),
    };
}
/**
 * Builds a fully typed {@link FartherShoreClient} test double. Every read
 * returns empty data by default, so a component tree renders under
 * `<FartherShoreTestProvider>` with no overrides at all.
 *
 * `overrides` deep-merges onto the defaults: a nested object (a resource)
 * merges key by key, so overriding one method keeps every sibling method's
 * default, and a function value always replaces wholesale. A write you have
 * not overridden throws, so an unexpected mutation fails your test loudly.
 *
 * @param overrides - The parts of the client to replace, e.g.
 *   `{ keys: { list } }`.
 * @param options - Extra mock state, such as a seeded team.
 * @returns A complete `FartherShoreClient` you can pass to
 *   `FartherShoreTestProvider`.
 * @category Testing
 * @example
 * ```ts
 * import { createMockFartherShoreClient } from "@farthershore/farthershore-js/test-utils";
 *
 * const client = createMockFartherShoreClient({
 *   keys: { list: async () => [] },
 * });
 *
 * const keys = await client.keys.list(); // [] from the override
 * const usage = await client.usage.summary(); // default empty read
 * // In a component test, wrap the tree in FartherShoreTestProvider
 * // and pass it this client.
 * ```
 */
export function createMockFartherShoreClient(overrides = {}, options = {}) {
    return deepMergeClient(buildDefaultClient(options), overrides);
}
