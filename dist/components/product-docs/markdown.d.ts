import { type ReactNode } from "react";
import type { Components } from "react-markdown";
import type { BusinessDocsLayout } from "./product-docs-index.js";
/**
 * The MDX/markdown component-override map a builder threads into
 * `<BusinessDocs mdxComponents=… />` (or `<BusinessDocsPageBody>` /
 * `SafeDocsMarkdown` directly): a map of HTML/markdown tag → React component.
 * It is `react-markdown`'s `Components` type, surfaced here so a builder types
 * an override without importing the renderer dependencies directly. Any tag not in the
 * map keeps its managed rendering (heading anchors, host-router links, copy-able
 * fenced code). */
export type DocsMdxComponents = Components;
/**
 * One section of a `layout: codeRail` page, ready to arrange: `prose` is the
 * section's prose (`.fs-docs-code-rail-prose`) and `rail` the code that
 * follows it (`.fs-docs-code-rail`), or `null` when the section has no code.
 */
export type DocsCodeRailSectionParts = {
    /** 0-based, in document order. */
    index: number;
    prose: ReactNode;
    rail: ReactNode | null;
};
/**
 * Arranges one `layout: codeRail` section, e.g. prose and rail as two
 * columns. Its result goes inside the section's `.fs-docs-code-rail-section`
 * element. Without one, the prose and the rail render one after the other
 * (document order) and the host's CSS lays them out.
 */
export type DocsCodeRailSectionRenderer = (section: DocsCodeRailSectionParts) => ReactNode;
/**
 * Starts loading the markdown renderer when a surface that will render
 * markdown mounts, so it arrives alongside the content rather than after it.
 * @internal Used by the managed legal and docs surfaces.
 */
export declare function usePreloadMarkdown(): void;
export declare function reactNodeToText(node: ReactNode): string;
/**
 * Groups fenced code blocks in a docs page into one tabbed code card, one tab
 * per block, labeled by each block's language. Write `<CodeGroup>` in your
 * page source; the docs renderer turns it into a code card.
 *
 * Rendered directly from React, the component itself renders nothing. It is
 * exported so you can reference it in a custom `mdxComponents` map.
 *
 * @param props The code group props.
 * @returns Always `null`; the docs renderer builds the code card from the page source.
 * @example
 * ```tsx
 * import { SafeDocsMarkdown } from "@farthershore/farthershore-js/components";
 *
 * const ticks = "`".repeat(3);
 * const source = [
 *   '<CodeGroup title="Install the SDK">',
 *   `${ticks}node`,
 *   "npm install @acme/sdk",
 *   ticks,
 *   `${ticks}python`,
 *   "pip install acme-sdk",
 *   ticks,
 *   "</CodeGroup>",
 * ].join("\n");
 *
 * export function InstallPage() {
 *   return <SafeDocsMarkdown source={source} />;
 * }
 * ```
 * @category Docs
 */
export declare function CodeGroup(props: {
    /** The fenced code blocks, one per tab. */
    children?: import("react").ReactNode;
    /** Title shown on the code card. Defaults to "Code". */
    title?: string;
}): null;
/**
 * Catches an error thrown while rendering markdown and shows your fallback
 * instead of crashing the page. Wrap a `LegalMarkdown` or custom markdown
 * renderer in it.
 *
 * @param props The boundary props.
 * @example
 * ```tsx
 * import {
 *   LegalMarkdown,
 *   MarkdownErrorBoundary,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function TermsPage({ source }: { source: string }) {
 *   return (
 *     <MarkdownErrorBoundary
 *       renderError={() => <p>These terms could not be displayed. Please try again later.</p>}
 *       onError={(error) => console.error(error)}
 *     >
 *       <LegalMarkdown source={source} />
 *     </MarkdownErrorBoundary>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function MarkdownErrorBoundary({ renderError, onError, children, }: {
    /** Renders the fallback shown in place of the content that failed. Receives the thrown error. */
    renderError: (error: Error) => ReactNode;
    /** Called with the thrown error, for example to report it. Optional. */
    onError?: (error: Error) => void;
    /** The markdown content to protect. */
    children: ReactNode;
}): import("react").JSX.Element;
/**
 * Renders one docs page's markdown source, including code cards, language
 * blocks, heading anchors, and copyable code blocks. If rendering fails it
 * shows a "This page couldn't be displayed" message instead of crashing the
 * page.
 *
 * Give it a `key` of the page slug so the error state resets when the reader
 * moves to another page. Tables and other GitHub-flavored markdown are
 * supported; raw HTML is never rendered as HTML.
 *
 * @param props The markdown props.
 * @example
 * ```tsx
 * import { SafeDocsMarkdown } from "@farthershore/farthershore-js/components";
 *
 * export function DocsArticle({ slug, source }: { slug: string; source: string }) {
 *   return (
 *     <SafeDocsMarkdown
 *       key={slug}
 *       source={source}
 *       components={{
 *         table: ({ children }) => (
 *           <div className="table-scroll">
 *             <table>{children}</table>
 *           </div>
 *         ),
 *       }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function SafeDocsMarkdown({ source, components, layout, renderCodeRailSection, }: {
    /** The page's markdown source, without frontmatter. */
    source: string;
    /**
     * Overrides for how individual markdown elements render, merged over the
     * built-in renderers. Elements you do not override keep their heading
     * anchors, router links, and copyable code blocks. Optional.
     */
    components?: Components;
    /**
     * The page's layout. `"codeRail"` splits the page into sections, each its
     * prose and the code cards that follow it (`.fs-docs-code-rail-*`),
     * arranged by `renderCodeRailSection` (default: one after the other);
     * anything else renders the page as one flow. Optional.
     */
    layout?: BusinessDocsLayout;
    /** Arranges each section of a `layout: codeRail` page. */
    renderCodeRailSection?: DocsCodeRailSectionRenderer;
}): import("react").JSX.Element;
/**
 * Renders a legal document's markdown, such as your terms or privacy policy,
 * with heading anchors and GitHub-flavored markdown (tables, lists, links). It
 * has no code cards and no element overrides.
 *
 * JSX-style comments in the source are removed before rendering.
 *
 * @param props The markdown props.
 * @example
 * ```tsx
 * import { LegalMarkdown } from "@farthershore/farthershore-js/components";
 *
 * export function PrivacyPolicy({ source }: { source: string }) {
 *   return (
 *     <article className="legal">
 *       <LegalMarkdown source={source} />
 *     </article>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function LegalMarkdown({ source, }: {
    /** The document's markdown source. */
    source: string;
}): import("react").JSX.Element;
