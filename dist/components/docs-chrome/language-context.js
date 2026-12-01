"use client";
// Docs language context + the state hook that drive multi-language docs. The
// language is chosen on a code block's own tabs; there is no docs-wide picker.
// Mirrors the `DocsNavProvider`/`useDocsNav` seam in
// product-docs/navigation.tsx: a consumer rendered WITHOUT a provider gets a
// safe default (here: `activeLanguage = null`, i.e. "no language concept →
// render everything"), so dropping a `<LangBlock>` or a connector-fed part
// into a single-language doc is a no-op.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, } from "react";
import { resolveActiveLanguage } from "./language.js";
const DEFAULT_LANGUAGE_CONTEXT = {
    activeLanguage: null,
    languages: [],
    // No provider → switching is a no-op (there is nothing to switch).
    setLanguage: () => { },
};
const DocsLanguageCtx = createContext(DEFAULT_LANGUAGE_CONTEXT);
/**
 * Provides the active docs language to `LangBlock`, `DocsLanguageCoverage` and
 * the other language-aware docs components below it. There is no docs-wide
 * language picker: the reader chooses a language on a code block's own tabs,
 * which calls `setLanguage`. Without a provider no language is active, so each
 * code block keeps its own default tab and every `LangBlock` shows.
 *
 * Pass a `value` with the active language id, the language list, and a
 * `setLanguage` callback.
 *
 * @param props - `value` is the language context (active id, language list,
 *   `setLanguage`); `children` render inside it.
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
 * export function InstallSection() {
 *   return (
 *     <DocsLanguageProvider value={language}>
 *       <LangBlock lang="node">
 *         <pre>npm install my-sdk</pre>
 *       </LangBlock>
 *       <LangBlock lang="python">
 *         <pre>pip install my-sdk</pre>
 *       </LangBlock>
 *     </DocsLanguageProvider>
 *   );
 * }
 * ```
 * @category Docs
 */
export const DocsLanguageProvider = DocsLanguageCtx.Provider;
/** Read the active docs language. Unprovided → `{ activeLanguage: null, … }`. */
export function useDocsLanguage() {
    return useContext(DocsLanguageCtx);
}
/* ── State hook (resolution + persistence + URL reflection) ────────── */
const STORAGE_KEY_BASE = "fs-docs-language";
/** Same-tab signal that a docs language was chosen (storage events only
 *  reach OTHER tabs), so every subscribed surface re-reads at once. */
const LANGUAGE_CHANGE_EVENT = "fs-docs-language-change";
/** This session's choice per scope, for when a storage write failed (private
 *  mode / quota / blocked): it wins over whatever storage still holds. */
const memoryChoice = new Map();
function storageKey(scopeKey) {
    return scopeKey ? `${STORAGE_KEY_BASE}:${scopeKey}` : STORAGE_KEY_BASE;
}
function readUrlLang() {
    if (typeof window === "undefined")
        return null;
    return new URLSearchParams(window.location.search).get("lang");
}
function readStoredLang(scopeKey) {
    if (typeof window === "undefined")
        return null;
    const key = storageKey(scopeKey);
    const remembered = memoryChoice.get(key);
    if (remembered !== undefined)
        return remembered;
    try {
        return window.localStorage.getItem(key);
    }
    catch {
        return null;
    }
}
function writeStoredLang(scopeKey, id) {
    if (typeof window === "undefined")
        return;
    const key = storageKey(scopeKey);
    try {
        window.localStorage.setItem(key, id);
        memoryChoice.delete(key);
    }
    catch {
        // Storage may be unavailable (private mode / blocked); language selection
        // is progressive — the in-memory choice carries this session.
        memoryChoice.set(key, id);
    }
}
/** History-state keys the Next.js app router owns. Its history patch treats
 *  a state carrying them as its own write and skips syncing the URL. */
const NEXT_APP_ROUTER_STATE_KEYS = ["__NA", "__PRIVATE_NEXTJS_INTERNALS_TREE"];
/**
 * The default `?lang=` writer: history.replaceState WITHOUT clobbering the
 * docs' other query params (`?v=` version, `?view=` standalone). No
 * navigation, no scroll jump, no data refetch. SSR-guarded.
 *
 * The current `history.state` is kept (React Router's `usr`/`key`/`idx`
 * survive) minus the Next.js app router's own keys: its replaceState patch
 * then copies its internals back and syncs its search params from the new URL
 * without refetching the page. `keepHistoryState` keeps the state whole — for
 * a write during the first mount, which can run before Next installs that
 * patch (stripping its keys then would orphan the history entry).
 *
 * @param id The language id to write as `?lang=`.
 * @param options Set `keepHistoryState` to keep `history.state` whole.
 * @example
 * ```ts
 * import { replaceLangInUrl } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * replaceLangInUrl("python"); // ?lang=python, other query params kept
 * ```
 * @category Docs
 */
