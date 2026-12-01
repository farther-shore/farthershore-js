export declare const LEGAL_ROUTE_PREFIX = "/legal";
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
export declare function legalDocHref(kind: string): string;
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
export declare function legalIndexHref(): string;
export type LegalRoute = {
    view: "index";
} | {
    view: "document";
    kind: string;
};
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
export declare function parseLegalRoute(pathname: string): LegalRoute | null;
