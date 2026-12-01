// The endpoint reference data model shared by both docs skins (the portal's
// product docs and the dashboard's platform docs). Pure TypeScript, no React
// and no `@farthershore/contracts` (this package ships contracts-free): a
// renderer builds a `DocsEndpoint` from whatever source it has (an OpenAPI
// operation, a Business contract route) and the shared reference components
// draw it.
//
// Every display value is already formatted (prices, limits, types): the model
// describes what the page shows, not how the platform computes it.
/** Every {@link DocsHttpMethod}, in the order a reference lists them. */
export const DOCS_HTTP_METHODS = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "HEAD",
    "OPTIONS",
    "TRACE",
];
const METHODS = new Set(DOCS_HTTP_METHODS);
/**
 * Whether `value` is exactly an upper-case {@link DocsHttpMethod}.
 *
 * @param value Any value.
 * @returns `true` when `value` is an upper-case HTTP method.
 * @example
 * ```ts
 * import { isHttpMethod } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * isHttpMethod("GET"); // true
 * isHttpMethod("get"); // false
 * ```
 * @category Docs
 */
export function isHttpMethod(value) {
    return typeof value === "string" && METHODS.has(value);
}
/**
 * The method `value` names, ignoring case and surrounding space
 * (`" get "` → `GET`), or `null` when it names none (`"New"`, `"DEL"`).
 *
 * @param value Any value.
 * @returns The upper-case method, or `null`.
 * @example
 * ```ts
 * import { normalizeHttpMethod } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * normalizeHttpMethod(" post "); // "POST"
 * ```
 * @category Docs
 */
export function normalizeHttpMethod(value) {
    if (typeof value !== "string")
        return null;
    const upper = value.trim().toUpperCase();
    return isHttpMethod(upper) ? upper : null;
}
/**
 * The colour a method is drawn in (HEAD, OPTIONS and TRACE are muted).
 *
 * @param method The HTTP method.
 * @returns The method's tone.
 * @category Docs
 */
export function methodTone(method) {
    switch (method) {
        case "GET":
            return "get";
        case "POST":
            return "post";
        case "PUT":
            return "put";
        case "PATCH":
            return "patch";
        case "DELETE":
            return "delete";
        default:
            return "muted";
    }
}
// `{name}` anywhere, or Express-style `:name` at the start of a segment. Like
// the canonical route normalizer (`normalizePath` in
// `@farthershore/contracts`), a leading `:` makes the WHOLE segment the
// parameter name, `-` and `.` included (`/users/:user-id` → `{user-id}`); a
// colon inside a segment, like the custom verb in `/v1/items:batch`, stays
// literal.
const PATH_PARAM = /\{([^{}/]+)\}|(?<![^/]):([^/]+)/g;
/**
 * Split a path template into literal text and parameters, so a renderer can
 * highlight the parameters. `:id` segments are normalized to `{id}`; joining
 * every segment's `text` gives the normalized path.
 *
 *   pathSegments("/v1/items/:id/parts")
 *   // [text "/v1/items/", param id "{id}", text "/parts"]
 *
 * @param path The path template, with `{param}` or `:param` segments.
 * @returns The path's text and parameter segments, in order.
 * @category Docs
 */
export function pathSegments(path) {
    const segments = [];
    let last = 0;
    for (const match of path.matchAll(PATH_PARAM)) {
        const index = match.index;
        if (index > last) {
            segments.push({ kind: "text", text: path.slice(last, index) });
        }
        const name = (match[1] ?? match[2]);
        segments.push({ kind: "param", name, text: `{${name}}` });
        last = index + match[0].length;
    }
    if (last < path.length) {
        segments.push({ kind: "text", text: path.slice(last) });
    }
    return segments;
}
