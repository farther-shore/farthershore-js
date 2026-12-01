// fsFetch — the named-integration secure-fetch primitive (`fs.fetch`).
//
// The one clean line a builder writes to call a third-party API with a
// server-only variable the browser never sees:
//
//   const res = await fs.fetch("stripe-charges", "/v1/charges", {
//     method: "POST", body: { kind: "json", value: { amount: 100 } },
//   });
//
// It serializes the shared SecureFetchEnvelope and POSTs it SAME-ORIGIN to
// `/_fs/secure/fetch` WITH the short-lived `fsc_` context token — minted and
// refreshed EXACTLY the way `gatewayFetch` mints it (single-flight
// `getGatewayContextToken` + one 401 refresh-retry). The gateway
// the gateway decrypts the named variable edge-side and injects it into the
// upstream call; the SERVER-ONLY value is never in the browser.
//
// The integration declaration, not the browser, owns upstream authority,
// secret reference/injection, response projection, and allowlists.
import { FartherShoreAbortError, FartherShoreNetworkError, makeApiError, } from "./errors/index.js";
import { FS_PUBLIC_ERROR_COPY } from "./errors/public-copy.js";
import { getGatewayContextToken } from "./http.js";
/** The same-origin path the SDK POSTs the secure-fetch envelope to. Resolved
 *  against `location.origin` — NEVER prefixed with the gatewayUrl (the browser
 *  reaches the gateway through its own origin). */
const SECURE_FETCH_PATH = "/_fs/secure/fetch";
const SURFACE_HEADER = "x-fs-surface";
const MANAGED_FRONTEND_SURFACE = "managed_frontend";
const QUERY_NAME_RE = /^[A-Za-z0-9_.~-]+$/;
const MAX_QUERY_VALUE_LENGTH = 16_384;
const INTEGRATION_ID_RE = /^[a-z][a-z0-9_-]*$/;
const HEADER_NAME_RE = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const ALLOWED_METHODS = new Set([
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
]);
const MAX_BODY_BYTES = 1_048_576;
const MAX_HEADER_VALUE_LENGTH = 16_384;
const HOP_BY_HOP_OR_FRAMING_HEADERS = new Set([
    "connection",
    "keep-alive",
    "proxy-connection",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
    "content-length",
    "content-encoding",
]);
const UNSAFE_BROWSER_HEADERS = new Set([
    ...HOP_BY_HOP_OR_FRAMING_HEADERS,
    "host",
    "cookie",
    "set-cookie",
    "authorization",
    "proxy-authorization",
]);
function utf8ByteLength(value) {
    return new TextEncoder().encode(value).byteLength;
}
function serializedJsonUtf8Bytes(value) {
    try {
        const serialized = JSON.stringify(value);
        return typeof serialized === "string" ? utf8ByteLength(serialized) : null;
    }
    catch {
        return null;
    }
}
function isRecord(value) {
    return (typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        (Object.getPrototypeOf(value) === Object.prototype ||
            Object.getPrototypeOf(value) === null));
}
/** Contracts-free mirror of the shared boundedJsonSchema. This must remain in
 * lockstep with @farthershore/contracts; the parity matrix exercises every
 * accepted/rejected shape because the published SDK cannot import contracts. */
