import { assertIdentity } from "./cache.js";
import { hasUnconfirmedOrganizationSelection } from "./organization.js";
// Transport. The two destinations the SDK owns — Core (platform APIs) and the
// Gateway (builder features) — and the auth each one needs. Frontend code never
// constructs a URL or sets an auth header; it goes through here.
import { backoffDelayMs, resolveToken } from "./config.js";
import { FartherShoreAbortError, FartherShoreApiError, FartherShoreNotReadyError, FartherShoreNetworkError, FartherShoreRateLimitedError, LimitExceededError, deriveObservedLimitDeny, makeApiError, } from "./errors/index.js";
import { FS_PUBLIC_ERROR_COPY, statusOnlyErrorMessage, } from "./errors/public-copy.js";
import { SDK_VERSION, SDK_VERSION_ANNOTATION } from "./generated/version.js";
const SURFACE_HEADER = "x-fs-surface";
const MANAGED_FRONTEND_SURFACE = "managed_frontend";
// CC5 — a ONE-WAY client annotation sent on every Core call so the platform can
// observe which SDK version a request came from. Observability only: the
// platform reads it for telemetry; it never branches request handling on it.
// The header name is taken from the one annotation literal (never spelled as
// its own literal), so a built bundle shows this SDK's version wherever its
// request layer is — the publishing check identifies every SDK in a build by
// it, and treats a bare header-name literal as an SDK from before it.
const SDK_VERSION_HEADER = SDK_VERSION_ANNOTATION.slice(0, SDK_VERSION_ANNOTATION.indexOf("="));
/** HTTP methods safe to auto-retry (reads). A write method
 *  (POST/PATCH/PUT/DELETE) is never retried — a retry could double-apply it. */
function isReadMethod(method) {
    return method === "GET" || method === "HEAD";
}
/** A non-enumerable marker stamped on an error the first time interceptors fire
 *  for it. NESTED transports (gatewayFetch's header-mint runs its OWN
 *  coreFetch+withRetry) can surface a SINGLE logical error through two
 *  `fireInterceptors` sites — the inner mint's throw and the outer
 *  gatewayFetch's. Stamping the error at most once de-dupes so a developer's
 *  `onError` / `onUnauthorized` / `onUnauthorizedManaged` fires EXACTLY ONCE per
 *  logical failure. Non-enumerable so it never leaks into JSON/logging or
 *  alters the typed-error shape. */
const FIRED_INTERCEPTORS = Symbol("fs.firedInterceptors");
/** Fire the configured global interceptors for a leaving error, exactly once at
 *  the throw site (after retries are exhausted), then return the error so the
 *  caller can `throw` it. Aborts never fire interceptors. Fires once across
 *  nested transports via a non-enumerable marker — see {@link FIRED_INTERCEPTORS}. */
