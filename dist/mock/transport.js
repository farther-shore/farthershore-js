import { handleMockTeamRequest } from "./team-roles.js";
import { MOCK_BUSINESS_ID, MOCK_TEAM_VOCABULARY, mockAuditLogs, mockBillPreview, mockMe, mockResolve, mockState, mockSubscriptionContexts, mockUsage, mockUser, } from "./fixtures.js";
function json(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
    });
}
async function readJson(init) {
    if (!init?.body)
        return {};
    if (typeof init.body === "string") {
        try {
            const body = JSON.parse(init.body);
            return typeof body === "object" && body !== null && !Array.isArray(body)
                ? body
                : {};
        }
        catch {
            return {};
        }
    }
    return {};
}
function warn(method, path) {
    console.warn(`[farthershore mock] Unmatched ${method} ${path}`);
}
function normalizePath(pathname) {
    // The template's vite dev server reaches core through a `/__core` proxy
    // prefix; strip it so mock routes match both direct and proxied shapes.
    const withoutProxyPrefix = pathname.startsWith("/__core/")
        ? pathname.slice("/__core".length)
        : pathname;
    return withoutProxyPrefix.replace(/\/+$/, "") || "/";
}
function businessMeSuffix(path) {
    const prefix = `/portal/businesses/${encodeURIComponent(MOCK_BUSINESS_ID)}/me`;
    if (path === prefix)
        return "";
    return path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : null;
}
function activeKeys() {
    return mockState.keys;
}
function createServiceAccount(body) {
    const name = typeof body.name === "string" && body.name.trim().length > 0
        ? body.name.trim()
        : "Service account";
    const requestedPermissions = Array.isArray(body.requestedPermissions)
        ? body.requestedPermissions.filter((permission) => typeof permission === "string")
        : [];
    const key = createKey({
        kind: "SERVICE",
        label: name,
        serviceAccountName: name,
    });
    const account = {
        id: key.serviceAccountId,
        name,
        state: "ACTIVE",
        requestedPermissions,
        grantedPermissions: requestedPermissions,
        createdBy: "user_acme_demo",
        approvedBy: null,
        createdAt: key.createdAt,
        activatedAt: key.createdAt,
        revokedAt: null,
        usageLimits: [],
        credentialApprovals: [],
    };
    mockState.serviceAccounts.unshift(account);
    return {
        status: "ACTIVE",
        serviceAccountId: account.id,
        apiKeyId: key.id,
        keyPrefix: key.keyPrefix,
        plaintext: key.plaintext,
        requestedPermissions,
        grantedPermissions: requestedPermissions,
    };
}
/** What a member may ask for. Notification settings are never requestable. */
const MOCK_REQUESTABLE_PERMISSIONS = [
    ...MOCK_TEAM_VOCABULARY.filter((name) => !name.startsWith("notification:")),
    "projects:read",
    "projects:write",
];
function createKey(body = {}) {
    const id = `key_mock_${mockState.nextKey}`;
    const suffix = String(mockState.nextKey).padStart(4, "0");
    mockState.nextKey += 1;
    const label = body.label;
    const kind = body.kind === "SERVICE" ? "SERVICE" : "PERSONAL";
    // SERVICE — attach to the named account (create it) or an existing id;
    // PERSONAL — bind to the target member (D2a) or the caller's own membership.
    const serviceAccountId = kind === "SERVICE"
        ? typeof body.serviceAccountId === "string"
            ? body.serviceAccountId
            : `svc_mock_${suffix}`
        : null;
    const serviceAccountName = kind === "SERVICE"
        ? typeof body.serviceAccountName === "string" &&
            body.serviceAccountName.length > 0
            ? body.serviceAccountName
            : typeof label === "string" && label.length > 0
                ? label
                : "Service account"
        : null;
    const memberId = kind === "PERSONAL"
        ? typeof body.memberId === "string"
            ? body.memberId
            : "mem_avery"
        : null;
    const key = {
        id,
        keyPrefix: `fsk_mock_acme_${suffix}`,
        label: typeof label === "string" && label.length > 0 ? label : "portal",
        status: "ACTIVE",
        createdAt: "2026-07-17T17:00:00.000Z",
        lastUsedAt: null,
        revokedAt: null,
        kind,
        memberId,
        serviceAccountId,
        serviceAccountName,
        createdBy: "user_acme_demo",
        plaintext: `fsk_mock_acme_${suffix}_mock_secret`,
    };
    mockState.keys.unshift(key);
    return key;
}
/**
 * Project a stored mock key onto the REAL create/rotate RESPONSE shape — which
 * is NOT the list-row shape. Core's create (`create-api-key.ts`) and rotate
 * (`routes/portal-customer/api-keys.ts`) return the subject binding + provenance
 * (`kind`/`memberId`/`serviceAccountId`/`serviceAccountName`/`createdBy`) plus
 * the raw secret, and DELIBERATELY omit the list-only `lastUsedAt`/`revokedAt`.
 * Mirroring it exactly keeps the mock faithful — a previous superset (returning
 * the full list row) masked the bug where the server omitted `kind`, letting the
 * SDK's `CreatedApiKey.kind` be `undefined` at a non-null type.
 */
