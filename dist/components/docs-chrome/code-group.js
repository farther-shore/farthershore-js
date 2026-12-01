"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// Code groups that follow ONE docs language, plus the page-level pieces that
// go with them: the coverage line ("Examples on this page are in Node.js"),
// a single polite live region that announces the reader's language changes,
// and `<LangBlock>`.
//
// A group rendered outside `<DocsLanguageCoverage>` still syncs; it just
// reports a missing variant on its own (there is no page to summarize for).
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { useDocsLanguage } from "./language-context.js";
import { codeGroupLanguages, codeTabLanguage, isLangBlockVisible, joinLanguageLabels, pageLanguageCoverageGap, selectCodeGroupTab, } from "./language.js";
// Layout effects measure before paint on the client; the server has no
// layout, and React warns about useLayoutEffect there.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** How long a recorded scroll anchor stays usable: the language change it
 *  waits for lands within a frame or two of the click. */
const SCROLL_ANCHOR_TTL_MS = 1000;
const DocsCodeCoverageCtx = createContext(null);
/**
 * "Examples on this page are in Node.js and Go".
 *
 * @param languages The languages the page's examples are in.
 * @returns The coverage line.
 * @category Docs
 */
export function coverageLineText(languages) {
    return `Examples on this page are in ${joinLanguageLabels(languages)}`;
}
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
export function DocsLanguageCoverage({ className, groups: prefill, children, }) {
    const { activeLanguage, languages, changeCount = 0 } = useDocsLanguage();
    const [registered, setRegistered] = useState(() => new Map());
    const [mounted, setMounted] = useState(false);
    const register = useCallback((key, groupLanguages) => {
        const value = groupLanguages.join(",");
        setRegistered((current) => {
            if (current.get(key) === value)
                return current;
            const next = new Map(current);
            next.set(key, value);
            return next;
        });
        return () => setRegistered((current) => {
            if (!current.has(key))
                return current;
            const next = new Map(current);
            next.delete(key);
            return next;
        });
    }, []);
    // Groups register in their own layout effects, which run before this one:
    // by now the page's groups are known, still before the first paint.
    useIsomorphicLayoutEffect(() => setMounted(true), []);
    const known = prefill !== undefined || mounted;
    const gap = useMemo(() => {
        if (!known)
            return null;
        // The host's list is the page source; registered groups (custom
        // components it couldn't read) add to it.
        const groupLanguages = [
            ...(prefill ?? []).map((tabs) => codeGroupLanguages(tabs, languages)),
            ...(mounted
                ? [...registered.values()].map((value) => value ? value.split(",") : [])
                : []),
        ];
        return pageLanguageCoverageGap(groupLanguages, activeLanguage, languages);
    }, [known, prefill, mounted, registered, activeLanguage, languages]);
    const value = useMemo(() => ({ register, known, gap }), [register, known, gap]);
    const line = gap ? coverageLineText(gap) : null;
    const announcement = useLanguageAnnouncement(changeCount, activeLanguage, languages, line);
    return (_jsxs(DocsCodeCoverageCtx.Provider, { value: value, children: [languages.length > 1 ? (_jsx("div", { className: "fs-sr-only", role: "status", "aria-live": "polite", children: announcement })) : null, line ? _jsx("p", { className: className, children: line }) : null, children] }));
}
/** The live-region text: empty until the reader changes the language in
 *  this tab, then "Showing examples in Go." plus the coverage line when it
 *  applies. A restore on hydration or another tab's change stays silent. */
function useLanguageAnnouncement(changeCount, activeLanguage, languages, line) {
    const [message, setMessage] = useState("");
    const announced = useRef(changeCount);
    useEffect(() => {
        if (announced.current === changeCount)
            return;
        announced.current = changeCount;
        const label = languages.find((language) => language.id === activeLanguage)?.label;
        if (!label)
            return;
        setMessage(line
            ? `Showing examples in ${label}. ${line}.`
            : `Showing examples in ${label}.`);
    }, [changeCount, activeLanguage, languages, line]);
    return message;
}
/**
 * Tab selection for one code group, synced through the docs language
 * context: every tab is shown, the active language's variant is selected,
 * and a missing variant is reported rather than papered over.
 */
