import { permissionSatisfies } from "../permissions.js";
export const MOCK_BUSINESS_ID = "bus_acme_demo";
export const MOCK_ENVIRONMENT_ID = "env_mock_local";
export const mockUser = {
    id: "user_acme_demo",
    firstName: "Avery",
    lastName: "Morgan",
    fullName: "Avery Morgan",
    email: "avery@acme.demo",
    imageUrl: null,
    primaryEmailAddress: { emailAddress: "avery@acme.demo" },
};
export const mockPlans = [
    {
        id: "cp_free_2026_01",
        key: "free",
        name: "Free",
        description: "Explore Acme Demo with a starter quota.",
        floor: true,
        canCharge: false,
        fundable: false,
        billsUsage: false,
        trialDays: 0,
        recurring_fee_cents: 0,
        currency: "USD",
        meters: [{ dimension: "requests", kind: "event_count" }],
        limits: [
            {
                dimension: "requests",
                window: { type: "named", name: "month" },
                capacity: 100,
            },
        ],
        planDetails: ["100 requests included", "Community support"],
        resource_limits: { projects: 1 },
    },
    {
        id: "cp_pro_2026_01",
        key: "pro",
        name: "Pro",
        description: "Production-ready usage with monthly included requests.",
        floor: false,
        canCharge: true,
        fundable: true,
        billsUsage: true,
        trialDays: 14,
        trialUsage: "capped",
        recurring_fee_cents: 2900,
        currency: "USD",
        meters: [
            { dimension: "requests", kind: "event_count" },
            { dimension: "tokens", kind: "linear" },
        ],
        limits: [
            {
                dimension: "requests",
                window: { type: "named", name: "month" },
                capacity: 5000,
            },
            {
                dimension: "tokens",
                window: { type: "named", name: "month" },
                capacity: 100000,
            },
        ],
        planDetails: ["5,000 requests included", "100,000 tokens included"],
        resource_limits: { projects: 10 },
        pricingDisplay: {
            usageUnit: { kind: "usd" },
            families: [
                {
                    key: "tokens_pricing",
                    meterKey: "tokens",
                    pricing: "catalog",
                    timing: "billing_period",
                    rules: [
                        {
                            key: "token",
                            measurementKey: "tokens",
                            kind: "perUnit",
                            amount: { num: "3", den: "1000000", decimal: "0.000003" },
                        },
                    ],
                },
            ],
        },
        funding: {
            included: [
                { unit: { kind: "usd" }, amount: "50", cadence: "membership_period" },
            ],
            topUps: [
                {
                    key: "add_25",
                    priceCents: 2500,
                    grant: { unit: { kind: "usd" }, amount: "25" },
                },
            ],
        },
    },
];
/** A representative slice of the team permission vocabulary — what team
 *  roles draw from in mock mode. */
export const MOCK_TEAM_VOCABULARY = [
    "apikey:create",
    "apikey:read",
    "apikey:revoke",
    "apikey:rotate",
    "audit_log:read",
    "change_set:apply",
    "change_set:approve",
    "change_set:cancel",
    "change_set:propose",
    "change_set:read",
    "change_set:rollback",
    "invoice:download",
    "invoice:pay",
    "invoice:read",
    "notification:manage",
    "notification:read",
    "service_account:create",
    "service_account:read",
    "service_account:revoke",
    "service_account:rotate",
    "service_account:update",
    "subscription:cancel",
    "subscription:change_plan",
    "subscription:read",
    "subscription:restore",
    "team:assign_product_role",
    "team:change_role",
    "team:invite",
    "team:manage_rbac",
    "team:read",
    "team:remove_member",
    "usage:export",
    "usage:read",
    "usage_limit:create",
    "usage_limit:delete",
    "usage_limit:read",
    "usage_limit:update",
];
/** Section titles for the mock team permission catalog. */
export const MOCK_TEAM_PERMISSION_TITLES = {
    apikey: "API keys",
    audit_log: "Audit log",
    invoice: "Billing & invoices",
    subscription: "Subscription & plan",
    team: "Team",
    usage: "Usage",
    service_account: "Service accounts",
    change_set: "Change proposals",
    notification: "Notifications",
    usage_limit: "Usage limits",
};
const MOCK_ADMIN_PERMISSIONS = MOCK_TEAM_VOCABULARY.filter((p) => ![
    "subscription:cancel",
    "team:remove_member",
    "usage_limit:delete",
].includes(p));
const MOCK_MEMBER_PERMISSIONS = MOCK_TEAM_VOCABULARY.filter((p) => p.endsWith(":read") &&
    !["service_account:read", "change_set:read"].includes(p));