function createdKeyResponse(key) {
    return {
        id: key.id,
        businessId: MOCK_BUSINESS_ID,
        subscriptionId: "sub_acme_demo",
        subscriberId: "sub_acme_demo",
        compiledPlanId: "cp_pro_2026_01",
        keyPrefix: key.keyPrefix,
        label: key.label,
        status: key.status,
        createdAt: key.createdAt,
        plaintext: key.plaintext,
        rawKey: key.plaintext,
        createdBy: key.createdBy,
        kind: key.kind,
        memberId: key.memberId,
        serviceAccountId: key.serviceAccountId,
        serviceAccountName: key.serviceAccountName,
    };
}
function revokeKey(id) {
    const key = mockState.keys.find((candidate) => candidate.id === id);
    if (!key)
        return;
    key.status = "REVOKED";
    key.revokedAt = "2026-07-17T17:05:00.000Z";
}
function rotateKey(id) {
    // Rotation preserves the rotated key's kind + binding (a SERVICE key's
    // account identity survives rotation; a PERSONAL key stays bound to its
    // member). Mirror the source key so the mock reflects that invariant.
    const source = mockState.keys.find((candidate) => candidate.id === id);
    revokeKey(id);
    return createKey({
        label: source?.label ?? "rotated",
        kind: source?.kind ?? "PERSONAL",
        memberId: source?.memberId ?? undefined,
        serviceAccountId: source?.serviceAccountId ?? undefined,
        serviceAccountName: source?.serviceAccountName ?? undefined,
    });
}
function withSubscription(update) {
    mockState.subscription = { ...mockState.subscription, ...update };
    return mockState.subscription;
}
function emptyGetEnvelope(path) {
    if (path.endsWith("/api-keys"))
        return [];
    if (path.endsWith("/service-accounts"))
        return { data: [], pagination: { limit: 100, offset: 0, hasMore: false } };
    if (path.endsWith("/service-account-approvals"))
        return { data: [], pagination: { limit: 100, offset: 0, hasMore: false } };
    if (path.endsWith("/usage"))
        return {
            summary: {},
            items: [],
            meterLabels: {},
            billingBasis: "requests",
            exact: true,
            sampledEvents: 0,
            periodStart: null,
            periodEnd: null,
        };
    if (path.endsWith("/subscription-contexts")) {
        return {
            contexts: [],
            defaultOrganizationId: "",
            selectedOrganizationId: null,
        };
    }
    if (path.endsWith("/team"))
        return { ok: true, members: [] };
    if (path.endsWith("/audit-logs"))
        return { items: [], nextCursor: null };
    if (path.endsWith("/notification-preferences")) {
        return { master: {}, categories: {} };
    }
    if (path.endsWith("/rbac/catalog"))
        return { entries: [] };
    if (path.endsWith("/rbac/roles"))
        return { roles: [] };
    if (path.endsWith("/team/invites"))
        return { invitations: [] };
    if (path.endsWith("/usage-limits"))
        return { data: [], pagination: { limit: 100, offset: 0, hasMore: false } };
    // No data-deletion request has been made.
    if (path.endsWith("/data-erasure"))
        return null;
    return {};
}
/** Usage limits kept in the preview's memory, in the live response shapes,
 *  so a created limit shows in the list and can be edited and removed. */