export function useDocsCodeGroup(tabs) {
    const { activeLanguage, languages, setLanguage } = useDocsLanguage();
    const coverage = useContext(DocsCodeCoverageCtx);
    const key = useId();
    // A tab the reader picked in THIS group, for the language it was picked
    // under: a terminal/response tab, a second tab of the active language, or
    // the exact tab that switched the language. Other languages drop it.
    const [localPick, setLocalPick] = useState(null);
    const [pickLanguage, setPickLanguage] = useState(activeLanguage);
    if (pickLanguage !== activeLanguage) {
        setPickLanguage(activeLanguage);
        if (localPick && localPick.language !== activeLanguage)
            setLocalPick(null);
    }
    const selection = useMemo(() => selectCodeGroupTab(tabs, activeLanguage, languages), [tabs, activeLanguage, languages]);
    // Tell the page which languages this group covers.
    const groupLanguages = useMemo(() => codeGroupLanguages(tabs, languages).join(","), [tabs, languages]);
    const register = coverage?.register;
    useIsomorphicLayoutEffect(() => {
        if (!register)
            return;
        return register(key, groupLanguages ? groupLanguages.split(",") : []);
    }, [register, key, groupLanguages]);
    // Keep the clicked tab where it was on screen while every group re-renders
    // (a group above may grow or shrink when its code changes). The anchor is
    // only good for the change it was recorded for.
    const anchor = useRef(null);
    useIsomorphicLayoutEffect(() => {
        const pending = anchor.current;
        anchor.current = null;
        if (!pending ||
            pending.language !== activeLanguage ||
            !pending.element.isConnected ||
            Date.now() - pending.at > SCROLL_ANCHOR_TTL_MS) {
            return;
        }
        keepElementInPlace(pending.element, pending.top);
    }, [activeLanguage]);
    const selectTab = useCallback((index, tabElement) => {
        const tab = tabs[index];
        if (!tab)
            return;
        const lang = selection.selectedIndex === null
            ? null
            : codeTabLanguage(tab, languages);
        if (lang !== null &&
            lang !== activeLanguage &&
            languages.some((language) => language.id === lang)) {
            anchor.current = tabElement
                ? {
                    element: tabElement,
                    top: tabElement.getBoundingClientRect().top,
                    language: lang,
                    at: Date.now(),
                }
                : null;
            // This group shows the exact tab clicked (a second tab of that
            // language included); the others show their first variant.
            setLocalPick({ index, language: lang });
            setLanguage(lang);
            return;
        }
        setLocalPick({ index, language: activeLanguage });
    }, [tabs, selection.selectedIndex, languages, activeLanguage, setLanguage]);
    if (selection.selectedIndex === null) {
        return {
            selectedIndex: null,
            missingLanguage: null,
            coverageGap: null,
            selectTab,
        };
    }
    const picked = localPick &&
        localPick.language === activeLanguage &&
        localPick.index < tabs.length
        ? localPick.index
        : selection.selectedIndex;
    // Inside a page whose groups are known, the page's coverage line replaces
    // this group's note; before they are known (no host list, server render)
    // the group reports on its own.
    const pageGap = coverage?.known ? coverage.gap : null;
    return {
        selectedIndex: picked,
        missingLanguage: pageGap ? null : selection.missingLanguage,
        coverageGap: pageGap && selection.missingLanguage ? pageGap : null,
        selectTab,
    };
}
/**
 * Scroll by however far `element` moved from `previousTop`.
 *
 * @param element The element to keep in place.
 * @param previousTop Its `getBoundingClientRect().top` before the change.
 * @category Docs
 */
export function keepElementInPlace(element, previousTop) {
    const moved = element.getBoundingClientRect().top - previousTop;
    if (moved !== 0 && typeof window !== "undefined")
        window.scrollBy(0, moved);
}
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
export function LangBlock({ lang, children }) {
    const { activeLanguage } = useDocsLanguage();
    if (!isLangBlockVisible(lang, activeLanguage))
        return null;
    return _jsx(_Fragment, { children: children });
}
/**
 * Focus a code tab chosen by keyboard without letting the browser scroll the
 * page (the scroll anchor keeps the tab in place), then scroll its tab strip
 * — the nearest horizontally scrolling ancestor — just enough to show it.
 *
 * @param tab The tab element to focus. Nothing happens when it is missing.
 * @category Docs
 */
export function focusCodeTab(tab) {
    if (!tab)
        return;
    tab.focus({ preventScroll: true });
    let strip = tab.parentElement;
    while (strip && strip !== document.body) {
        if (strip.scrollWidth > strip.clientWidth)
            break;
        strip = strip.parentElement;
    }
    if (!strip || strip === document.body)
        return;
    const stripBox = strip.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    if (tabBox.left < stripBox.left) {
        strip.scrollLeft -= stripBox.left - tabBox.left;
    }
    else if (tabBox.right > stripBox.right) {
        strip.scrollLeft += tabBox.right - stripBox.right;
    }
}
