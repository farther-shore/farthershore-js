import type { BusinessDocsIndex } from "./product-docs-index.js";
export type DocsRoute = {
    pageSlug: string | null;
    valid: boolean;
};
/**
 * SPA adapter: the SSR app received decoded path segments from Next's
 * catch-all param; client routing hands us the raw remainder of
 * location.pathname after `/docs`. Trailing slashes are normalized away
 * (Next did that at the routing layer); malformed percent-escapes yield
 * null → callers treat the route as invalid.
 */
export declare function splitSlugPath(slugPath: string): string[] | null;
export declare function resolveDocsRoute(slug?: string[]): DocsRoute;
/**
 * Tells you whether a `view` query value asks for the public, full-page docs
 * layout (`?view=standalone`). Accepts a single value or every `view` value
 * from the URL.
 *
 * @param view The `view` query value or values. Optional.
 * @returns `true` when the value is, or the values include, `"standalone"`.
 * @example
 * ```ts
 * import { isStandaloneView } from "@farthershore/farthershore-js/components";
 *
 * const standalone = isStandaloneView(
 *   new URLSearchParams(window.location.search).getAll("view"),
 * );
 * ```
 * @category Docs
 */
export declare function isStandaloneView(view?: string | string[]): boolean;
/**
 * Appends `?view=standalone` to a docs path when `standalone` is true, so links
 * keep the public, full-page layout.
 *
 * @param path A docs path without a query string, such as `"/docs"`.
 * @param standalone Whether to add `?view=standalone`.
 * @returns The path, with `?view=standalone` appended when `standalone` is true.
 * @example
 * ```ts
 * import { withStandaloneView } from "@farthershore/farthershore-js/components";
 *
 * withStandaloneView("/docs", true); // "/docs?view=standalone"
 * withStandaloneView("/docs", false); // "/docs"
 * ```
 * @category Docs
 */
export declare function withStandaloneView(path: string, standalone: boolean): string;
export declare function encodeSlugPath(slug: string): string;
export declare function resolveCurrentSlug(index: BusinessDocsIndex, requestedSlug: string | null): string;
export declare function buildDocsPath({ slug, defaultSlug, }: {
    slug: string;
    defaultSlug: string;
}): string;
export declare function buildStandaloneHref({ slug, defaultSlug, }: {
    slug: string;
    defaultSlug: string;
}): string;
/**
 * Builds the link to a docs page. The default page links to `/docs`; every
 * other page links to `/docs/<slug>`, with each slug segment URL-encoded.
 *
 * @param slug The page slug, such as `"guides/quickstart"`.
 * @param defaultSlug The slug of the docs' default page. Optional.
 * @param view Pass `"standalone"` to keep the public, full-page layout (`?view=standalone`). Optional.
 * @returns The page's path.
 * @example
 * ```ts
 * import { productDocsHref } from "@farthershore/farthershore-js/components";
 *
 * productDocsHref("guides/quickstart", "introduction"); // "/docs/guides/quickstart"
 * productDocsHref("introduction", "introduction", "standalone"); // "/docs?view=standalone"
 * ```
 * @category Docs
 */
export declare function productDocsHref(slug: string, defaultSlug?: string | null, view?: "standalone"): string;