function fireInterceptors(ctx, err) {
    if (err instanceof FartherShoreAbortError)
        return err;
    // Already fired for this exact error object (e.g. an inner mint's 401 that
    // propagates out to gatewayFetch's outer withRetry) — no-op the second time.
    if (typeof err === "object" && err !== null) {
        const marked = err;
        if (marked[FIRED_INTERCEPTORS])
            return err;
        Object.defineProperty(err, FIRED_INTERCEPTORS, {
            value: true,
            enumerable: false,
            writable: false,
            configurable: true,
        });
    }
    ctx.onError?.(err);
    if (err instanceof LimitExceededError)
        ctx.onLimitExceeded?.(err);
    // A5-amend (T11) — record the most recent LIMIT/throttle deny into the
    // advisory limit-state store so `useLimitStatus()` can surface recent
    // saturation/cooldown/provider-throttle WITHOUT a new backend endpoint. Only a
    // genuine limit deny updates it; a non-limit failure leaves the last known
    // deny untouched. Forward-compat (an unknown future class is preserved, T13).
    if (err instanceof LimitExceededError ||
        err instanceof FartherShoreRateLimitedError) {
        const observed = deriveObservedLimitDeny(err);
        if (observed) {
            ctx.lastLimitDeny = observed;
            for (const listener of ctx.limitDenyListeners)
                listener();
        }
    }
    // Only a 401 on a request that ACTUALLY carried a credential is a lapsed
    // session worth reacting to. A never-authenticated 401 (a signed-out visitor's
    // `/me` read sent no bearer) must be a no-op — otherwise the managed auth layer
    // force-redirects a public visitor to hosted sign-in, breaking the
    // "signed-out renders upsell" contract.
    if (err instanceof FartherShoreApiError && err.status === 401 && err.authed) {
        // Config-level hook first (always — observability), then the managed
        // auth-layer reaction (W6.3). A best-effort read (recoverAuth:false) that
        // tolerates its own 401 suppresses ONLY the managed reaction: redirecting an
        // already signed-in user to re-auth can't clear an authorization 401, so it
        // would loop (the dev-portal /me/addons → sign-in bounce). See errors/index.ts.
        ctx.onUnauthorized?.(err);
        // Managed recovery is a per-SESSION reaction. Without this latch, every
        // concurrent read that 401s fires its own recovery, each remount triggers
        // another round of reads, and the portal DoSes itself past core's rate
        // limit. `onUnauthorized` above still fires per failure (observability).
        //
        // The handler check is load-bearing, not defensive noise. `ClerkAuthBridge`
        // installs the token provider SYNCHRONOUSLY in its render body but installs
        // this handler in a `useEffect` — so there is a real window where a request
        // already carries a bearer (`err.authed === true`) while
        // `onUnauthorizedManaged` is still undefined. Latching there would burn the
        // once-per-session budget on a no-op call and leave managed recovery
        // permanently disabled for that session: a user whose session lapsed inside
        // that window would silently never be bounced to sign-in. Nothing to
        // debounce until something is listening, so only latch when we actually
        // dispatch.
        if (err.recoverAuth !== false &&
            !ctx.managedRecoveryLatched &&
            ctx.onUnauthorizedManaged) {
            ctx.managedRecoveryLatched = true;
            ctx.onUnauthorizedManaged(err);
        }
    }
    return err;
}
/**
 * Run `attempt()` with bounded exponential backoff (honoring `Retry-After`),
 * retrying only when `retryable` AND the request is a read AND not aborted.
 * Interceptors fire once on the FINAL error. SSR-safe (the sleep is a timer, no
 * `window`). The `attempt` closure performs one fetch + maps non-2xx → error.
 */
async function withRetry(ctx, retryable, signal, attempt) {
    const { maxAttempts, retryOn, sleep } = ctx.retry;
    const maxRetries = retryable ? maxAttempts : 1;
    let lastErr;
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await attempt();
        }
        catch (err) {
            lastErr = err;
            const isLast = i === maxRetries - 1;
            // Never retry an abort, a non-retryable error, or the final attempt.
            if (isLast ||
                err instanceof FartherShoreAbortError ||
                signal?.aborted ||
                !retryOn(err)) {
                break;
            }
            const retryAfter = err instanceof FartherShoreApiError ? err.retryAfterSeconds : null;
            await sleep(backoffDelayMs(i, retryAfter, ctx.retry));
        }
    }
    throw fireInterceptors(ctx, lastErr);
}
/** Whether a thrown fetch error is an abort (so we surface
 *  {@link FartherShoreAbortError} instead of {@link FartherShoreNetworkError}). */
function isAbortError(err) {
    return ((err instanceof DOMException && err.name === "AbortError") ||
        err?.name === "AbortError");
}
function buildUrl(base, path, query) {
    const url = new URL(base + path);
    if (query) {
        for (const [k, v] of Object.entries(query)) {
            if (v !== undefined && v !== null)
                url.searchParams.set(k, String(v));
        }
    }
    return url.toString();
}
async function parseBody(res) {
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) {
        return res.json().catch(() => null);
    }
    return res.text().catch(() => null);
}
function extractError(status, body) {
    if (body && typeof body === "object") {
        const b = body;
        const nested = b.error;
        // Nested (core): `{ error: { code, message } }`.
        if (nested && typeof nested === "object") {
            const e = nested;
            return {
                code: e.code ?? "unknown",
                message: e.message ?? statusOnlyErrorMessage(status),
            };
        }
        // Flat (gateway formatDeny): `{ error: <message string>, code }`.
        if (typeof nested === "string") {
            return {
                code: typeof b.code === "string" ? b.code : "unknown",
                message: nested.length > 0 ? nested : statusOnlyErrorMessage(status),
            };
        }
    }
    return { code: "unknown", message: statusOnlyErrorMessage(status) };
}
function gatewayContextTokenPath(businessId) {
    return `/portal/businesses/${encodeURIComponent(businessId)}/me/gateway-token`;
}
function gatewayContextTokenCacheKey(ctx, sessionBearer) {
    return [
        ctx.businessId ?? "",
        ctx.environmentId ?? "",
        ctx.organizationId ?? "",
        ctx.browserSessionAuthenticated ? "browser-session" : "anonymous",
        sessionBearer ?? "",
    ].join("|");
}
function isFreshGatewayContextToken(token, cacheKey) {
    const expiresAt = Date.parse(token.expiresAt);
    if (!Number.isFinite(expiresAt))
        return false;
    return token.cacheKey === cacheKey && expiresAt - Date.now() > 30_000;
}
/** Issue a Core request, returning the parsed JSON body (typed by the caller).
 *  Adds the consumer session bearer + the host/env/org scoping headers Core
 *  needs, and maps non-2xx to {@link FartherShoreApiError}. */