function isBoundedJson(value) {
    if (value === null || typeof value === "boolean")
        return true;
    if (typeof value === "number")
        return Number.isFinite(value);
    if (typeof value === "string")
        return value.length <= 65_536;
    if (Array.isArray(value))
        return value.length <= 100 && value.every((entry) => isBoundedJson(entry));
    if (!isRecord(value))
        return false;
    const entries = Object.entries(value);
    return (entries.length <= 100 &&
        entries.every(([key, entry]) => key.length >= 1 && key.length <= 128 && isBoundedJson(entry)));
}
function normalizeBrowserHeaders(value) {
    if (!isRecord(value))
        throw new FartherShoreNetworkError("fs.fetch: headers must be an object");
    const entries = Object.entries(value);
    if (entries.length > 20)
        throw new FartherShoreNetworkError("fs.fetch: too many request headers");
    const normalized = {};
    for (const [name, headerValue] of entries) {
        const normalizedName = name.toLowerCase();
        if (name.length < 1 ||
            name.length > 128 ||
            name === "*" ||
            !HEADER_NAME_RE.test(name) ||
            UNSAFE_BROWSER_HEADERS.has(normalizedName))
            throw new FartherShoreNetworkError("fs.fetch: browser request header is not safe");
        if (Object.hasOwn(normalized, normalizedName))
            throw new FartherShoreNetworkError("fs.fetch: duplicate request header is not allowed");
        if (typeof headerValue !== "string" ||
            headerValue.length > MAX_HEADER_VALUE_LENGTH ||
            /[\r\n]/.test(headerValue))
            throw new FartherShoreNetworkError("fs.fetch: header is invalid");
        normalized[normalizedName] = headerValue;
    }
    return normalized;
}
function normalizeBrowserQuery(value) {
    if (!isRecord(value))
        throw new FartherShoreNetworkError("fs.integration: query must be an object");
    const entries = Object.entries(value);
    if (entries.length > 30)
        throw new FartherShoreNetworkError("fs.integration: too many query parameters");
    const normalized = {};
    for (const [name, queryValue] of entries) {
        if (name.length < 1 ||
            name.length > 128 ||
            !QUERY_NAME_RE.test(name) ||
            typeof queryValue !== "string" ||
            queryValue.length > MAX_QUERY_VALUE_LENGTH) {
            throw new FartherShoreNetworkError("fs.integration: query parameter is invalid");
        }
        normalized[name] = queryValue;
    }
    return normalized;
}
function normalizeBody(value) {
    if (!isRecord(value) || typeof value.kind !== "string")
        throw new FartherShoreNetworkError("fs.fetch: body is invalid");
    if (value.kind === "json") {
        if (Object.keys(value).length !== 2 ||
            !Object.hasOwn(value, "value") ||
            !isBoundedJson(value.value))
            throw new FartherShoreNetworkError("fs.fetch: body is invalid");
        if (serializedJsonUtf8Bytes(value.value) === null ||
            serializedJsonUtf8Bytes(value.value) > MAX_BODY_BYTES)
            throw new FartherShoreNetworkError("fs.fetch: body exceeds the UTF-8 byte limit");
        return { kind: "json", value: value.value };
    }
    if (value.kind === "text") {
        if (Object.keys(value).length !== 2 ||
            !Object.hasOwn(value, "value") ||
            typeof value.value !== "string")
            throw new FartherShoreNetworkError("fs.fetch: body is invalid");
        if (value.value.length > MAX_BODY_BYTES ||
            utf8ByteLength(value.value) > MAX_BODY_BYTES)
            throw new FartherShoreNetworkError("fs.fetch: body exceeds the UTF-8 byte limit");
        return { kind: "text", value: value.value };
    }
    throw new FartherShoreNetworkError("fs.fetch: body is invalid");
}
/** Keep encoded slashes and UTF-8 opaque, but reject literal or percent-
 * encoded dot segments before any URL/router layer can normalize them. */
function hasDotPathSegment(path) {
    return path.split("/").some((segment) => {
        const normalized = segment.replace(/%2e/gi, ".");
        return normalized === "." || normalized === "..";
    });
}
/**
 * Validate + serialize the secure-fetch envelope to a JSON string, enforcing
 * the SAME invariants the gateway trusts (a hand-mirror of the contracts
 * `serializeSecureFetchEnvelope`, kept contracts-free for the published bundle):
 *   - integration ids and request paths are strict relative identifiers;
 *   - method is in the fixed safe allowlist;
 *   - headers and text bodies are bounded and CR/LF safe.
 * A violation throws HERE, client-side, BEFORE the request crosses the wire.
 */
