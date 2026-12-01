import { type ReactNode } from "react";
import { type BusinessDocsLayout } from "./product-docs-index.js";
import type { BusinessDocs } from "./fetch-product-docs.js";
import type { BusinessDocsHeading } from "./product-docs-mdx.js";
import { type DocsCodeRailSectionRenderer, type DocsMdxComponents } from "./markdown.js";
import { type BusinessDocsSlots } from "./product-docs-customize.js";
import type { DocsEndpoint } from "../docs-chrome/reference-model.js";
import type { BusinessDocsReferenceOverviewData } from "./api-reference-document.js";
import { type BusinessDocsEndpointRenderer, type BusinessDocsReferenceOverviewRenderer } from "./reference-pages.js";
export type BusinessDocsViewProps = {
    /**
     * Whether the visitor is signed in. Signed-in visitors get the docs layout
     * that sits inside your portal; everyone else gets the public, full-page layout.
     */
    signedIn: boolean;
    /** Forces the public, full-page layout even for a signed-in visitor. */
    standalonePreview: boolean;
    /** Your product's name, shown in the public layout's top bar. */
    productName: string;
    /** The loaded docs, as returned by `fetchBusinessDocs`. */
    docs: BusinessDocs;
    /** Slug of the page being shown. */
    currentSlug: string;
    /** Slug of the docs' default page, which links to the bare `/docs`. */
    defaultSlug: string;
    /** Square product icon for the top bar, or `null` for none. */
    iconUrl: string | null;
    /** Product logo for the top bar, or `null` for none. */
    logoUrl: string | null;
    /** Title shown in the page header and breadcrumb. */
    pageTitle: string;
    /** Summary shown under the page title. Optional. */
    pageDescription?: string;
    /** The page's markdown source, without frontmatter. */
    mdxSource: string;
    /** The page's headings, listed under the current page in the sidebar. */
    headings: BusinessDocsHeading[];
    /** Link to the public layout of this page, offered to signed-in visitors. */
    standaloneHref: string;
    /** Class name added to the docs root element. */
    className?: string;
    /** Overrides for how individual markdown elements render, passed to `SafeDocsMarkdown`. Optional. */
    mdxComponents?: DocsMdxComponents;
    /** Your own content placed at named spots in the docs layout. Optional. */
    slots?: BusinessDocsSlots;
    /**
     * The active collection id when the docs have collections, or `null`. Limits
     * the sidebar and pager to that collection. When omitted, it is derived from
     * `currentSlug`, then the default collection, then the first collection.
     */
    activeCollection?: string | null;
    /** The page's layout. `"codeRail"` splits the page into sections, each
     *  its prose and the code cards that follow it (the article carries
     *  `data-layout="codeRail"`); absent or `"prose"` renders one flow. */
    layout?: BusinessDocsLayout;
    /** Arranges each section of a `layout: codeRail` page (e.g. prose and code
     *  side by side). Default: one after the other, laid out by the host's CSS. */
    renderCodeRailSection?: DocsCodeRailSectionRenderer;
    /** True while the page's source is still loading: the navigation shows,
     *  and the article a loading placeholder. */
    pageLoading?: boolean;
    /** The endpoint, when the page is an endpoint of a collection generated
     *  from your API. The article then draws it instead of markdown. */
    endpoint?: DocsEndpoint;
    /** The overview, when the page is a generated API reference's overview. */
    referenceOverview?: BusinessDocsReferenceOverviewData;
    /** Draws an endpoint page. Default: `BusinessDocsEndpoint`. */
    renderEndpointPage?: BusinessDocsEndpointRenderer;
    /** Draws a generated reference's overview. Default:
     *  `BusinessDocsReferenceOverview`. */
    renderReferenceOverview?: BusinessDocsReferenceOverviewRenderer;
};
/**
 * The full docs layout for one loaded page: collection switcher, top bar
 * (public layout only), sidebar, page header, content, pager, and your slots.
 * `BusinessDocs` renders it once docs load; use it directly when you load the
 * docs yourself.
 *
 * @param props The view props.
 * @example
 * ```tsx
 * import { BusinessDocsView } from "@farthershore/farthershore-js/components";
 * import type {
 *   BusinessDocsData,
 *   BusinessDocsPage,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const docs: BusinessDocsData;
 * declare const page: BusinessDocsPage;
 *
 * export function DocsLayout({ signedIn }: { signedIn: boolean }) {
 *   const defaultSlug = docs.index.defaultPage ?? page.slug;
 *   return (
 *     <BusinessDocsView
 *       signedIn={signedIn}
 *       standalonePreview={false}
 *       productName="Acme API"
 *       docs={docs}
 *       currentSlug={page.slug}
 *       defaultSlug={defaultSlug}
 *       iconUrl={null}
 *       logoUrl="/logo.svg"
 *       pageTitle={page.title}
 *       pageDescription={page.description}
 *       mdxSource={page.mdxSource}
 *       headings={page.headings}
 *       standaloneHref={`/docs/${page.slug}?view=standalone`}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsView({ signedIn, standalonePreview, productName, docs, currentSlug, defaultSlug, iconUrl, logoUrl, pageTitle, pageDescription, mdxSource, headings, standaloneHref, className, mdxComponents, slots, activeCollection, layout, renderCodeRailSection, pageLoading, endpoint, referenceOverview, renderEndpointPage, renderReferenceOverview, }: BusinessDocsViewProps): import("react").JSX.Element;
/**
 * An empty docs layout wrapper with the right class names for the visitor's
 * layout, for loading and empty states. `BusinessDocsLoading` and
 * `BusinessDocsEmptyState` render inside it.
 *
 * @param props The wrapper props.
 * @example
 * ```tsx
 * import { BusinessDocsEmptyShell } from "@farthershore/farthershore-js/components";
 *
 * export function DocsMaintenance({ signedIn }: { signedIn: boolean }) {
 *   return (
 *     <BusinessDocsEmptyShell signedIn={signedIn} standalonePreview={false}>
 *       <p>Docs are being updated. Check back in a few minutes.</p>
 *     </BusinessDocsEmptyShell>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsEmptyShell({ signedIn, standalonePreview, className, children, }: {
    /**
     * Whether the visitor is signed in. Signed-in visitors get the docs layout
     * that sits inside your portal; everyone else gets the public, full-page layout.
     */
    signedIn: boolean;
    /** Forces the public, full-page layout even for a signed-in visitor. */
    standalonePreview: boolean;
    /** Class name added to the wrapper element. */
    className?: string;
    /** Content rendered inside the wrapper. */
    children: ReactNode;
}): import("react").JSX.Element;