export async function coreFetch(ctx, req, resolvedBearer) {
    const generation = ctx.identityVersion;
    const session = ctx.sessionToken;
    if (req.auth !== "none" &&
        req.organizationId === undefined &&
        hasUnconfirmedOrganizationSelection(ctx)) {
        throw new FartherShoreNotReadyError("Identity must be confirmed before using the saved organization selection.");
    }
    const headers = {
        accept: "application/json",
        [SURFACE_HEADER]: MANAGED_FRONTEND_SURFACE,
        [SDK_VERSION_HEADER]: SDK_VERSION,
    };
    if (req.body !== undefined)
        headers["content-type"] = "application/json";
    if (ctx.portalHost)
        headers["x-portal-host"] = ctx.portalHost;
    if (ctx.environmentId)
        headers["x-environment-id"] = ctx.environmentId;
    const organizationId = req.organizationId === undefined ? ctx.organizationId : req.organizationId;
    if (organizationId)
        headers["x-fs-organization-id"] = organizationId;
    // Whether THIS request actually carries a credential. A 401 on an UNauthed
    // request (a signed-out `/me` read sends no bearer) must NOT trigger the
    // managed re-auth redirect — see fireInterceptors.
    let authed = ctx.browserSessionAuthenticated;
    let bearerAttached = false;
    if (req.auth !== "none") {
        const token = resolvedBearer
            ? resolvedBearer.token
            : await resolveToken(ctx);
        if (token) {
            headers["authorization"] = `Bearer ${token}`;
            authed = true;
            bearerAttached = true;
        }
    }
    const url = buildUrl(ctx.coreUrl, req.path, req.query);
    // One fetch + non-2xx → error mapping. `withRetry` re-invokes this for an
    // GET on a retryable error; interceptors fire once on the final
    // error. A retried error must NOT have already fired interceptors, so this
    // closure throws the raw mapped error (interceptors live in withRetry).
    return withRetry(ctx, isReadMethod(req.method), req.signal, async () => {
        let res;
        try {
            res = await ctx.fetch(url, {
                method: req.method,
                headers,
                body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
                signal: req.signal,
                credentials: "same-origin",
            });
        }
        catch (err) {
            if (isAbortError(err))
                throw new FartherShoreAbortError();
            // Visitor-facing copy: components render this message. The transport's
            // own error (host names, DNS detail) stays on `cause`.
            throw new FartherShoreNetworkError(FS_PUBLIC_ERROR_COPY.connection, err);
        }
        if (generation === ctx.identityVersion &&
            res.ok &&
            req.auth !== "none" &&
            !bearerAttached) {
            ctx.browserSessionAuthenticated = true;
        }
        if (res.status === 204)
            return undefined;
        const body = await parseBody(res);
        if (!res.ok) {
            const { code, message } = extractError(res.status, body);
            const apiErr = makeApiError(res.status, code, message, body, res.headers);
            // A never-authenticated 401 must be a no-op for the managed auth layer.
            apiErr.authed = authed;
            // A best-effort read (recoverAuth:false) tolerates its own 401 — don't let
            // the managed auth layer turn it into a futile re-auth redirect loop.
            // Nor may the last account's or token's refusal sign out this one.
            apiErr.recoverAuth =
                req.recoverAuth !== false &&
                    generation === ctx.identityVersion &&
                    session === ctx.sessionToken;
            throw apiErr;
        }
        return body;
    });
}
function hasGatewayContextTokenDataEnvelope(raw) {
    return (typeof raw.data === "object" &&
        raw.data !== null);
}
function unwrapGatewayContextToken(raw) {
    if (hasGatewayContextTokenDataEnvelope(raw)) {
        return {
            token: raw.data.token,
            expiresAt: raw.data.expiresAt,
        };
    }
    const token = raw;
    return { token: token.token, expiresAt: token.expiresAt };
}
/**
 * Mint or reuse a short-lived `fsc_` token for Gateway feature calls made from
 * a signed-in browser session. API-key users never hit this path.
 *
 * SINGLE-FLIGHT (W6.3): concurrent callers for the same identity scope share
 * ONE mint — the first records an in-flight promise on the context that the
 * rest await — so a burst of feature calls doesn't stampede Core. A `refresh`
 * caller bypasses the read cache but still coalesces onto / starts a single
 * mint, so a 401 refresh-retry from many concurrent calls mints once.
 */
