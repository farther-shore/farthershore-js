import { type ReactNode } from "react";
import { type DocsLanguage, type DocsLanguageTab } from "./language.js";
export type DocsLanguageCoverageProps = {
    /** Class for the coverage line ("Examples on this page are in …"). */
    className?: string;
    /**
     * The page's code groups as tab lists, read from the page source —
     * including groups inside `<LangBlock>`s the reader's language hides. Pass
     * them: a hidden `<LangBlock>` renders nothing, so its groups count toward
     * the line ONLY through this list, and with it the line (or the per-group
     * notes) is right in the server render. Without it, only the groups that
     * render are known, once they mount.
     */
    groups?: ReadonlyArray<ReadonlyArray<DocsLanguageTab>>;
    /** The page content. */
    children?: ReactNode;
};
/**
 * "Examples on this page are in Node.js and Go".
 *
 * @param languages The languages the page's examples are in.
 * @returns The coverage line.
 * @category Docs
 */
export declare function coverageLineText(languages: ReadonlyArray<DocsLanguage>): string;
/**
 * Wrap a page's content. When none of its code groups has the reader's
 * language, one line at the top says which languages the examples are in
 * (and the groups drop their own "Not available in …" notes). On a site with
 * a language choice it also holds the page's one polite live region, which
 * announces the reader's own language changes ("Showing examples in Go.").
 * With ≤1 declared language it renders `children` only.
 *
 * @param props The coverage props.
 * @example
 * ```tsx
 * import {
 *   DocsLanguageCoverage,
 *   DocsLanguageProvider,
 * } from "@farthershore/farthershore-js/components/docs-chrome";
 * import type { DocsLanguageContextValue } from "@farthershore/farthershore-js/components/docs-chrome";
 * import type { ReactNode } from "react";
 *
 * declare const language: DocsLanguageContextValue;
 *
 * export function DocsPage({ children }: { children: ReactNode }) {
 *   return (
 *     <DocsLanguageProvider value={language}>
 *       <DocsLanguageCoverage className="docs-coverage">{children}</DocsLanguageCoverage>
 *     </DocsLanguageProvider>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function DocsLanguageCoverage({ className, groups: prefill, children, }: DocsLanguageCoverageProps): import("react").JSX.Element;
export type UseDocsCodeGroupResult = {
    /**
     * The selected tab, or `null` when the language has no say (no active
     * language / a single-language site) and the group keeps its own default.
     */
    selectedIndex: number | null;
    /**
     * The active language when this group has no variant for it AND the page
     * isn't already saying so in its coverage line — show "Not available in
     * <label>" as plain text in the group.
     */
    missingLanguage: DocsLanguage | null;
    /**
     * The languages the page's examples are in, when this group lacks the
     * active language and the page's coverage line already says so. A view
     * shown away from the page (an expanded code view) repeats that line.
     */
    coverageGap: ReadonlyArray<DocsLanguage> | null;
    /**
     * Select a tab. A tab in one of the site's languages switches the whole
     * site's language (every group follows); any other tab switches only this
     * group, until the language next changes. Pass the tab element so the page
     * scrolls to keep it under the pointer when other groups change height
     * (focus it with `preventScroll` so the two don't fight).
     */
    selectTab: (index: number, tabElement?: HTMLElement | null) => void;
};
/**
 * Tab selection for one code group, synced through the docs language
 * context: every tab is shown, the active language's variant is selected,
 * and a missing variant is reported rather than papered over.
 */
export declare function useDocsCodeGroup(tabs: ReadonlyArray<DocsLanguageTab>): UseDocsCodeGroupResult;
/**
 * Scroll by however far `element` moved from `previousTop`.
 *
 * @param element The element to keep in place.
 * @param previousTop Its `getBoundingClientRect().top` before the change.
 * @category Docs
 */
export declare function keepElementInPlace(element: HTMLElement, previousTop: number): void;
export type LangBlockProps = {
    /** One language id or a comma-separated list (e.g. "go,node"). */
    lang: string;
    /** Content shown when the active language matches `lang`. */
    children?: ReactNode;
};
/**
 * Render `children` only when the active docs language matches `lang` (a single
 * id or a comma-separated allow-list). With no active language (the docs
 * declare none / unprovided) the content renders: there is no choice to make,
 * so nothing is hidden. A hidden block renders nothing; its code groups count
 * toward the page's coverage line through `<DocsLanguageCoverage groups>`.
 *
 * @param props The block props.
 * @example
 * ```tsx
 * import {
 *   DocsLanguageProvider,
 *   LangBlock,
 * } from "@farthershore/farthershore-js/components/docs-chrome";
 * import type { DocsLanguageContextValue } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * declare const language: DocsLanguageContextValue;
 *
 * export function InstallSteps() {
 *   return (
 *     <DocsLanguageProvider value={language}>
 *       <LangBlock lang="node,go">
 *         <p>Set FS_API_KEY in your environment before you start the server.</p>
 *       </LangBlock>
 *     </DocsLanguageProvider>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function LangBlock({ lang, children }: LangBlockProps): import("react").JSX.Element | null;
/**
 * Focus a code tab chosen by keyboard without letting the browser scroll the
 * page (the scroll anchor keeps the tab in place), then scroll its tab strip
 * — the nearest horizontally scrolling ancestor — just enough to show it.
 *
 * @param tab The tab element to focus. Nothing happens when it is missing.
 * @category Docs
 */
export declare function focusCodeTab(tab: HTMLElement | null | undefined): void;
