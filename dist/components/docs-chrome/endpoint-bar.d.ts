import { type ReactNode } from "react";
import { type DocsHttpMethod } from "./reference-model.js";
export type DocsEndpointBarProps = {
    /** The endpoint's HTTP method. */
    method: DocsHttpMethod;
    /** Path template, e.g. `/v1/items/{id}` (`:id` is shown as `{id}`). */
    path: string;
    /** Origin shown before the path and included in the copied URL,
     *  e.g. `https://api.quillby.dev`. */
    baseUrl?: string;
    /** Rendered at the end of the bar, e.g. a "Try it" button. */
    actions?: ReactNode;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
/** How long the copy button shows its copied (or failed) state. */
export declare const DOCS_COPY_FEEDBACK_MS = 2000;
/**
 * The full URL for an endpoint: `baseUrl` (without a trailing slash) plus the
 * path with `:id` segments written as `{id}`.
 *
 * @param baseUrl The origin, if any. A trailing slash is dropped.
 * @param path The path template.
 * @returns The URL the endpoint bar copies.
 * @example
 * ```ts
 * import { docsEndpointUrl } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * docsEndpointUrl("https://api.quillby.dev/", "/v1/items/:id");
 * // "https://api.quillby.dev/v1/items/{id}"
 * ```
 * @category Docs
 */
export declare function docsEndpointUrl(baseUrl: string | undefined, path: string): string;
/**
 * The endpoint header line: the method badge, the path (with the base URL and
 * each `{param}` marked), a "Copy URL" button, and an optional actions slot,
 * on one wrapping line. It is unstyled; style it through
 * `.fs-docs-endpoint-bar` and its child classes.
 *
 * @param props The endpoint bar props.
 * @example
 * ```tsx
 * import { DocsEndpointBar } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * export function EndpointHeader() {
 *   return (
 *     <DocsEndpointBar
 *       method="GET"
 *       path="/v1/items/{id}"
 *       baseUrl="https://api.example.com"
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function DocsEndpointBar({ method, path, baseUrl, actions, className, }: DocsEndpointBarProps): import("react").JSX.Element;
