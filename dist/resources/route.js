// fs.route — the one-line, zero-config way to call your product's enforced
// gateway from a hosted frontend. Host, auth, surface header, and product are
// all auto-resolved (gatewayFetch reads ctx.gatewayUrl from bootstrap and mints
// a short-lived context token or uses the consumer API key). Limit responses
// surface as LimitExceededError via the shared http throw site, so the upgrade
// prompt works on any call. `fs.route.fetch()` is the raw escape hatch for
// non-JSON / streaming responses.
import { gatewayFetch } from "../http.js";
import { FartherShoreApiError, parseRateLimit } from "../errors/index.js";
async function parseJson(res) {
    if (res.status === 204)
        return undefined;
    const text = await res.text();
    if (text.length === 0)
        return undefined;
    try {
        return JSON.parse(text);
    }
    catch {
        // A 2xx with a non-JSON body (HTML error page, truncated stream) must stay
        // inside the SDK error model — never leak a raw SyntaxError. Use `.fetch()`
        // for non-JSON gateway responses.
        throw new FartherShoreApiError(res.status, "invalid_json", `Expected a JSON response from the gateway but got a non-JSON body (status ${res.status})`, text.slice(0, 2048));
    }
}
/** Record the gateway response's rate-limit snapshot on the context and notify
 *  the `useRouteRateLimit` subscribers, if a change occurred. A response with no
 *  `X-RateLimit-*` headers leaves the last snapshot untouched (the most recent
 *  KNOWN budget stays useful). Pure side-effect; SSR-safe. */
export function publishRateLimit(ctx, headers) {
    const snapshot = parseRateLimit(headers);
    if (!snapshot)
        return;
    ctx.lastRateLimit = snapshot;
    for (const listener of ctx.rateLimitListeners)
        listener();
}
export function createRouteResource(ctx) {
    async function send(path, method, body, init) {
        const headers = new Headers(init?.headers);
        const requestInit = { ...init, method, headers };
        if (body !== undefined) {
            if (!headers.has("content-type")) {
                headers.set("content-type", "application/json");
            }
            requestInit.body = JSON.stringify(body);
        }
        const res = await gatewayFetch(ctx, path, requestInit);
        // Every gateway call updates the live rate-limit budget when the response
        // carries the headers, so any fs.route usage keeps useRouteRateLimit() fresh.
        publishRateLimit(ctx, res.headers);
        return parseJson(res);
    }
    return {
        fetch: (path, init) => gatewayFetch(ctx, path, init),
        get: (path, init) => send(path, "GET", undefined, init),
        async getWithMeta(path, init) {
            const res = await gatewayFetch(ctx, path, { ...init, method: "GET" });
            // Parse the throttle headers off the LIVE response before discarding it,
            // and publish so useRouteRateLimit() reflects this call.
            publishRateLimit(ctx, res.headers);
            const snapshot = parseRateLimit(res.headers);
            const data = await parseJson(res);
            return {
                data,
                rateLimit: {
                    remaining: snapshot?.remaining ?? null,
                    resetAt: snapshot?.resetAt ?? null,
                },
            };
        },
        post: (path, body, init) => send(path, "POST", body, init),
        put: (path, body, init) => send(path, "PUT", body, init),
        patch: (path, body, init) => send(path, "PATCH", body, init),
        delete: (path, init) => send(path, "DELETE", undefined, init),
    };
}
