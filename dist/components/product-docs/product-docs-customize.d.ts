import { type ReactNode } from "react";
import { type DocsMdxComponents } from "./markdown.js";
/**
 * Host-supplied ReactNodes injected at named seams of the managed docs shell.
 * Each is optional and rendered verbatim — a builder adds a callout banner,
 * a sidebar footer, or a right-hand rail without re-composing the shell.
 */
export interface BusinessDocsSlots {
    /** Rendered at the very top of the shell, before the topbar/sidebar — e.g.
     *  an announcement banner spanning the full width. */
    headerBefore?: ReactNode;
    /** Rendered inside the sidebar's bottom region, below the nav — e.g. a
     *  support link or version badge. */
    sidebarFooter?: ReactNode;
    /** Rendered as a right-hand rail alongside the article — e.g. an on-this-
     *  page TOC or a "was this helpful?" widget. */
    asideRail?: ReactNode;
}
/**
 * The parsed shape of ONE docs page — what single-page mode resolves and what
 * `<BusinessDocsPageBody>` renders. A subset of the full page-ready state, with
 * the shell-only fields (nav index, pager, mode) dropped.
 */
export interface BusinessDocsPage {
    /** The page's slug within the docs tree. */
    slug: string;
    /** Frontmatter title, falling back to the index entry's title. */
    title: string;
    /** Frontmatter description (or the index entry's), if any. */
    description?: string;
    /** The page body with frontmatter stripped — the markdown/MDX source. */
    mdxSource: string;
    /** Extracted h2/h3 headings (for a custom on-this-page rail). */
    headings: import("./product-docs-mdx.js").BusinessDocsHeading[];
    /** Parsed frontmatter (title/description/layout/previous/next). */
    frontmatter: import("./product-docs-mdx.js").BusinessDocsFrontmatter;
    /** The resolved layout: the frontmatter's, else the page's `_index.yaml`
     *  entry's. `"codeRail"` lays the body out in code-rail sections. */
    layout?: import("./product-docs-index.js").BusinessDocsLayout;
    /** Set when the page is an endpoint of a collection generated from your
     *  API: its content is this endpoint, not `mdxSource` (which is empty). */
    endpoint?: import("../docs-chrome/reference-model.js").DocsEndpoint;
    /** Set when the page is a generated API reference's overview: its content
     *  is this overview, not `mdxSource` (which is empty). */
    referenceOverview?: import("./api-reference-document.js").BusinessDocsReferenceOverviewData;
}
export interface BusinessDocsPageBodyProps {
    /** The resolved single docs page (the shape `<BusinessDocs>` renders), or
     *  one assembled by hand. */
    page: BusinessDocsPage;
    /** Overrides for how individual markdown elements render, passed to `SafeDocsMarkdown`. Optional. */
    mdxComponents?: DocsMdxComponents;
    /**
     * Show the title/description hero above the body.
     * @default true
     */
    showHero?: boolean;
    /**
     * Show the copy-markdown page action in the hero. Has no effect when
     * `showHero` is false.
     * @default true
     */
    showPageActions?: boolean;
    /** Appended to the body root className. */
    className?: string;
    /** Arranges each section of a `layout: codeRail` page (see
     *  `SafeDocsMarkdown`). Optional. */
    renderCodeRailSection?: import("./markdown.js").DocsCodeRailSectionRenderer;
}
/**
 * Renders one docs page's content, with its title, description, markdown, and
 * code cards, but no sidebar, top bar, or pager. Use it to place a single docs
 * page inside a layout of your own.
 *
 * The root carries `.fs-docs-page-body` and the markdown sits inside
 * `.fs-docs-prose`, so your docs stylesheet still applies. Everything around it
 * is yours.
 *
 * @param props The page body props.
 * @example
 * ```tsx
 * import { BusinessDocsPageBody } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsPage } from "@farthershore/farthershore-js/components";
 *
 * declare const page: BusinessDocsPage;
 *
 * export function ChangelogPanel() {
 *   return (
 *     <aside className="changelog">
 *       <BusinessDocsPageBody page={page} showPageActions={false} />
 *     </aside>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsPageBody({ page, mdxComponents, showHero, showPageActions, className, renderCodeRailSection, }: BusinessDocsPageBodyProps): import("react").JSX.Element;