export function replaceLangInUrl(id, options = {}) {
    if (typeof window === "undefined" || !window.history?.replaceState)
        return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("lang") === id)
        return;
    url.searchParams.set("lang", id);
    const state = options.keepHistoryState
        ? window.history.state
        : hostHistoryState();
    window.history.replaceState(state, "", url.toString());
}
function hostHistoryState() {
    const state = window.history.state;
    if (!state || typeof state !== "object" || Array.isArray(state)) {
        return state ?? null;
    }
    const kept = {};
    for (const [key, value] of Object.entries(state)) {
        if (!NEXT_APP_ROUTER_STATE_KEYS.includes(key))
            kept[key] = value;
    }
    return kept;
}
/** Re-read on a choice in this tab and a choice in another tab (storage). */
function subscribeToLanguageChanges(onChange) {
    window.addEventListener(LANGUAGE_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
        window.removeEventListener(LANGUAGE_CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onChange);
    };
}
/**
 * Owns the active-language state for a docs surface and returns the context
 * value to feed `<DocsLanguageProvider>`.
 *
 * - The reader's saved choice (scope-namespaced localStorage) decides,
 *   falling back to `defaultLanguage` → `languages[0]` → null.
 * - `?lang=` is a one-time seed: a valid value on load becomes the saved
 *   choice. After that the URL only mirrors the choice — a Back/Forward to an
 *   old `?lang=`, or a choice made in another tab, never re-elevates it.
 * - The saved choice is an external store: a client render reads it
 *   synchronously, so the reader's language is right on first paint. A
 *   server render (and the hydration pass over it) resolves from the
 *   declared default/list only — pass a server-known preference as
 *   `defaultLanguage` to make that first paint match too.
 */
export function useDocsLanguageState(options) {
    const { languages, defaultLanguage, scopeKey } = options;
    const reflectInUrl = options.reflectInUrl ?? replaceLangInUrl;
    // The `?lang=` this page was loaded with, until it is saved as the choice.
    const [seed, setSeed] = useState(readUrlLang);
    const active = useSyncExternalStore(subscribeToLanguageChanges, () => resolveActiveLanguage({
        explicit: seed,
        stored: readStoredLang(scopeKey),
        defaultLanguage,
        languages,
    }), () => resolveActiveLanguage({ defaultLanguage, languages }));
    // Counts this tab's own changes (see `changeCount`).
    const [changeCount, setChangeCount] = useState(0);
    // Save the seed once the language list can judge it (the list may arrive
    // after mount); an unknown `?lang=` is dropped.
    useEffect(() => {
        if (seed === null || languages.length === 0)
            return;
        if (languages.some((language) => language.id === seed)) {
            if (readStoredLang(scopeKey) !== seed)
                writeStoredLang(scopeKey, seed);
        }
        setSeed(null);
    }, [seed, languages, scopeKey]);
    // Keep a `?lang=` in the URL mirroring the choice — including after a
    // Back/Forward lands on an old one. A URL without `?lang=` is left alone.
    // The first write happens during mount, possibly before the host router
    // has patched history (Next does it in its own, later, effect): it keeps
    // the history state whole.
    const reflectRef = useRef(reflectInUrl);
    reflectRef.current = reflectInUrl;
    const firstMirror = useRef(true);
    useEffect(() => {
        if (active === null || languages.length <= 1)
            return;
        const mirror = (keepHistoryState) => {
            const inUrl = readUrlLang();
            if (inUrl !== null && inUrl !== active) {
                reflectRef.current(active, { keepHistoryState });
            }
        };
        mirror(firstMirror.current);
        firstMirror.current = false;
        const onPopState = () => mirror(false);
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, [active, languages.length]);
    const setLanguage = useCallback((id) => {
        if (!languages.some((language) => language.id === id))
            return;
        writeStoredLang(scopeKey, id);
        reflectRef.current(id);
        setChangeCount((count) => count + 1);
        window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
    }, [languages, scopeKey]);
    return useMemo(() => ({ activeLanguage: active, languages, setLanguage, changeCount }), [active, languages, setLanguage, changeCount]);
}
