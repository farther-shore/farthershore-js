import { type JSX, type ReactNode } from "react";
import { type DocsLinkComponent, type DocsNavigate } from "./navigation.js";
import { type DocsMode } from "./docs-mode.js";
import { type BusinessDocs as BusinessDocsData } from "./fetch-product-docs.js";
import type { BusinessDocsReferenceOverviewData } from "./api-reference-document.js";
import { type BusinessDocsLayout } from "./product-docs-index.js";
import { type BusinessDocsFrontmatter, type BusinessDocsHeading } from "./product-docs-mdx.js";
import type { BusinessDocsPage, BusinessDocsSlots } from "./product-docs-customize.js";
import { type DocsCodeRailSectionRenderer, type DocsMdxComponents } from "./markdown.js";
import type { BusinessDocsEndpointRenderer, BusinessDocsReferenceOverviewRenderer } from "./reference-pages.js";
import { type DocsCollection, type DocsEndpoint, type DocsLanguage } from "../docs-chrome/index.js";
/**
 * A titled message inside the docs layout, shown when there are no docs to
 * render: nothing is published yet, or the requested page does not exist.
 * `BusinessDocs` uses it for those cases; use it when you compose your own
 * docs page.
 *
 * @param props The empty-state props.
 * @example
 * ```tsx
 * import { BusinessDocsEmptyState } from "@farthershore/farthershore-js/components";
 *
 * export function DocsComingSoon({ signedIn }: { signedIn: boolean }) {
 *   return (
 *     <BusinessDocsEmptyState
 *       title="Documentation coming soon"
 *       body="Docs have not been published for this product yet."
 *       href="/pricing"
 *       linkLabel="See plans"
 *       signedIn={signedIn}
 *       standalonePreview={false}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsEmptyState({ title, body, href, linkLabel, signedIn, standalonePreview, className, children, }: {
    /** Heading of the message. */
    title: string;
    /** Text shown under the heading. */
    body: string;
    /** Link target. The link renders only when both `href` and `linkLabel` are set. */
    href?: string;
    /** Link text. The link renders only when both `href` and `linkLabel` are set. */
    linkLabel?: string;
    /**
     * Whether the visitor is signed in. Signed-in visitors get the docs layout
     * that sits inside your portal; everyone else gets the public, full-page layout.
     */
    signedIn: boolean;
    /** Forces the public, full-page layout even for a signed-in visitor. */
    standalonePreview: boolean;
    /** Class name added to the layout's root element. */
    className?: string;
    /** Extra content rendered after the message and link. */
    children?: ReactNode;
}): JSX.Element;
/**
 * The docs layout with a loading placeholder, shown while docs are being
 * fetched. `BusinessDocs` uses it while loading; use it when you compose your
 * own docs page.
 *
 * @param props The loading-state props.
 * @example
 * ```tsx
 * import { BusinessDocsLoading } from "@farthershore/farthershore-js/components";
 *
 * export function DocsPlaceholder({ signedIn }: { signedIn: boolean }) {
 *   return <BusinessDocsLoading signedIn={signedIn} standalonePreview={false} />;
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsLoading({ signedIn, standalonePreview, className, }: {
    /**
     * Whether the visitor is signed in. Signed-in visitors get the docs layout
     * that sits inside your portal; everyone else gets the public, full-page layout.
     */
    signedIn: boolean;
    /** Forces the public, full-page layout even for a signed-in visitor. */
    standalonePreview: boolean;
    /** Class name added to the layout's root element. */
    className?: string;
}): JSX.Element;
/**
 * Headless docs data hook (Tier 3) — fetches current `_index.yaml` → every
 * page .mdx off `docsBaseUrl` (= boot.business.docsBaseUrl) through the
 * session-scoped fetch memo (fetchBusinessDocs), keyed by base/env so a
 * stale resolution is never shown for the current key. Returns
 * `{ loading, docs }` — `docs` is null while unpublished or after a fetch
 * failure. This is the single fetch that feeds every connector-fed docs
 * subcomponent.
 */