export async function getGatewayContextToken(ctx, opts = {}) {
    if (!ctx.businessId) {
        throw new FartherShoreNotReadyError("product unknown — call fs.bootstrap() first, or pass businessId to createFartherShoreClient().");
    }
    if (hasUnconfirmedOrganizationSelection(ctx)) {
        throw new FartherShoreNotReadyError("Identity must be confirmed before using the saved organization selection.");
    }
    const generation = ctx.identityVersion;
    const { organizationId } = ctx;
    const sessionBearer = await resolveToken(ctx);
    assertIdentity(ctx, generation, organizationId);
    const cacheKey = gatewayContextTokenCacheKey(ctx, sessionBearer);
    const cached = ctx.gatewayContextToken;
    if (!opts.refresh && cached && isFreshGatewayContextToken(cached, cacheKey)) {
        return { token: cached.token, expiresAt: cached.expiresAt };
    }
    // Coalesce onto an in-flight mint for the SAME identity scope. A refresh
    // (force-mint) joins an in-flight mint too — there's no value in two
    // simultaneous mints for the same scope. (A scope change between calls busts
    // both the cache and the in-flight, so coalescing never crosses identities.)
    const inflight = ctx.gatewayContextTokenInflight;
    if (inflight && inflight.cacheKey === cacheKey) {
        return inflight.promise;
    }
    // M2 — the shared mint MUST NOT inherit any one caller's AbortSignal. This
    // promise is awaited by EVERY coalesced caller (single-flight); threading the
    // first caller's signal would let caller A's abort reject unrelated live
    // caller B with FartherShoreAbortError. Mint with NO signal so its lifetime is
    // decoupled from any caller. The signal-honoring cache read above already
    // short-circuits a still-fresh token, so a caller that aborts simply stops
    // awaiting; the shared mint completes and populates the cache for everyone.
    const promise = (async () => {
        const token = unwrapGatewayContextToken(await coreFetch(ctx, {
            method: "POST",
            path: gatewayContextTokenPath(ctx.businessId),
        }));
        // A successful cookie-only mint proves the browser session and flips the
        // marker in coreFetch. Cache under that post-response identity so the next
        // call reuses this token instead of paying for a redundant second mint.
        // A token minted for the workspace they just left is nobody's now.
        assertIdentity(ctx, generation, organizationId);
        const resolvedCacheKey = gatewayContextTokenCacheKey(ctx, sessionBearer);
        ctx.gatewayContextToken = { ...token, cacheKey: resolvedCacheKey };
        return token;
    })();
    ctx.gatewayContextTokenInflight = { cacheKey, promise };
    try {
        return await promise;
    }
    finally {
        // Clear only if it's still ours (a later mint may have replaced it).
        if (ctx.gatewayContextTokenInflight?.promise === promise) {
            ctx.gatewayContextTokenInflight = null;
        }
    }
}
/** The gateway's typed cold-path refusal: nothing was forwarded. */
const COLD_REFUSAL_CODE = "service_configuration_unavailable";
/**
 * The same refusal as a gateway older than the wire-code rename spells it.
 * Gateway and SDK ship separately, so a new SDK must still resend against a
 * gateway that has not been updated. Both names prove nothing was forwarded.
 */
const LEGACY_COLD_REFUSAL_CODE = "edge_projection_unavailable";
const COLD_REFUSAL_CODES = new Set([
    COLD_REFUSAL_CODE,
    LEGACY_COLD_REFUSAL_CODE,
]);
/** A larger hint would hold a user-facing call open too long. */
const COLD_RETRY_MAX_WAIT_MS = 2_000;
/** How long to wait before the one retry, or null when this is not that refusal. */
async function coldRefusalWaitMs(res) {
    if (res.status !== 503)
        return null;
    const hint = res.headers.get("retry-after");
    if (hint === null)
        return null;
    const seconds = Number(hint);
    if (!Number.isFinite(seconds) || seconds < 0)
        return null;
    const { code } = extractError(res.status, await parseBody(res.clone()));
    if (code === undefined || !COLD_REFUSAL_CODES.has(code))
        return null;
    return Math.min(seconds * 1000, COLD_RETRY_MAX_WAIT_MS);
}
/** Issue a Gateway (builder-feature) request. Auth is the consumer API key
 *  (`fsk_…`) when present; otherwise the SDK exchanges the signed-in customer
 *  session for a short-lived context token (`fsc_…`). Returns the raw
 *  `Response` so callers can consume any content type; throws
 *  {@link FartherShoreApiError} on non-2xx with the body already read. */