export const mockTeam = {
    ok: true,
    members: [
        {
            staleRoleKeys: [],
            id: "mem_avery",
            userExternalId: "user_acme_demo",
            email: "avery@acme.demo",
            name: "Avery Morgan",
            role: "OWNER",
            teamRole: "owner",
            businessRoleKeys: ["admin"],
            createdAt: "2026-07-01T10:00:00.000Z",
        },
        {
            staleRoleKeys: [],
            id: "mem_jordan",
            userExternalId: "user_jordan",
            email: "jordan@acme.demo",
            name: "Jordan Lee",
            role: "ADMIN",
            teamRole: "admin",
            businessRoleKeys: ["editor"],
            createdAt: "2026-07-08T12:00:00.000Z",
        },
        {
            staleRoleKeys: [],
            // A seat with NO name and NO email — real rosters have these (an invite
            // the person hasn't completed, a provider projecting no profile). The
            // panel must label it legibly ("Member b553f029…"), never render the
            // naked external id.
            id: "mem_ghost",
            userExternalId: "b553f029-80a5-4da2-93a8-51d73a0296a6",
            role: "VIEWER",
            teamRole: "member",
            businessRoleKeys: [],
            createdAt: "2026-07-20T09:00:00.000Z",
        },
    ],
    availableRoles: [
        { roleKey: "admin", name: "Admin" },
        { roleKey: "editor", name: "Editor" },
        { roleKey: "viewer", name: "Viewer" },
    ],
};
export function createMockState() {
    return {
        legalRequired: false,
        nextKey: 3,
        keys: [
            {
                id: "key_mock_1",
                keyPrefix: "fsk_mock_acme_8f3d",
                label: "portal",
                status: "ACTIVE",
                createdAt: "2026-07-01T10:00:00.000Z",
                lastUsedAt: "2026-07-15T18:22:00.000Z",
                revokedAt: null,
                kind: "PERSONAL",
                memberId: "mem_avery",
                serviceAccountId: null,
                serviceAccountName: null,
                createdBy: "user_acme_demo",
            },
            {
                id: "key_mock_2",
                keyPrefix: "fsk_mock_acme_4bd1",
                label: "ci-pipeline",
                status: "ACTIVE",
                createdAt: "2026-07-10T16:30:00.000Z",
                lastUsedAt: null,
                revokedAt: null,
                kind: "SERVICE",
                memberId: null,
                serviceAccountId: "svc_ci",
                serviceAccountName: "CI pipeline",
                createdBy: "user_acme_demo",
            },
        ],
        serviceAccounts: [
            {
                id: "svc_ci",
                name: "CI pipeline",
                state: "ACTIVE",
                requestedPermissions: ["*"],
                grantedPermissions: ["*"],
                createdBy: "user_acme_demo",
                approvedBy: null,
                createdAt: "2026-07-10T16:30:00.000Z",
                activatedAt: "2026-07-10T16:30:00.000Z",
                revokedAt: null,
                usageLimits: [],
                credentialApprovals: [],
            },
        ],
        subscription: {
            subscriptionId: "sub_acme_demo",
            cancellable: true,
            // FS-WIRE: mock the server envelope field exactly; SDK maps it to businessId.
            businessId: MOCK_BUSINESS_ID,
            lifecycle: "ACTIVE",
            paymentHealth: "ok",
            plan: {
                id: "cp_pro_2026_01",
                planKey: "pro",
                displayName: "Pro",
                hasBillingPeriod: true,
            },
            compiledPlanId: "cp_pro_2026_01",
            currentPeriodStart: "2026-07-01T00:00:00.000Z",
            currentPeriodEnd: "2026-08-01T00:00:00.000Z",
            cancelAtPeriodEnd: false,
            trialEndsAt: null,
            canceledAt: null,
            scheduledTransition: null,
            canManageBilling: true,
        },
        notificationPreferences: {
            master: false,
            categories: {
                usage: true,
            },
        },
        mePermissions: ["*"],
        meRoles: ["OWNER"],
        billPreviewDisclosure: "transparent",
        teamCaller: {
            userExternalId: mockUser.id,
            email: mockUser.email,
        },
        teamMembers: structuredClone(mockTeam.members),
        teamInvitations: [
            {
                id: "inv_mock_pending",
                email: "sam@acme.demo",
                role: "VIEWER",
                teamRole: "member",
                businessRoleKeys: [],
                status: "pending",
                invitedByExternalId: mockUser.id,
                expiresAt: "2026-07-31T00:00:00.000Z",
                createdAt: "2026-07-24T00:00:00.000Z",
                token: "fst_invite_pending_mock",
            },
        ],
        teamOrganizationOwnerIds: [],
        rbacSettings: { enabled: true, defaultRoleKey: "viewer" },
        teamProductRoles: {
            admin: ["*"],
            editor: ["projects:read", "projects:write"],
            viewer: ["projects:read"],
        },
        nextTeamId: 1,
        mandatoryChangeControl: false,
        usageLimits: [],
        nextUsageLimitId: 1,
        teamRoles: [
            {
                key: "admin",
                name: "Admin",
                kind: "builtin",
                permissions: [...MOCK_ADMIN_PERMISSIONS],
                defaultPermissions: [...MOCK_ADMIN_PERMISSIONS],
            },
            {
                key: "member",
                name: "Member",
                kind: "builtin",
                permissions: [...MOCK_MEMBER_PERMISSIONS],
                defaultPermissions: [...MOCK_MEMBER_PERMISSIONS],
            },
            {
                key: "billing_manager",
                name: "Billing manager",
                kind: "custom",
                permissions: [
                    ...MOCK_MEMBER_PERMISSIONS,
                    "invoice:download",
                    "invoice:pay",
                ].sort(),
            },
        ],
    };
}
export const mockState = createMockState();
export function resetMockState() {
    Object.assign(mockState, createMockState());
}
// ── Bill preview (`GET /me/bill-preview`) ────────────────────────────────────
// Core's wire body, verbatim shape: nanodollar amounts are decimal STRINGS.
/** Transparent disclosure: windows + rated / funded / receivable totals +
 *  nanodollar allowance balances. */