export declare function useBusinessDocs(docsBaseUrl: string | null, envName: string | null, 
/** This portal's API host (`boot.business.gatewayHost`): a preview's
 *  fallback to the latest release's reference shows its URLs. */
apiHost?: string | null, 
/** The page being read (e.g. the slug path). When the last result was
 *  incomplete, a change of this fetches again — once per navigation, never
 *  in a loop. */
retryKey?: string | null): {
    loading: boolean;
    docs: BusinessDocsData | null;
};
/**
 * Loads one docs page's source on demand (the page being read), through the
 * session-scoped page memo (fetchBusinessDocsPage). `slug` null loads
 * nothing. Returns `{ loading, source }`; `source` is null while loading or
 * after a failure.
 */
export declare function useBusinessDocsPageSource(docsBaseUrl: string | null, envName: string | null, slug: string | null): {
    loading: boolean;
    source: string | null;
};
export type BusinessDocsEmptyReason = 
/** The URL under /docs doesn't parse to a route. */
"invalid-route"
/** No docs published for this product yet. */
 | "not-published"
/** The route is fine but this page isn't in the published index. */
 | "page-not-found";
export type BusinessDocsPageState = 
/** Bootstrap (product/branding) still resolving — nothing fetched yet. */
{
    status: "booting";
}
/** Docs fetch in flight, or a latest-release redirect is about to land. */
 | {
    status: "loading";
} | {
    status: "empty";
    reason: BusinessDocsEmptyReason;
    backHref: string;
} | {
    status: "ready";
    docs: BusinessDocsData;
    currentSlug: string;
    defaultSlug: string;
    pageTitle: string;
    pageDescription?: string;
    mdxSource: string;
    headings: BusinessDocsHeading[];
    frontmatter: BusinessDocsFrontmatter;
    /** The page's layout: its frontmatter `layout`, else its index entry's. */
    layout?: BusinessDocsLayout;
    standaloneHref: string;
    /** True while the page's source is loading (the navigation is ready). */
    pageLoading?: boolean;
    /** Set on an endpoint page of a collection generated from the contract. */
    endpoint?: DocsEndpoint;
    /** Set on the overview page of a collection generated from the contract. */
    referenceOverview?: BusinessDocsReferenceOverviewData;
};
export interface BusinessDocsPageInput {
    /** Current docs path under /docs ("" = index). Defaults to the location. */
    slugPath?: string;
    /** Force the standalone (public) shell. Defaults to ?view=standalone. */
    view?: "standalone";
    /** Single-page mode — when true, the result still resolves the same
     *  route → fetch → ready/empty state, but ALSO surfaces the resolved page
     *  as `result.page` (title/description/mdxSource/headings/frontmatter) so a
     *  builder can render ONE page (via `<BusinessDocsPageBody>`) inside a custom
     *  layout, with no shell. Additive: the full shell fields are unaffected. */
    single?: boolean;
}
export interface BusinessDocsPageResult {
    /** Resolved embedded/standalone mode (managed auth + standalone preview). */
    mode: DocsMode;
    signedIn: boolean;
    standalonePreview: boolean;
    /** Branding for the standalone topbar. */
    productName: string;
    iconUrl: string | null;
    logoUrl: string | null;
    /** Reserved for callers that navigate after hook resolution. */
    redirectTo: string | null;
    state: BusinessDocsPageState;
    /** Single-page projection of the resolved page — non-null ONLY when the
     *  state is `ready` and the page's source has loaded (regardless of the
     *  `single` input flag, so it is also
     *  available to shell callers that want the bare page shape). `null` while
     *  booting/loading/empty. Feed straight into `<BusinessDocsPageBody>`. */
    page: BusinessDocsPage | null;
    /** The index's declared selectable languages (empty for single-language
     *  docs / before the index resolves). The active language is chosen among
     *  these and supplied through `<DocsLanguageProvider>`. */
    languages: ReadonlyArray<DocsLanguage>;
    /** Declared collections (empty for a single-bundle doc). Seed for
     *  `<DocsCollectionsProvider>` and the tab bar. */
    collections: ReadonlyArray<DocsCollection>;
    /** The active collection id (first slug segment resolved against the declared
     *  collections), or null for a single-bundle doc. */
    activeCollection: string | null;
}
/**
 * The entire /docs page, headless (Tier 3): route parsing → bootstrap-fed
 * fetch → embedded/standalone mode → ready/empty/loading state. This is
 * EXACTLY what `<BusinessDocs/>` renders from — builders composing a custom
 * docs page get the same orchestration without re-deriving any of it.
 * Side-effect-free beyond the data fetch: navigation (redirectTo), document
 * title, and scroll behavior belong to the caller.
 */
