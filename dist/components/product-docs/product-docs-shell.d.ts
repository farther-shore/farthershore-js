import { type ReactNode } from "react";
import type { BusinessDocsIndex, BusinessDocsPageEntry } from "./product-docs-index.js";
import type { BusinessDocsCodeBlock, BusinessDocsHeading } from "./product-docs-mdx.js";
export declare function cn(...parts: Array<string | false | null | undefined>): string;
/** Copy `value` to the clipboard (the shared docs-chrome copy: the Clipboard
 *  API, else a throwaway selection that never paints). Resolves whether the
 *  copy worked. */
export declare function copyText(value: string): Promise<boolean>;
/** What a copy button shows after a click: nothing yet, done, or failed. */
export type CopyFeedback = "idle" | "copied" | "failed";
/** Shown (and announced) when a copy fails, instead of a false "Copied". */
export declare const COPY_FAILED_LABEL = "Couldn't copy. Select the text and copy it.";
/**
 * A copy button's feedback: `copy(value)` copies and shows `copied` or
 * `failed` for a moment, so a failed copy is never reported as done.
 */
export declare function useCopyFeedback(): {
    state: CopyFeedback;
    /** Counts copies, so a repeated result is announced again. */
    attempt: number;
    copy: (value: string) => Promise<void>;
};
/**
 * A copy button's result for screen readers (WCAG 4.1.3): a polite status
 * region that is always mounted, with each result in a freshly keyed
 * element so the same result twice is announced twice.
 */
