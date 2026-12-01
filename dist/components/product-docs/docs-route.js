// Docs slug routing + href building, ported from
// apps/dev-portal/src/app/(portal)/docs/[[...slug]]/page.tsx and the href
// helpers in product-docs-shell.tsx. Pure functions, shared by the docs page
// and every shell component so each link preserves the ?view=standalone state
// exactly like the SSR portal. Docs are unversioned — one current set per
// product, so there is no release-tag routing.
import { trimTrailingSlashes } from "./text-scan.js";
/**
 * SPA adapter: the SSR app received decoded path segments from Next's
 * catch-all param; client routing hands us the raw remainder of
 * location.pathname after `/docs`. Trailing slashes are normalized away
 * (Next did that at the routing layer); malformed percent-escapes yield
 * null → callers treat the route as invalid.
 */
export function splitSlugPath(slugPath) {
    const trimmed = trimTrailingSlashes(slugPath);
    if (!trimmed)
        return [];
    try {
        return trimmed.split("/").map((part) => decodeURIComponent(part));
    }
    catch {
        return null;
    }
}
export function resolveDocsRoute(slug) {
    if (!slug || slug.length === 0) {
        return { pageSlug: null, valid: true };
    }
    if (slug.some((part) => part.length === 0)) {
        return { pageSlug: null, valid: false };
    }
    return { pageSlug: decodeSlugPath(slug), valid: true };
}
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
export function isStandaloneView(view) {
    return Array.isArray(view)
        ? view.includes("standalone")
        : view === "standalone";
}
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
export function withStandaloneView(path, standalone) {
    return standalone ? `${path}?view=standalone` : path;
}
export function encodeSlugPath(slug) {
    return slug
        .split("/")
        .filter(Boolean)
        .map((part) => encodeURIComponent(part))
        .join("/");
}
function decodeSlugPath(parts) {
    return parts.join("/");
}
export function resolveCurrentSlug(index, requestedSlug) {
    // A bare collection segment (/docs/<id>) lands on that collection's default
    // page — otherwise it 404s, since no page has the bare collection id as its
    // (qualified) slug.
    if (requestedSlug && index.collections) {
        const collection = index.collections.find((c) => c.id === requestedSlug);
        if (collection)
            return collection.defaultPage;
    }
    // `pages[0]` is undefined only for an empty index — callers gate on
    // `index.pages.length > 0` first, so "" never escapes in practice.
    return requestedSlug ?? index.defaultPage ?? index.pages[0] ?? "";
}
export function buildDocsPath({ slug, defaultSlug, }) {
    return slug === defaultSlug ? "/docs" : `/docs/${encodeSlugPath(slug)}`;
}
export function buildStandaloneHref({ slug, defaultSlug, }) {
    return `${buildDocsPath({ slug, defaultSlug })}?view=standalone`;
}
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
export function productDocsHref(slug, defaultSlug, view) {
    const encodedSlug = encodeSlugPath(slug);
    const path = slug === defaultSlug ? "/docs" : `/docs/${encodedSlug}`;
    return view === "standalone" ? `${path}?view=standalone` : path;
}
