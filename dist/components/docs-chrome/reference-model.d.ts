import type { DocsLanguageTab } from "./language.js";
/** An HTTP method, upper case. */
export type DocsHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS" | "TRACE";
/** Every {@link DocsHttpMethod}, in the order a reference lists them. */
export declare const DOCS_HTTP_METHODS: readonly DocsHttpMethod[];
/**
 * The colour a method is drawn in. The five common methods have their own;
 * HEAD, OPTIONS and TRACE share the muted text colour.
 */
export type DocsMethodTone = "get" | "post" | "put" | "patch" | "delete" | "muted";
/** Where a request parameter is sent. */
export type DocsParamLocation = "path" | "query" | "header" | "cookie" | "body";
/** One request parameter. Body objects nest their fields in `children`. */
export type DocsParam = {
    name: string;
    in: DocsParamLocation;
    /** Display type, e.g. `string`, `string[]`, `"short" | "long"`. */
    type: string;
    required: boolean;
    description?: string;
    /** Fields of an object (or of each item of an array of objects). */
    children?: readonly DocsParam[];
};
/** One documented response. */
export type DocsResponse = {
    /** Status code as written in the spec: `"200"`, `"4XX"`, `"default"`. */
    status: string;
    description: string;
    /** Example body, already serialized (usually pretty-printed JSON). */
    example?: string;
};
/** How a request authenticates, e.g. the `x-api-key` header. `null` on a
 *  {@link DocsEndpoint} means the endpoint is public. */
export type DocsAuth = {
    /** Short label shown in the access card and the header, e.g. `x-api-key`. */
    label: string;
    description?: string;
};
/** A price on one usage dimension, formatted for display. */
export type DocsDimensionPrice = {
    /** What is counted, e.g. `quill-fast input tokens`. */
    dimension: string;
    /** e.g. `$1 per 1M tokens`. */
    price: string;
};
/** A plan that can call the endpoint, with what it pays per dimension. An
 *  empty `prices` list means the plan has no usage charge on it; no `prices`
 *  at all means the page doesn't say (the access card then shows no price
 *  column unless another plan has prices). */
export type DocsAccessPlan = {
    /** Stable plan key (for keys and links). */
    key: string;
    displayName: string;
    /** The plan's request limit on the endpoint, formatted, e.g. `60 / min`.
     *  Omitted when the plan sets none. */
    requests?: string;
    prices?: readonly DocsDimensionPrice[];
};
/** A labelled fact in the access card, e.g. Timeout → `60 s`. */
export type DocsAccessFact = {
    label: string;
    value: string;
    /** Render the value in the code font (header names, field names). */
    code?: boolean;
};
/** Who can call an endpoint and what it costs. */
export type DocsAccess = {
    /** Which credentials may call it, as display labels (`API key`, `the app`). */
    auth: readonly string[];
    plans: readonly DocsAccessPlan[];
    facts: readonly DocsAccessFact[];
};
/** One code sample tab. The active docs language selects its language tab;
 *  every tab stays visible. */
export type DocsCodeTab = DocsLanguageTab & {
    code: string;
    /**
     * The language the code is highlighted as, when its label and language do
     * not name it: an OpenAPI `x-codeSamples` entry's `lang`. Optional; display
     * only, never used to select the tab.
     */
    syntax?: string;
};
/** One endpoint, as a reference page or a sidebar row draws it. */
export type DocsEndpoint = {
    method: DocsHttpMethod;
    /** Path template with `{param}` placeholders (see {@link pathSegments}). */
    path: string;
    /** Origin shown before the path, e.g. `https://api.quillby.dev`. */
    baseUrl?: string;
    /** The section the endpoint belongs to, shown above the title (e.g.
     *  `Summaries`). */
    group?: string;
    title: string;
    description?: string;
    auth: DocsAuth | null;
    params: readonly DocsParam[];
    responses: readonly DocsResponse[];
    access?: DocsAccess;
    samples: readonly DocsCodeTab[];
};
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
export declare function isHttpMethod(value: unknown): value is DocsHttpMethod;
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
export declare function normalizeHttpMethod(value: unknown): DocsHttpMethod | null;
/**
 * The colour a method is drawn in (HEAD, OPTIONS and TRACE are muted).
 *
 * @param method The HTTP method.
 * @returns The method's tone.
 * @category Docs
 */
export declare function methodTone(method: DocsHttpMethod): DocsMethodTone;
/** A run of a path: literal text, or a `{param}` placeholder. */
export type DocsPathSegment = {
    kind: "text";
    text: string;
} | {
    kind: "param";
    name: string;
    text: string;
};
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
export declare function pathSegments(path: string): DocsPathSegment[];