export declare function useBusinessDocsPage(input?: BusinessDocsPageInput): BusinessDocsPageResult;
export interface BusinessDocsProps {
    /** Current docs path under /docs ("" = index). When omitted the component
     *  reads window.location.pathname itself (re-read on popstate). */
    slugPath?: string;
    /** Force the standalone (public) shell — the ?view=standalone preview.
     *  When omitted it is read from window.location.search. */
    view?: "standalone";
    /**
     * Link component used for every docs link, so your router handles
     * navigation. Defaults to a plain `<a>`.
     */
    Link?: DocsLinkComponent;
    /**
     * Navigates to a docs path, for example when the reader switches collection.
     * Defaults to a full page load via `window.location`.
     */
    navigate?: DocsNavigate;
    /** Class name added to the docs root element. */
    className?: string;
    /** Override how markdown elements render — a tag→component map merged over
     *  the built-in renderers (heading anchors, router links, copyable code
     *  blocks). Tags you do not override keep the built-in behavior. Optional. */
    mdxComponents?: DocsMdxComponents;
    /** Your own content placed at named spots in the docs layout
     *  (`headerBefore`, `sidebarFooter`, `asideRail`). Optional. */
    slots?: BusinessDocsSlots;
    /** Arranges each section of a `layout: codeRail` page: receives the
     *  section's prose and its code (`rail`, or `null`) and places them, e.g.
     *  side by side. Default: one after the other, laid out by the host's CSS.
     *  Optional. */
    renderCodeRailSection?: DocsCodeRailSectionRenderer;
    /** Draws an endpoint page of a docs collection generated from your API
     *  (`generate: contract`), e.g. a two-column page with a sticky rail of
     *  samples and responses. Default: `BusinessDocsEndpoint`, the endpoint's
     *  parts one after another. Optional. */
    renderEndpointPage?: BusinessDocsEndpointRenderer;
    /** Draws the overview page of a generated API reference. Default:
     *  `BusinessDocsReferenceOverview`. Optional. */
    renderReferenceOverview?: BusinessDocsReferenceOverviewRenderer;
}
/**
 * Your product's complete docs page: navigation, search, page content, and
 * code samples, read from the docs you publish. Mount it on your `/docs` route
 * inside `FartherShoreRoot`; it works with no props.
 *
 * Signed-in visitors get a layout that sits inside your portal. Signed-out
 * visitors, and any URL with `?view=standalone`, get a public, full-page
 * layout. It ships no CSS; style its `.fs-docs-*` class names.
 *
 * @param props The docs props. All optional.
 * @example
 * ```tsx
 * import { BusinessDocs } from "@farthershore/farthershore-js/components";
 * import type { DocsLinkProps } from "@farthershore/farthershore-js/components";
 * import type { ReactElement } from "react";
 *
 * declare function RouteLink(props: DocsLinkProps): ReactElement;
 * declare const navigate: (to: string, opts?: { replace?: boolean }) => void;
 *
 * export function DocsPage({ slugPath }: { slugPath: string }) {
 *   return (
 *     <BusinessDocs
 *       slugPath={slugPath}
 *       Link={RouteLink}
 *       navigate={navigate}
 *       slots={{ asideRail: <a href="/dashboard/keys">API keys</a> }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocs(props?: BusinessDocsProps): JSX.Element;
export { BusinessDocsPageBody } from "./product-docs-customize.js";
export type { BusinessDocsPage, BusinessDocsPageBodyProps, BusinessDocsSlots, } from "./product-docs-customize.js";
export type { DocsCodeRailSectionParts, DocsCodeRailSectionRenderer, DocsMdxComponents, } from "./markdown.js";