export function serializeFsSecureFetchEnvelope(e) {
    if (!isRecord(e))
        throw new FartherShoreNetworkError("fs.fetch: envelope must be an object");
    if (Object.keys(e).some((key) => ![
        "integrationId",
        "path",
        "method",
        "headers",
        "query",
        "body",
    ].includes(key))) {
        throw new FartherShoreNetworkError("fs.fetch: unrecognized envelope field");
    }
    if (typeof e.integrationId !== "string" ||
        e.integrationId.length < 1 ||
        e.integrationId.length > 64 ||
        !INTEGRATION_ID_RE.test(e.integrationId))
        throw new FartherShoreNetworkError("fs.fetch: integrationId is invalid");
    if (typeof e.path !== "string" ||
        e.path.length < 1 ||
        e.path.length > 500 ||
        !e.path.startsWith("/") ||
        e.path.startsWith("//") ||
        /[?#\\*]/.test(e.path) ||
        hasDotPathSegment(e.path))
        throw new FartherShoreNetworkError("fs.fetch: path must be an exact relative path");
    if (typeof e.method !== "string" || !ALLOWED_METHODS.has(e.method))
        throw new FartherShoreNetworkError("fs.fetch: method is not allowed");
    const headers = e.headers === undefined ? undefined : normalizeBrowserHeaders(e.headers);
    const query = e.query === undefined ? undefined : normalizeBrowserQuery(e.query);
    const body = e.body === undefined ? undefined : normalizeBody(e.body);
    // Serialize with a fixed field order (strict shape) — the gateway's strict
    // schema rejects any unrecognized key, so we emit ONLY the known fields.
    const envelope = {
        integrationId: e.integrationId,
        path: e.path,
        method: e.method,
        ...(headers ? { headers } : {}),
        ...(query ? { query } : {}),
        ...(body !== undefined ? { body } : {}),
    };
    return JSON.stringify(envelope);
}
/** Resolve the same-origin secure-fetch URL. Uses `location.origin`; throws a
 *  typed config error when there is no browser origin (SSR / non-browser). */
function secureFetchUrl() {
    const origin = typeof location !== "undefined" && location?.origin
        ? location.origin
        : undefined;
    if (!origin) {
        throw new FartherShoreNetworkError("fs.fetch: no browser origin — fs.fetch is a browser-only primitive " +
            "(it POSTs same-origin to the edge secure-fetch endpoint).");
    }
    return new URL(SECURE_FETCH_PATH, origin).toString();
}
/**
 * The named-integration secure-fetch primitive. Serializes the envelope, mints the
 * `fsc_` context token (reusing {@link getGatewayContextToken}), POSTs it
 * same-origin to `/_fs/secure/fetch`, and self-heals a stale token with ONE
 * 401 refresh-retry (copied from `gatewayFetch`). A non-2xx gateway response is
 * mapped to the typed {@link makeApiError} family (for example,
 * `api_key_cannot_use_secret_inject` or the staged-rollout
 * `frontend_integration_unavailable`), so a builder catches a meaningful
 * error, not a raw status.
 *
 * Once compiled integration artifacts are available, returns the gateway's
 * bounded policy-projected response. Until then the gateway fails closed.
 */
export async function fsFetch(ctx, integrationId, path, opts = {}) {
    // Build + validate the envelope BEFORE any network/mint work (fail fast, and
    // never mint a token for a request that can't be sent).
    const bodyJson = serializeFsSecureFetchEnvelope({
        integrationId,
        path,
        method: opts.method ?? "GET",
        headers: opts.headers,
        query: opts.query,
        body: opts.body,
    });
    const endpoint = secureFetchUrl();
    const signal = opts.signal;
    // Mint (or reuse) the fsc_ context token the exact way gatewayFetch does —
    // single-flight via getGatewayContextToken. The secure POST always attaches
    // it (fs.fetch is a signed-in customer-session affordance; fsk_ machine keys
    // are refused server-side with api_key_cannot_use_secret_inject).
    async function post(forceRefresh) {
        const contextToken = await getGatewayContextToken(ctx, {
            signal,
            refresh: forceRefresh,
        });
        const headers = new Headers();
        headers.set("content-type", "application/json");
        headers.set(SURFACE_HEADER, MANAGED_FRONTEND_SURFACE);
        headers.set("authorization", `Bearer ${contextToken.token}`);
        try {
            return await ctx.fetch(endpoint, {
                method: "POST",
                headers,
                body: bodyJson,
                signal,
            });
        }
        catch (err) {
            if ((err instanceof DOMException && err.name === "AbortError") ||
                err?.name === "AbortError") {
                throw new FartherShoreAbortError();
            }
            throw new FartherShoreNetworkError(FS_PUBLIC_ERROR_COPY.connection, err);
        }
    }
    let res = await post(false);
    // W6.3 parity — a 401 likely carried a stale context token; mint a fresh one
    // ONCE and replay before surfacing the error (a POST is never auto-retried, so
    // this is the ONLY retry we do — a single deterministic token refresh).
    if (res.status === 401 && !signal?.aborted) {
        res = await post(true);
    }
    if (!res.ok) {
        const cloned = res.clone();
        const parsed = await parseErrorBody(cloned);
        const err = makeApiError(res.status, parsed.code, parsed.message, parsed.body, res.headers);
        // A secure-fetch call always carries a customer-session credential (the
        // mint would have failed earlier for a signed-out visitor).
        err.authed = true;
        throw err;
    }
    return res;
}
/** Read a non-2xx secure-fetch body into `{ code, message, body }`. The gateway
 *  emits the FLAT deny form `{ error: <code>, code }`; fall back gracefully for
 *  a non-JSON/opaque body. */
async function parseErrorBody(res) {
    const ct = res.headers.get("content-type") ?? "";
    let body = null;
    if (ct.includes("application/json")) {
        body = await res.json().catch(() => null);
    }
    else {
        body = await res.text().catch(() => null);
    }
    if (body && typeof body === "object") {
        const b = body;
        const code = typeof b.code === "string"
            ? b.code
            : typeof b.error === "string"
                ? b.error
                : "unknown";
        const message = typeof b.error === "string" && b.error.length > 0
            ? b.error
            : `fs.fetch failed (${res.status})`;
        return { code, message, body };
    }
    return { code: "unknown", message: `fs.fetch failed (${res.status})`, body };
}