export async function gatewayFetch(ctx, path, init = {}) {
    if (!ctx.gatewayUrl) {
        throw new FartherShoreNetworkError("Gateway origin unknown — call fs.bootstrap() first (or set gatewayUrl).");
    }
    const apiKey = init.apiKey ?? ctx.apiKey;
    // Whether THIS call authenticates with a customer-session context token
    // (no API key + the caller didn't pre-set Authorization). Only such calls
    // are eligible for the 401 refresh-retry (W6.3) — an API-key 401 is a real
    // auth failure, not a stale short-lived token.
    const preset = new Headers(init.headers);
    const usesContextToken = !apiKey && !preset.has("authorization");
    async function buildHeaders(forceRefresh) {
        const headers = new Headers(init.headers);
        if (!headers.has(SURFACE_HEADER)) {
            headers.set(SURFACE_HEADER, MANAGED_FRONTEND_SURFACE);
        }
        if (apiKey && !headers.has("authorization")) {
            headers.set("authorization", `Bearer ${apiKey}`);
        }
        else if (!headers.has("authorization")) {
            const contextToken = await getGatewayContextToken(ctx, {
                signal: init.signal ?? undefined,
                refresh: forceRefresh,
            });
            headers.set("authorization", `Bearer ${contextToken.token}`);
        }
        return headers;
    }
    const url = ctx.gatewayUrl + (path.startsWith("/") ? path : `/${path}`);
    const { apiKey: _omit, ...rest } = init;
    void _omit;
    const method = (rest.method ?? "GET").toUpperCase();
    const signal = (rest.signal ?? undefined);
    // One fetch + non-2xx → error mapping. `refreshedOnce` tracks the single
    // permitted gateway-token refresh-retry so a stale fsc_ token mid-session
    // self-heals without surfacing a 401 to the caller.
    let refreshedOnce = false;
    let coldRetried = false;
    return withRetry(ctx, isReadMethod(method), signal, async () => {
        const headers = await buildHeaders(false);
        let res;
        try {
            res = await ctx.fetch(url, { ...rest, headers });
        }
        catch (err) {
            if (isAbortError(err))
                throw new FartherShoreAbortError();
            throw new FartherShoreNetworkError(FS_PUBLIC_ERROR_COPY.connection, err);
        }
        // W6.3 — a session-token call that 401s likely carried a stale context
        // token; mint a fresh one ONCE and replay the request before throwing.
        if (res.status === 401 &&
            usesContextToken &&
            !refreshedOnce &&
            !signal?.aborted) {
            refreshedOnce = true;
            const freshHeaders = await buildHeaders(true);
            try {
                res = await ctx.fetch(url, { ...rest, headers: freshHeaders });
            }
            catch (err) {
                if (isAbortError(err))
                    throw new FartherShoreAbortError();
                throw new FartherShoreNetworkError(FS_PUBLIC_ERROR_COPY.connection, err);
            }
        }
        // A cold edge refused before any backend saw the request, so even a write is
        // safe to send once more. Reads already retry through withRetry.
        if (!coldRetried && !isReadMethod(method) && !signal?.aborted) {
            const waitMs = await coldRefusalWaitMs(res);
            if (waitMs !== null) {
                coldRetried = true;
                await ctx.retry.sleep(waitMs);
                const retryHeaders = await buildHeaders(false);
                try {
                    res = await ctx.fetch(url, { ...rest, headers: retryHeaders });
                }
                catch (err) {
                    if (isAbortError(err))
                        throw new FartherShoreAbortError();
                    throw new FartherShoreNetworkError(FS_PUBLIC_ERROR_COPY.connection, err);
                }
            }
        }
        if (!res.ok) {
            const body = await parseBody(res.clone());
            const { code, message } = extractError(res.status, body);
            const apiErr = makeApiError(res.status, code, message, body, res.headers);
            // A gateway call carries a credential when an apiKey OR a minted
            // context-token authorization header is present. A signed-out visitor's
            // context-token mint would already have failed (authed:false) at the Core
            // mint stage; reaching here means a real credential was sent.
            apiErr.authed = headers.has("authorization");
            throw apiErr;
        }
        return res;
    });
}
