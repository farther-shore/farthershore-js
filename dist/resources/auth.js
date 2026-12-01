import { coreFetch, getGatewayContextToken } from "../http.js";
import { bustReadCache, bustReadCacheAndWake } from "../cache.js";
import { resolveToken } from "../config.js";
import { FartherShoreApiError } from "../errors/index.js";
import { persistOrganizationId, hasUnconfirmedOrganizationSelection, reconcileOrganizationIdentity, clearOrganizationSelection, } from "../organization.js";
import { mePath, requireBusinessId } from "./_shared.js";
function personaAuthSession(value) {
    if (!value || typeof value !== "object")
        return null;
    const raw = value;
    if (raw.kind !== "test-persona" ||
        typeof raw.personaId !== "string" ||
        typeof raw.userId !== "string" ||
        !(typeof raw.organizationId === "string" || raw.organizationId === null) ||
        !(typeof raw.displayName === "string" || raw.displayName === null) ||
        typeof raw.expiresAt !== "string") {
        return null;
    }
    return {
        kind: "test-persona",
        personaId: raw.personaId,
        userId: raw.userId,
        organizationId: raw.organizationId,
        displayName: raw.displayName,
        expiresAt: raw.expiresAt,
    };
}
function responseMemberUserId(member) {
    const id = member?.userExternalId;
    return typeof id === "string" && id.trim() ? id : null;
}
// This subject is only a local preference owner, never proof of authorization.
// The server validates the same bearer on the subsequent subscriber request.
function bearerSubject(token) {
    if (!token)
        return null;
    try {
        const parts = token.split(".");
        if (parts.length !== 3)
            return null;
        const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
        const claims = JSON.parse(new TextDecoder().decode(bytes));
        return typeof claims?.sub === "string" && claims.sub.trim()
            ? claims.sub
            : null;
    }
    catch {
        return null;
    }
}
export function createAuthResource(ctx) {
    return {
        async getSession(opts) {
            const businessId = requireBusinessId(ctx);
            const token = await resolveToken(ctx);
            // A test-user session bearer is opaque (no readable subject); its owner
            // is the authenticated user the response names, reconciled below.
            const subject = bearerSubject(token);
            if (subject)
                reconcileOrganizationIdentity(ctx, subject);
            try {
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId),
                    // Identity discovery must not inherit quarantined workspace routing.
                    organizationId: hasUnconfirmedOrganizationSelection(ctx)
                        ? null
                        : undefined,
                    signal: opts?.signal,
                    // A signed-out visitor's first cookie-bearing read can legitimately
                    // be a 401. Only sessions proven by an earlier authenticated request
                    // participate in managed recovery.
                    recoverAuth: false,
                }, { token });
                const authSession = personaAuthSession(raw.authSession);
                // Core returns `authSession` only to cookie callers; a bearer caller
                // (an opaque `fsps_` session) is identified by its own seat instead.
                const responseUserId = authSession?.userId ??
                    (token ? responseMemberUserId(raw.member) : null);
                if (!subject &&
                    (responseUserId || hasUnconfirmedOrganizationSelection(ctx))) {
                    reconcileOrganizationIdentity(ctx, responseUserId);
                }
                if (authSession && ctx.organizationId !== authSession.organizationId) {
                    ctx.organizationId = authSession.organizationId;
                    ctx.organizationSelection = authSession.organizationId;
                    ctx.organizationSelectionRestored = false;
                    ctx.gatewayContextToken = null;
                    bustReadCache(ctx);
                    persistOrganizationId(authSession.organizationId);
                    for (const listener of ctx.organizationListeners)
                        listener();
                }
                const s = raw.subscriber;
                const subscriber = s
                    ? {
                        status: s.status ?? null,
                        planKey: s.planKey ?? null,
                        compiledPlanId: s.compiledPlanId ?? null,
                        gatewayReady: s.gatewayReady === true,
                    }
                    : null;
                return { authenticated: true, subscriber, authSession };
            }
            catch (err) {
                if (err instanceof FartherShoreApiError &&
                    (err.status === 401 || (err.status === 403 && !token))) {
                    reconcileOrganizationIdentity(ctx, null);
                    ctx.browserSessionAuthenticated = false;
                    ctx.gatewayContextToken = null;
                    return {
                        authenticated: false,
                        subscriber: null,
                        authSession: null,
                    };
                }
                throw err;
            }
        },
        async signOut() {
            // The persona credential is HttpOnly, so JavaScript cannot fake a local
            // logout. Surface a failed revocation instead of showing signed-out while
            // the browser still holds a valid cookie.
            await coreFetch(ctx, {
                method: "POST",
                path: "/portal/auth/persona-logout",
                organizationId: null,
            });
            clearOrganizationSelection(ctx);
            ctx.sessionToken = null;
            ctx.browserSessionAuthenticated = false;
            ctx.gatewayContextToken = null;
            bustReadCacheAndWake(ctx);
        },
        setToken(token) {
            if (token === null)
                clearOrganizationSelection(ctx);
            ctx.sessionToken = token;
            ctx.browserSessionAuthenticated = false;
            ctx.gatewayContextToken = null;
            bustReadCacheAndWake(ctx);
        },
        gatewayContextToken(opts) {
            return getGatewayContextToken(ctx, opts);
        },
    };
}