export declare function CopyStatus({ state, attempt, copied, }: {
    state: CopyFeedback;
    attempt: number;
    copied?: string;
}): import("react").JSX.Element;
/** The glyph for a copy button in `state`. */
export declare function CopyFeedbackIcon({ state }: {
    state: CopyFeedback;
}): import("react").JSX.Element;
/**
 * Page actions for a docs page: a "Copy markdown" button, and an optional link
 * that opens the page's public layout in a new tab.
 *
 * @param props The page action props.
 * @example
 * ```tsx
 * import { BusinessDocsPageActions } from "@farthershore/farthershore-js/components";
 *
 * export function PageHeader({ title, source }: { title: string; source: string }) {
 *   return (
 *     <header>
 *       <h1>{title}</h1>
 *       <BusinessDocsPageActions
 *         markdown={source}
 *         standaloneHref="/docs/quickstart?view=standalone"
 *       />
 *     </header>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsPageActions({ markdown, standaloneHref, }: {
    /** The page's markdown source, copied to the clipboard by "Copy markdown". */
    markdown: string;
    /** Link to the page's public layout, opened in a new tab. Omit or pass `null` to hide it. */
    standaloneHref?: string | null;
}): import("react").JSX.Element;
/**
 * The docs navigation tree: groups of page links, with the current page's
 * section headings listed under it. Hidden pages are left out; pages are
 * never filtered by language.
 *
 * Any number of groups can be open at once, and the group holding the current
 * page opens automatically.
 *
 * @param props The navigation props.
 * @example
 * ```tsx
 * import { BusinessDocsNav } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsNavPanel({ slug }: { slug: string }) {
 *   return <BusinessDocsNav index={index} currentSlug={slug} />;
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsNav({ index, currentSlug, collapsed, onNavigate, collapsibleGroups, view, headings, }: {
    /** The docs index whose navigation to show. */
    index: BusinessDocsIndex;
    /** Slug of the page being shown. */
    currentSlug: string;
    /**
     * Render the narrow, icon-only navigation (page titles become tooltips and
     * section headings are hidden).
     * @default false
     */
    collapsed?: boolean;
    /** Called when the reader clicks a link, for example to close a drawer. Optional. */
    onNavigate?: () => void;
    /**
     * Let readers open and close each group. When false, every group is always open.
     * @default true
     */
    collapsibleGroups?: boolean;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
    /** The current page's headings, listed under it in the navigation. Optional. */
    headings?: BusinessDocsHeading[];
}): import("react").JSX.Element;
/**
 * The docs sidebar: search, navigation, and an optional collapse button and
 * footer. There is no language picker; readers choose a language on a code
 * block's own tabs.
 *
 * @param props The sidebar props.
 * @example
 * ```tsx
 * import { BusinessDocsSidebar } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsSidebar({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsSidebar
 *       title={index.title ?? "Documentation"}
 *       index={index}
 *       currentSlug={slug}
 *       collapsible
 *       showFooter={false}
 *       extraFooter={<a href="/support">Contact support</a>}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsSidebar({ title, index, currentSlug, collapsible, showSearch, showFooter, view, headings, extraFooter, }: {
    /** The sidebar's accessible label, usually the docs title. */
    title: string;
    /** The docs summary. Accepted but not currently displayed. */
    description?: string | null;
    /** The docs index whose navigation to show. */
    index: BusinessDocsIndex;
    /** Slug of the page being shown. */
    currentSlug: string;
    /**
     * Show a button that collapses the sidebar to icons. The reader's choice is
     * remembered in the browser.
     * @default false
     */
    collapsible?: boolean;
    /**
     * Show the docs search button at the top of the sidebar.
     * @default true
     */
    showSearch?: boolean;
    /**
     * Show the "Powered by Farther Shore" footer.
     * @default true
     */
    showFooter?: boolean;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
    /** The current page's headings, listed under it in the navigation. Optional. */
    headings?: BusinessDocsHeading[];
    /** Your own content rendered at the bottom of the sidebar, below the
     *  navigation. Hidden while the sidebar is collapsed. Optional. */
    extraFooter?: ReactNode;
}): import("react").JSX.Element;
/**
 * The top bar of the public docs layout: your brand (linking to the default
 * docs page), a mobile "Browse docs" menu, and a "Back to portal" link.
 *
 * `BusinessDocsView` shows it only in the public, full-page layout; inside your
 * portal, your own header takes its place.
 *
 * @param props The top bar props.
 * @example
 * ```tsx
 * import { BusinessDocsTopBar } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function PublicDocsHeader({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsTopBar
 *       productName="Acme API"
 *       index={index}
 *       currentSlug={slug}
 *       logoUrl="/logo.svg"
 *       view="standalone"
 *       signedIn={false}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsTopBar({ productName, index, currentSlug, iconUrl, logoUrl, view, signedIn, }: {
    /** Your product's name, shown next to the icon when there is no logo, and used as the logo's alt text. */
    productName: string;
    /** The docs index whose navigation to show. */
    index: BusinessDocsIndex;
    /** Slug of the page being shown. */
    currentSlug: string;
    /** Square product icon shown before the name. Optional. */
    iconUrl?: string | null;
    /** Product logo shown in place of the name. Optional. */
    logoUrl?: string | null;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
    /** Whether the visitor is signed in. "Back to portal" links to `/dashboard` when true, `/` otherwise. */
    signedIn: boolean;
}): import("react").JSX.Element;
/**
 * A "Search docs" button that opens a search dialog over page titles,
 * descriptions, group names, and slugs. Readers can also press `/` to open it. Shows
 * up to 8 results, skipping hidden pages. Pages are never filtered by
 * language.
 *
 * @param props The search props.
 * @example
 * ```tsx
 * import { BusinessDocsSearch } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function HeaderSearch() {
 *   return <BusinessDocsSearch index={index} />;
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsSearch({ index, view, }: {
    /** The docs index to search. */
    index: BusinessDocsIndex;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
}): import("react").JSX.Element;
/**
 * A "Browse docs" button that opens the docs navigation in a full-screen
 * panel, for small screens. The panel closes when the reader
 * picks a page.
 *
 * @param props The mobile navigation props.
 * @example
 * ```tsx
 * import { BusinessDocsMobileNav } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function MobileDocsMenu({ slug }: { slug: string }) {
 *   return <BusinessDocsMobileNav index={index} currentSlug={slug} />;
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsMobileNav({ index, currentSlug, view, }: {
    /** The docs index whose navigation to show. */
    index: BusinessDocsIndex;
    /** Slug of the page being shown. */
    currentSlug: string;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
}): import("react").JSX.Element;
/**
 * A tabbed code card with a copy button, as rendered for `<CodeBlock>` and
 * `<CodeGroup>` in docs pages. Every tab always shows. When a docs language is
 * active it only picks the selected tab, and choosing a language tab sets the
 * docs language for every code block. A card with language tabs but none for
 * the active language keeps its first tab and shows a "Not available in
 * {label}" note.
 *
 * When the card has a `response` tab or a `status`, a strip under the code
 * shows the status (default "200 OK"), latency, tokens, cost, and method and
 * endpoint.
 *
 * @param props The code card props.
 * @example
 * ```tsx
 * import { BusinessDocsCodeCard } from "@farthershore/farthershore-js/components";
 *
 * export function CreateWidgetExample() {
 *   return (
 *     <BusinessDocsCodeCard
 *       block={{
 *         title: "Create a widget",
 *         method: "POST",
 *         endpoint: "/v1/widgets",
 *         tabs: [
 *           { label: "curl", code: "curl -X POST https://api.acme.dev/v1/widgets" },
 *           { label: "node", code: "await acme.widgets.create();" },
 *         ],
 *       }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsCodeCard({ block, }: {
    /** The card's title, tabs, and optional response details. */
    block: BusinessDocsCodeBlock;
}): import("react").JSX.Element | null;
/**
 * "Previous" and "Next" links to the neighboring docs pages. Hidden pages are
 * skipped; pages are never filtered by language. Renders nothing
 * when the current page has no neighbors or is not in `pages`.
 *
 * @param props The pager props.
 * @example
 * ```tsx
 * import {
 *   BusinessDocsPager,
 *   flattenBusinessDocsPages,
 * } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsFooter({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsPager
 *       pages={flattenBusinessDocsPages(index)}
 *       current={slug}
 *       defaultSlug={index.defaultPage}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessDocsPager({ pages, current, defaultSlug, view, }: {
    /** All pages in reading order, for example from `flattenBusinessDocsPages`. */
    pages: BusinessDocsPageEntry[];
    /** Slug of the page being shown. */
    current: string;
    /** Slug of the docs' default page, which links to the bare `/docs`. Optional. */
    defaultSlug?: string | null;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
}): import("react").JSX.Element | null;
