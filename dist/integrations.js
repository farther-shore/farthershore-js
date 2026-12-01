import { FartherShoreNetworkError } from "./errors/index.js";
import { fsFetch } from "./fetch.js";
const INTEGRATION_ID_RE = /^[a-z][a-z0-9_-]*$/;
function assertIntegrationId(id) {
    if (!INTEGRATION_ID_RE.test(id))
        throw new FartherShoreNetworkError("fs.integration: invalid integration id");
}
/** Keep `url()` as constrained as the named request envelope. In particular,
 * reject dot segments before a browser URL parser could normalize one outside
 * the reserved integration prefix. Percent-encoded slashes and ordinary UTF-8
 * escapes remain opaque path data. */
function assertIntegrationPath(path) {
    const hasDotSegment = path.split("/").some((segment) => {
        const normalized = segment.replace(/%2e/gi, ".");
        return normalized === "." || normalized === "..";
    });
    if (!path.startsWith("/") ||
        path.startsWith("//") ||
        /[?#\\*]/.test(path) ||
        hasDotSegment)
        throw new FartherShoreNetworkError("fs.integration: path must be an exact relative path");
}
/**
 * Returns the same-origin base URL for one of your business's named
 * integrations. Pair it with the integration's `transport`; a plain browser
 * fetch to this URL is not authorized.
 *
 * @param id - The integration id: lowercase, starting with a letter, using only
 *   letters, digits, `_`, and `-`.
 * @returns The absolute base URL on the current origin.
 * @throws {FartherShoreNetworkError} If `id` is not a valid integration id, or
 *   when called outside the browser (no current origin).
 * @category Client
 */
export function integrationUrl(id) {
    assertIntegrationId(id);
    const origin = typeof location !== "undefined" ? location.origin : undefined;
    if (!origin)
        throw new FartherShoreNetworkError("fs.integrationUrl: browser origin is unavailable");
    return new URL(`/_fs/secure/${encodeURIComponent(id)}`, origin).toString();
}
export function createManagedIntegration(ctx, id) {
    assertIntegrationId(id);
    const base = () => new URL(integrationUrl(id));
    async function transport(input, init) {
        const request = new Request(input, init);
        const requestUrl = new URL(request.url);
        const integrationBase = base();
        const prefix = integrationBase.pathname;
        if (requestUrl.origin !== integrationBase.origin ||
            (requestUrl.pathname !== prefix &&
                !requestUrl.pathname.startsWith(`${prefix}/`))) {
            throw new FartherShoreNetworkError("fs.integration: native transport URL is outside the integration base");
        }
        const path = requestUrl.pathname === prefix
            ? "/"
            : requestUrl.pathname.slice(prefix.length);
        assertIntegrationPath(path);
        const query = {};
        for (const [name, value] of requestUrl.searchParams) {
            if (Object.hasOwn(query, name)) {
                throw new FartherShoreNetworkError("fs.integration: duplicate query parameters are not supported");
            }
            query[name] = value;
        }
        const headers = {};
        for (const [name, value] of request.headers) {
            if (name !== "content-type")
                headers[name] = value;
        }
        let body;
        if (request.body !== null) {
            const contentType = request.headers
                .get("content-type")
                ?.split(";", 1)[0]
                ?.trim()
                .toLowerCase();
            const text = await request.text();
            if (contentType === "application/json") {
                try {
                    body = { kind: "json", value: JSON.parse(text) };
                }
                catch {
                    throw new FartherShoreNetworkError("fs.integration: native transport JSON body is invalid");
                }
            }
            else {
                body = { kind: "text", value: text };
            }
        }
        return fsFetch(ctx, id, path, {
            method: request.method,
            ...(Object.keys(headers).length > 0 ? { headers } : {}),
            ...(Object.keys(query).length > 0 ? { query } : {}),
            ...(body ? { body } : {}),
            signal: request.signal,
        });
    }
    return {
        fetch: (path, init) => fsFetch(ctx, id, path, init),
        transport,
        url: (path = "") => {
            const base = integrationUrl(id);
            if (!path)
                return base;
            assertIntegrationPath(path);
            // Do not feed a leading-slash path to `new URL`: URL resolution would
            // replace `/_fs/secure/<id>` rather than append to it.
            return `${base}${path}`;
        },
    };
}
