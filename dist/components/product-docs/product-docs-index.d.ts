import type { DocsLanguage } from "../docs-chrome/index.js";
export type BusinessDocsLayout = "prose" | "codeRail";
export type BusinessDocsPageEntry = {
    /** The page slug, used in its URL. In a docs set with collections it starts with the collection id. */
    slug: string;
    /** The page title shown in navigation. */
    title: string;
    /** Short page summary. */
    description?: string;
    /** Icon name shown next to the page in navigation. */
    icon?: string;
    /** Short label shown next to the page title in navigation. An HTTP method
     *  (`GET`) draws a method badge instead, as on API reference pages. */
    badge?: string;
    /** The page's layout: `"prose"` or `"codeRail"`. */
    layout?: BusinessDocsLayout;
    /** When true, the page is reachable by URL but left out of navigation, search, and the pager. */
    hidden?: boolean;
};
export type BusinessDocsNavGroup = {
    /** The group heading in navigation. Defaults to "Docs". */
    title: string;
    /** Icon name shown next to the group heading. */
    icon?: string;
    /** The group's pages, in order. */
    pages: BusinessDocsPageEntry[];
};
/**
 * A collection is a self-contained docs bundle (its own navigation + pages).
 * When an index declares `collections`, page slugs are QUALIFIED with the
 * collection id (`<id>/<slug>`) — so the collection is simply the first segment
 * of an ordinary slug and all routing/href/fetch machinery keeps working.
 */
export type BusinessDocsCollection = {
    /** Stable collection id, used as the first segment of its page slugs. */
    id: string;
    /** Label shown in the collection switcher. */
    label: string;
    /** Optional tab image, rendered as an `<img src>` — an absolute/root-relative
     *  URL or data: URI (bare tokens are dropped by the reader). */
    icon?: string;
    /** The collection's landing page (a qualified `<id>/<slug>`). */
    defaultPage: string;
    /** The collection's navigation groups. */
    navigation: BusinessDocsNavGroup[];
    /** Flattened qualified slugs, in navigation order. */
    pages: string[];
    /**
     * Set when the collection is generated from the business contract
     * (`generate: contract`): its pages are the API reference (an overview and
     * one page per endpoint), read from `api-reference.json`, not written
     * pages. Until that is loaded its navigation and pages are empty.
     */
    generate?: "contract";
    /** A generated collection's heading above its pages (default: its label). */
    title?: string;
};
export type BusinessDocsIndex = {
    /** The docs title. Used as the sidebar's accessible label. */
    title?: string;
    /** The docs summary. */
    description?: string;
    /** Slug of the page `/docs` opens. Defaults to the first page. */
    defaultPage?: string;
    /** The docs version string, as published. */
    version?: string;
    /** Declared selectable languages (absent = single-language docs). */
    languages?: DocsLanguage[];
    /** The language selected by default. Always one of `languages`. */
    defaultLanguage?: string;
    /** Navigation groups. Empty when the docs use `collections`. */
    navigation: BusinessDocsNavGroup[];
    /** Every page slug, in navigation order, without duplicates. */
    pages: string[];
    /**
     * Optional split into several docs sets ("collections"), each with its own
     * navigation. When present, top-level `navigation` is empty and
     * `pages`/`defaultPage` span every collection.
     */
    collections?: BusinessDocsCollection[];
    /** The collection shown by default (a valid `collections[].id`). */
    defaultCollection?: string;
};
/**
 * Parses the YAML source of a docs index into navigation, pages, and defaults.
 * Parsing is lenient: invalid pages, groups, languages, and collections are
 * dropped rather than rejected.
 *
 * A page without a slug or title, or with an unsafe slug (empty, `.`, `..`, or
 * backslash segments), is dropped, as is any group left with no pages. An
 * unknown `defaultPage` falls back to the first page.
 *
 * @param source The index YAML text.
 * @returns The parsed docs index.
 * @example
 * ```ts
 * import { parseBusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * const index = parseBusinessDocsIndex(`
 * title: Acme API
 * navigation:
 *   - title: Getting started
 *     pages:
 *       - slug: introduction
 *         title: Introduction
 * `);
 * // index.pages => ["introduction"]
 * ```
 * @category Docs
 */
export declare function parseBusinessDocsIndex(source: string): BusinessDocsIndex;
/**
 * Lists every page entry in a docs index, in navigation order. With
 * collections, it lists the pages of every collection in turn. Hidden pages
 * are included.
 *
 * @param index The docs index, or any object with its `navigation` and `collections`.
 * @returns Every page entry, in navigation order.
 * @example
 * ```ts
 * import { flattenBusinessDocsPages } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * const titles = flattenBusinessDocsPages(index).map((page) => page.title);
 * ```
 * @category Docs
 */
export declare function flattenBusinessDocsPages(index: Pick<BusinessDocsIndex, "navigation" | "collections">): BusinessDocsPageEntry[];
/**
 * Finds a page entry in a docs index by its slug.
 *
 * @param index The docs index.
 * @param slug The page slug to look up.
 * @returns The page entry, or `null` when no page has that slug.
 * @example
 * ```ts
 * import { findBusinessDocsPage } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * const page = findBusinessDocsPage(index, "guides/quickstart");
 * document.title = page?.title ?? "Documentation";
 * ```
 * @category Docs
 */
export declare function findBusinessDocsPage(index: BusinessDocsIndex, slug: string): BusinessDocsPageEntry | null;