export const mockBillPreviewTransparent = {
    currency: "usd",
    disclosure: "transparent",
    recurringFeeCents: 2900,
    hasBillingPeriod: true,
    topUpsAvailable: true,
    windows: [
        {
            windowId: "win_2026_07_a",
            windowStart: "2026-07-01T00:00:00.000Z",
            windowEnd: "2026-07-16T00:00:00.000Z",
            chargeCount: 1830,
            ratedNanos: "12450000000",
        },
        {
            windowId: "win_2026_07_b",
            windowStart: "2026-07-16T00:00:00.000Z",
            windowEnd: "2026-08-01T00:00:00.000Z",
            chargeCount: 402,
            ratedNanos: "3125000000",
        },
    ],
    invoices: [],
    totals: {
        ratedNanos: "15575000000",
        fundedNanos: "15575000000",
        estimatedUnbilledUsageNanos: "0",
    },
    outstandingDebtNanos: "0",
    usageRating: {
        pendingEventCount: 0,
        unratableEventCount: 0,
        oldestUnratedServedAt: null,
    },
    allowances: [
        {
            kind: "included",
            state: "AVAILABLE",
            remainingNanos: "34420000000",
            consumedNanos: "15580000000",
            expiresAt: "2026-08-01T00:00:00.000Z",
        },
    ],
};
/** Opaque disclosure: allowance shape ONLY — no windows, totals, or amounts. */
export const mockBillPreviewOpaque = {
    currency: "usd",
    disclosure: "opaque",
    recurringFeeCents: 2900,
    hasBillingPeriod: true,
    topUpsAvailable: true,
    hasOutstandingDebt: false,
    allowances: [
        {
            kind: "included",
            state: "AVAILABLE",
            expiresAt: "2026-08-01T00:00:00.000Z",
            display: {
                kind: "fraction",
                consumedBasisPoints: 3600,
                remainingBasisPoints: 6400,
            },
        },
        {
            kind: "promo",
            state: "AVAILABLE",
            expiresAt: null,
            display: {
                kind: "fraction",
                consumedBasisPoints: 2500,
                remainingBasisPoints: 7500,
            },
        },
    ],
};
export function mockBillPreview(state = mockState) {
    return state.billPreviewDisclosure === "opaque"
        ? mockBillPreviewOpaque
        : mockBillPreviewTransparent;
}
// Sample legal text served inline, so a local preview shows a real document
// straight away instead of waiting on a host that does not exist.
const mockLegalUrl = (markdown) => `data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`;
const MOCK_TERMS_URL = mockLegalUrl([
    "These sample terms stand in for your own while you preview locally.",
    "",
    "## Using the service",
    "",
    "You may use Acme Demo within the limits of your plan. Keep your API keys secret and tell us if one is exposed.",
    "",
    "## Billing",
    "",
    "Paid plans renew each billing period until cancelled. Usage beyond what your plan includes is charged at the published rates.",
    "",
    "## Ending your account",
    "",
    "You can cancel at any time from your billing settings. Access continues until the end of the period you have paid for.",
].join("\n"));
const MOCK_PRIVACY_URL = mockLegalUrl([
    "This sample policy stands in for your own while you preview locally.",
    "",
    "## What we collect",
    "",
    "Your account details, the API requests you make, and the billing records needed to charge you.",
    "",
    "## How we use it",
    "",
    "To run the service, bill you correctly and keep your account secure. We do not sell personal data.",
    "",
    "## Your choices",
    "",
    "You can download or delete your data for this site from your profile.",
].join("\n"));
export const mockResolve = {
    schemaVersion: 1,
    business: {
        id: MOCK_BUSINESS_ID,
        name: "Acme Demo",
        docsEnabled: true,
        displayName: "Acme Demo",
        description: "A local placeholder business for previewing the portal.",
        featuredCompiledPlanId: "cp_pro_2026_01",
        runtimeHostname: "api.acme-demo.local",
        portalHostname: "portal.acme-demo.local",
        iconUrl: null,
        logoUrl: null,
        // `.invalid` never resolves, so the docs reader reaches its "not
        // published" state at once. A `.local` name waits on a slow lookup.
        docsBaseUrl: "https://docs.acme-demo.invalid",
        legal: {
            documents: {
                terms: {
                    title: "Terms of Service",
                    url: MOCK_TERMS_URL,
                    acceptanceMode: "agree",
                    effectiveDate: "2026-07-01",
                },
                privacy: {
                    title: "Privacy Policy",
                    url: MOCK_PRIVACY_URL,
                    acceptanceMode: "acknowledge",
                    effectiveDate: "2026-07-01",
                },
            },
        },
        meters: [
            { key: "requests", display: "Requests", unit: "req" },
            { key: "tokens", display: "Tokens", unit: "tok" },
        ],
        declaredResources: [
            { name: "projects", display: "Projects", scope: "subscription" },
        ],
    },
    environment: {
        id: MOCK_ENVIRONMENT_ID,
        name: "Mock local",
        slug: "mock-local",
        branch: "feature/api-template-node",
        billingMode: "test",
        customerAuthStrategy: "test-personas",
    },
    plans: mockPlans,
    frontendReleaseHash: "mock-local",
};
export const mockUsage = {
    meterLabels: {},
    summary: { requests: 1842, tokens: 38450, dollars: 1275 },
    items: [
        {
            id: "use_mock_001",
            timestamp: "2026-07-17T16:45:00.000Z",
            operation: "POST /v1/generate",
            apiKeyPrefix: "fsk_mock_acme_8f3d",
            statusCode: 200,
            status: "success",
            type: "api",
            latencyMs: 186,
            dimensions: { requests: 1, tokens: 1240, dollars: 41 },
            customerBillable: true,
            trafficClass: "customer_operation",
            limitProfile: "customer_usage",
        },
        {
            id: "use_mock_002",
            timestamp: "2026-07-17T15:20:00.000Z",
            operation: "GET /v1/projects",
            apiKeyPrefix: "fsk_mock_acme_4bd1",
            statusCode: 200,
            status: "success",
            type: "api",
            latencyMs: 74,
            dimensions: { requests: 1, tokens: 0, dollars: 0 },
            customerBillable: true,
            trafficClass: "customer_operation",
            limitProfile: "customer_usage",
        },
    ],
    billingBasis: "requests",
    exact: true,
    sampledEvents: 1842,
    periodStart: "2026-07-01T00:00:00.000Z",
    periodEnd: "2026-08-01T00:00:00.000Z",
};
function legalConsent(required) {
    return {
        required,
        documents: [
            {
                kind: "terms",
                title: "Terms of Service",
                url: MOCK_TERMS_URL,
                version: "terms-2026-07",
                effectiveDate: "2026-07-01",
                contentHash: "mock-terms-hash",
                acceptanceMode: "agree",
                consentLabel: "I agree to the Acme Demo Terms",
                accepted: !required,
            },
            {
                kind: "privacy",
                title: "Privacy Policy",
                url: MOCK_PRIVACY_URL,
                version: "privacy-2026-07",
                effectiveDate: "2026-07-01",
                contentHash: "mock-privacy-hash",
                acceptanceMode: "acknowledge",
                accepted: !required,
            },
        ],
    };
}
export const mockLegalConsentAccepted = legalConsent(false);
export const mockLegalConsentPrompt = legalConsent(true);
export function mockMe(state = mockState) {
    // Core's `member`: the caller's own seat, by the roster's identity.
    const self = state.teamMembers.find((m) => m.userExternalId === state.teamCaller.userExternalId);
    return {
        authSession: {
            kind: "test-persona",
            personaId: "persona_acme",
            userId: state.teamCaller.userExternalId,
            organizationId: "org_acme",
            displayName: "Acme Demo",
            expiresAt: "2099-01-01T00:00:00.000Z",
        },
        member: self ? { id: self.id, userExternalId: self.userExternalId } : null,
        subscriber: {
            id: "sub_acme_demo",
            status: "ACTIVE",
            planKey: "pro",
            compiledPlanId: "cp_pro_2026_01",
            gatewayReady: true,
            planChoiceAllowed: permissionSatisfies("subscription:change_plan", state.mePermissions),
            displayDims: ["requests", "tokens"],
            dimensions: { requests: 0, tokens: 1 },
            rules: [
                { d: 0, w: 2592000, c: 5000 },
                { d: 1, w: 2592000, c: 100000 },
            ],
            resourceLimits: { projects: 10 },
        },
        availablePlans: mockPlans,
        currentPlan: mockPlans[1],
        // Server-resolved Managed-RBAC claim — state-driven so a test can model a
        // restricted (non-admin) viewer (see `MockState.mePermissions`).
        roles: state.meRoles,
        permissions: state.mePermissions,
        deniedPermissions: [],
        unassignedProductPermissions: [],
        componentAccessPolicies: [],
        legalConsent: state.legalRequired
            ? mockLegalConsentPrompt
            : mockLegalConsentAccepted,
    };
}
export const mockSubscriptionContexts = {
    defaultOrganizationId: "org_acme",
    selectedOrganizationId: "org_acme",
    contexts: [
        {
            organizationId: "org_acme",
            name: "Acme Demo",
            planKey: "pro",
            compiledPlanId: "cp_pro_2026_01",
            status: "ACTIVE",
            role: "OWNER",
        },
    ],
};
export const mockAuditLogs = {
    items: [
        {
            id: "audit_mock_1",
            createdAt: "2026-07-17T16:45:00.000Z",
            action: "api.invoke",
            decision: "ALLOW",
            actorType: "api_key",
            actorName: "portal",
        },
    ],
    nextCursor: null,
};