function handleMockUsageLimits(method, suffix, body) {
    const one = /^\/usage-limits\/([^/]+)$/.exec(suffix);
    if (suffix !== "/usage-limits" && !one)
        return null;
    const now = new Date().toISOString();
    if (!one && method === "GET") {
        return json({
            data: mockState.usageLimits,
            pagination: {
                limit: 100,
                offset: 0,
                hasMore: false,
            },
        });
    }
    if (!one && method === "POST") {
        const quantity = String(body.quantity ?? "");
        const value = typeof body.limitCents === "number"
            ? { limitCents: body.limitCents }
            : { limitUnits: Number(body.limitUnits ?? 0) };
        const created = {
            id: `ul_mock_${mockState.nextUsageLimitId++}`,
            scope: body.scope,
            ...(body.subjectId ? { subjectId: body.subjectId } : {}),
            ...value,
            quantity,
            quantityDisplayKey: quantity,
            quantityLabel: quantity
                ? quantity.charAt(0).toUpperCase() + quantity.slice(1)
                : quantity,
            mode: body.mode === "NOTIFY" ? "NOTIFY" : "BLOCK",
            ...(body.mode === "NOTIFY"
                ? { notifyAtPct: Number(body.notifyAtPct ?? 80) }
                : {}),
            period: "BILLING_PERIOD",
            ceiling: value,
            createdBy: "user_acme_demo",
            createdAt: now,
            updatedAt: now,
        };
        mockState.usageLimits = [...mockState.usageLimits, created];
        return json(created, 201);
    }
    if (!one)
        return null;
    const id = decodeURIComponent(one[1]);
    const existing = mockState.usageLimits.find((limit) => limit.id === id);
    if (!existing) {
        return json({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
    }
    if (method === "DELETE") {
        mockState.usageLimits = mockState.usageLimits.filter((l) => l.id !== id);
        return new Response(null, { status: 204 });
    }
    if (method === "PUT" || method === "PATCH") {
        const value = typeof body.limitCents === "number"
            ? { limitCents: body.limitCents }
            : typeof body.limitUnits === "number"
                ? { limitUnits: body.limitUnits }
                : null;
        const updated = {
            ...existing,
            ...(value ? { ...value, ceiling: value } : {}),
            ...(typeof body.notifyAtPct === "number"
                ? { notifyAtPct: body.notifyAtPct }
                : {}),
            updatedAt: now,
        };
        mockState.usageLimits = mockState.usageLimits.map((l) => l.id === id ? updated : l);
        return json(updated);
    }
    return null;
}
async function handleMeEndpoint(method, suffix, init) {
    const team = await handleMockTeamRequest(mockState, method, suffix, await readJson(init));
    if (team)
        return team;
    const limits = handleMockUsageLimits(method, suffix, await readJson(init));
    if (limits)
        return limits;
    if (method === "GET" && suffix === "")
        return json(mockMe());
    if (method === "GET" && suffix === "/balance") {
        // The Pro plan includes $50 of usage a period; this period has used part.
        return json({
            disclosure: "transparent",
            balances: [
                {
                    unit: {
                        key: "usd",
                        kind: "money",
                        code: "USD",
                        displayName: "US dollars",
                    },
                    available: "34.42",
                    granted: "50",
                    revoked: "0",
                    consumed: "15.58",
                    exhausted: false,
                    source: "live",
                    asOf: "2026-07-17T09:45:00.000Z",
                },
            ],
        });
    }
    if (method === "GET" && suffix === "/resource-limit-usage")
        return json({
            api_keys: {
                current: activeKeys().filter((key) => key.status === "ACTIVE").length,
                limit: 10,
            },
        });
    if (method === "GET" && suffix === "/usage")
        return json(mockUsage);
    if (method === "GET" && suffix === "/bill-preview") {
        return json(mockBillPreview());
    }
    if (method === "GET" && suffix === "/api-keys")
        return json(activeKeys());
    if (method === "POST" && suffix === "/api-keys") {
        const body = await readJson(init);
        return json(createdKeyResponse(createKey(body)), 201);
    }
    if (method === "GET" && suffix === "/service-accounts") {
        return json({
            data: mockState.serviceAccounts,
            pagination: {
                limit: 100,
                offset: 0,
                hasMore: false,
            },
        });
    }
    if (method === "POST" && suffix === "/service-accounts") {
        const body = await readJson(init);
        if (!Array.isArray(body.requestedPermissions) ||
            body.requestedPermissions.length === 0) {
            return json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "At least one permission is required",
                },
            }, 400);
        }
        return json(createServiceAccount(body), 201);
    }
    if (method === "GET" && suffix === "/service-account-approvals") {
        return json({
            data: [],
            pagination: { limit: 100, offset: 0, hasMore: false },
        });
    }
    const serviceRotateMatch = suffix.match(/^\/service-accounts\/([^/]+)\/rotate$/);
    if (method === "POST" && serviceRotateMatch) {
        const serviceAccountId = decodeURIComponent(serviceRotateMatch[1]);
        const existingKey = mockState.keys.find((key) => key.serviceAccountId === serviceAccountId && key.status === "ACTIVE");
        const key = existingKey
            ? rotateKey(existingKey.id)
            : createKey({ kind: "SERVICE", serviceAccountId });
        return json({
            status: "ACTIVE",
            serviceAccountId,
            revokedKeyId: existingKey?.id ?? "",
            apiKeyId: key.id,
            plaintext: key.plaintext,
            grantedPermissions: mockState.serviceAccounts.find((account) => account.id === serviceAccountId)?.grantedPermissions ?? [],
        }, 201);
    }
    const serviceRevokeMatch = suffix.match(/^\/service-accounts\/([^/]+)\/revoke$/);
    if (method === "POST" && serviceRevokeMatch) {
        const serviceAccountId = decodeURIComponent(serviceRevokeMatch[1]);
        for (const key of mockState.keys) {
            if (key.serviceAccountId === serviceAccountId)
                revokeKey(key.id);
        }
        const account = mockState.serviceAccounts.find((candidate) => candidate.id === serviceAccountId);
        if (account)
            account.revokedAt = "2026-07-17T17:05:00.000Z";
        return new Response(null, { status: 204 });
    }
    const revokeMatch = suffix.match(/^\/api-keys\/([^/]+)$/);
    if (method === "DELETE" && revokeMatch) {
        revokeKey(decodeURIComponent(revokeMatch[1]));
        return new Response(null, { status: 204 });
    }
    const rotateMatch = suffix.match(/^\/api-keys\/([^/]+)\/rotate$/);
    if (method === "POST" && rotateMatch) {
        return json(createdKeyResponse(rotateKey(decodeURIComponent(rotateMatch[1]))), 201);
    }
    if (method === "GET" && suffix === "/subscription") {
        return json(mockState.subscription);
    }
    if (method === "POST" && suffix === "/billing-portal-session") {
        return json({ url: "https://billing.acme-demo.local/session/mock" });
    }
    if (method === "POST" && suffix === "/cancel") {
        const subscription = withSubscription({
            cancelAtPeriodEnd: true,
            scheduledTransition: {
                compiledPlanId: null,
                effectiveAt: "2026-08-01T00:00:00.000Z",
                kind: "CANCEL",
            },
        });
        return json({ subscription });
    }
    if (method === "POST" && suffix === "/restore") {
        const subscription = withSubscription({
            cancelAtPeriodEnd: false,
            scheduledTransition: null,
        });
        return json({ subscription });
    }
    if (method === "POST" && suffix === "/change-plan") {
        const body = await readJson(init);
        const compiledPlanId = typeof body.compiledPlanId === "string"
            ? body.compiledPlanId
            : "cp_pro_2026_01";
        const subscription = withSubscription({
            compiledPlanId,
            plan: {
                id: compiledPlanId,
                planKey: compiledPlanId.includes("free") ? "free" : "pro",
                displayName: compiledPlanId.includes("free") ? "Free" : "Pro",
                hasBillingPeriod: !compiledPlanId.includes("free"),
            },
        });
        return json({ subscription });
    }
    if (method === "POST" && suffix === "/checkout-session") {
        const body = await readJson(init);
        if (String(body.compiledPlanId ?? "").includes("free")) {
            const subscription = withSubscription({
                compiledPlanId: "cp_free_2026_01",
                plan: {
                    id: "cp_free_2026_01",
                    planKey: "free",
                    displayName: "Free",
                    hasBillingPeriod: false,
                },
            });
            return json({
                subscriber: {
                    id: "sub_acme_demo",
                    // FS-WIRE: mock the server envelope field exactly; SDK maps it to businessId.
                    businessId: MOCK_BUSINESS_ID,
                    status: "ACTIVE",
                },
                subscription,
                autoApiKey: "fsk_mock_acme_auto_mock_secret",
            });
        }
        return json({
            url: "https://checkout.acme-demo.local/session/mock",
            checkoutAttemptId: "chk_mock_1",
        });
    }
    if (method === "GET" && suffix === "/plan-offers") {
        return json(mockResolve.plans.map((plan) => ({
            compiledPlanId: plan.id,
            plan,
            offerFingerprint: `mock-${plan.id}`,
        })));
    }
    if (method === "POST" && suffix === "/gateway-token") {
        return json({
            data: {
                token: "fsc_mock_context",
                expiresAt: "2026-07-18T00:00:00.000Z",
            },
        });
    }
    if (method === "POST" && suffix === "/legal/accept") {
        mockState.legalRequired = false;
        return new Response(null, { status: 204 });
    }
    if (method === "GET" && suffix === "/subscription-contexts") {
        return json(mockSubscriptionContexts);
    }
    if (method === "GET" && suffix === "/rbac/settings") {
        return json(mockState.rbacSettings);
    }
    if (method === "PUT" && suffix === "/rbac/settings") {
        const input = await readJson(init);
        mockState.rbacSettings = {
            enabled: input.enabled === true,
            ...(input.defaultRoleKey
                ? { defaultRoleKey: String(input.defaultRoleKey) }
                : {}),
        };
        return json(mockState.rbacSettings);
    }
    if (method === "GET" && suffix === "/rbac/catalog") {
        return json({
            entries: [
                {
                    subject: "projects",
                    title: "Projects",
                    permissions: ["projects:read", "projects:write"],
                },
            ],
        });
    }
    if (method === "GET" && suffix === "/rbac/roles") {
        return json({
            roles: [
                { roleKey: "admin", name: "Admin", permissions: ["*"] },
                {
                    roleKey: "editor",
                    name: "Editor",
                    permissions: ["projects:read", "projects:write"],
                },
                { roleKey: "viewer", name: "Viewer", permissions: ["projects:read"] },
            ],
        });
    }
    if (method === "POST" && suffix === "/rbac/roles")
        return json(await readJson(init));
    const roleMatch = /^\/rbac\/roles\/([^/]+)$/.exec(suffix);
    if (method === "PATCH" && roleMatch) {
        const roleKey = decodeURIComponent(roleMatch[1] ?? "");
        return json({ roleKey, ...(await readJson(init)) });
    }
    if (method === "DELETE" && roleMatch) {
        return new Response(null, { status: 204 });
    }
    if (method === "PUT" && suffix === "/component-policies")
        return json(await readJson(init));
    if (method === "GET" && suffix === "/access-requests") {
        return json({
            requests: mockState.accessRequests,
            permissions: MOCK_REQUESTABLE_PERMISSIONS,
        });
    }
    const resolveMatch = suffix.match(/^\/access-requests\/([^/]+)\/resolve$/);
    if (method === "POST" && resolveMatch) {
        const request = mockState.accessRequests.find((row) => row.id === resolveMatch[1] && row.status === "PENDING");
        if (!request)
            return json({ error: { code: "CONFLICT", message: "Already answered" } }, 409);
        const { action } = await readJson(init);
        request.status = action === "approve" ? "APPROVED" : "DENIED";
        request.resolvedBy = mockUser.id;
        request.resolvedAt = "2026-07-17T17:00:00.000Z";
        return json(request);
    }
    if (method === "POST" && suffix === "/access-requests") {
        const input = await readJson(init);
        if (!MOCK_REQUESTABLE_PERMISSIONS.includes(String(input.permission)))
            return json({ error: { code: "VALIDATION_ERROR", message: "Unknown permission" } }, 400);
        const note = typeof input.note === "string" ? input.note : null;
        // Core answers a repeat with the request that is already open, with the
        // new note if there is one.
        const open = mockState.accessRequests.find((request) => request.permission === input.permission && request.status === "PENDING");
        if (open) {
            if (note)
                open.note = note;
            return json(open);
        }
        const created = {
            id: `access_mock_${mockState.accessRequests.length + 1}`,
            requestedBy: mockUser.id,
            requestedByName: mockUser.fullName,
            requestedByEmail: mockUser.email,
            permission: String(input.permission),
            note,
            status: "PENDING",
            createdAt: "2026-07-17T17:00:00.000Z",
        };
        mockState.accessRequests = [created, ...mockState.accessRequests];
        return json(created);
    }
    if (method === "GET" && suffix === "/notification-preferences") {
        return json(mockState.notificationPreferences);
    }
    if (method === "PATCH" && suffix === "/notification-preferences") {
        const patch = await readJson(init);
        mockState.notificationPreferences = {
            master: typeof patch.master === "boolean"
                ? patch.master
                : mockState.notificationPreferences.master,
            categories: {
                ...mockState.notificationPreferences.categories,
                ...(patch.categories ?? {}),
            },
        };
        return json(mockState.notificationPreferences);
    }
    if (method === "GET" && suffix === "/audit-logs")
        return json(mockAuditLogs);
    return null;
}
export async function mockFetch(input, init) {
    const url = new URL(String(input), "https://core.mock");
    const method = (init?.method ?? "GET").toUpperCase();
    const path = normalizePath(url.pathname);
    if (method === "GET" && path === "/portal/public/resolve") {
        return json(mockResolve);
    }
    if (method === "POST" && path === "/portal/auth/persona-logout") {
        return new Response(null, { status: 204 });
    }
    if (method === "POST" &&
        path === `/portal/businesses/${MOCK_BUSINESS_ID}/onboarding`) {
        return json({
            checkoutUrl: null,
            subscriber: {
                id: "sub_acme_demo",
                // FS-WIRE: mock the server envelope field exactly; SDK maps it to businessId.
                businessId: MOCK_BUSINESS_ID,
                status: "ACTIVE",
            },
            autoApiKey: "fsk_mock_acme_auto_mock_secret",
        });
    }
    const suffix = businessMeSuffix(path);
    if (suffix !== null) {
        const response = await handleMeEndpoint(method, suffix, init);
        if (response)
            return response;
    }
    if (url.hostname === "api.acme-demo.local") {
        return json({ data: { ok: true, path, method } });
    }
    if (method === "GET" || method === "HEAD") {
        warn(method, path);
        return json(emptyGetEnvelope(path));
    }
    warn(method, path);
    return json({ data: { ok: true } });
}
