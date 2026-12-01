// Uniform legal routing.
//
// EVERY legal document renders at `/legal/<kind>`, and `/legal` lists them —
// `terms` and `privacy` are ordinary kinds with no special routes. `legal` is
// therefore a reserved top-level path segment in a portal, which is why the
// namespace exists at all: a per-kind reservation would collide with the
// builder's own frontend URLs as soon as they declared a new kind.
//
// Every surface that links to a legal document (footer, consent wizard, index
// page, the template's router) goes through these helpers, so no caller
// hardcodes a kind or rebuilds the path shape.
export const LEGAL_ROUTE_PREFIX = "/legal";
/**
 * Builds the portal path for one legal document. Every document lives at
 * `/legal/<kind>`; the kind is URL-encoded.
 *
 * @param kind - The document kind, such as `terms`, `privacy`, or any kind
 *   you published (`acceptable-use`, `dpa`, ...).
 * @returns The path, for example `/legal/terms`.
 * @category Docs
 * @example
 * ```tsx
 * import { legalDocHref } from "@farthershore/farthershore-js/components";
 *
 * export function TermsLink() {
 *   return <a href={legalDocHref("terms")}>Terms of service</a>;
 * }
 * ```
 */
export function legalDocHref(kind) {
    return `${LEGAL_ROUTE_PREFIX}/${encodeURIComponent(kind)}`;
}
/**
 * Builds the portal path for the legal index page, which lists every legal
 * document your business published.
 *
 * @returns The path `/legal`.
 * @category Docs
 * @example
 * ```tsx
 * import { legalIndexHref } from "@farthershore/farthershore-js/components";
 *
 * export function LegalLink() {
 *   return <a href={legalIndexHref()}>Legal</a>;
 * }
 * ```
 */
export function legalIndexHref() {
    return LEGAL_ROUTE_PREFIX;
}
/**
 * Matches a pathname against the legal routes so your router can render the
 * right legal page. `/legal` is the index and `/legal/<kind>` is one
 * document; anything else, including deeper paths, is not a legal route.
 *
 * @param pathname - The URL pathname to match, such as `location.pathname`.
 * @returns `{ view: "index" }`, `{ view: "document", kind }` with the decoded
 *   kind, or `null` when the path is not a legal route (so your router can
 *   fall through to its own pages).
 * @category Docs
 * @example Route legal pages in a custom router
 * ```tsx
 * import {
 *   LegalDocument,
 *   LegalIndex,
 *   parseLegalRoute,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function LegalRoutes({ pathname }: { pathname: string }) {
 *   const route = parseLegalRoute(pathname);
 *   if (!route) return null;
 *   return route.view === "index" ? (
 *     <LegalIndex />
 *   ) : (
 *     <LegalDocument kind={route.kind} />
 *   );
 * }
 * ```
 */
export function parseLegalRoute(pathname) {
    if (pathname === LEGAL_ROUTE_PREFIX ||
        pathname === `${LEGAL_ROUTE_PREFIX}/`) {
        return { view: "index" };
    }
    if (!pathname.startsWith(`${LEGAL_ROUTE_PREFIX}/`))
        return null;
    const rest = pathname.slice(LEGAL_ROUTE_PREFIX.length + 1);
    // Exactly one segment: documents have no sub-pages, so `/legal/a/b` is not
    // a legal route (an encoded `/` inside a kind still decodes to one).
    if (!rest || rest.includes("/"))
        return null;
    try {
        return { view: "document", kind: decodeURIComponent(rest) };
    }
    catch {
        // Malformed percent-encoding — not a routable document.
        return null;
    }
}
