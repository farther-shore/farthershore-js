import { type DocsLanguage } from "./language.js";
export type DocsLanguageContextValue = {
    /** The resolved active language id, or null when there is no language concept. */
    activeLanguage: string | null;
    /** The full language list (empty when unprovided / single-language). */
    languages: ReadonlyArray<DocsLanguage>;
    /** Switch the active language (persists + reflects into `?lang=`). */
    setLanguage: (id: string) => void;
    /**
     * How many times the reader changed the language in THIS tab (through
     * `setLanguage`). A restore on hydration or a change made in another tab
     * leaves it alone — the page announces only the reader's own changes.
     */
    changeCount?: number;
};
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
export declare const DocsLanguageProvider: import("react").Provider<DocsLanguageContextValue>;
/** Read the active docs language. Unprovided → `{ activeLanguage: null, … }`. */
export declare function useDocsLanguage(): DocsLanguageContextValue;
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
export declare function replaceLangInUrl(id: string, options?: {
    keepHistoryState?: boolean;
}): void;
export type UseDocsLanguageStateOptions = {
    /** The doc's full language list. */
    languages: ReadonlyArray<DocsLanguage>;
    /** The doc's declared default language. */
    defaultLanguage?: string | null;
    /** Namespaces the localStorage key so different docs don't share a choice. */
    scopeKey?: string | null;
    /**
     * Writes `?lang=<id>` into the current URL without navigating. Defaults to
     * {@link replaceLangInUrl}, which works under React Router and the Next.js
     * app router alike. A custom writer must not trigger a navigation or a data
     * refetch (e.g. not Next's `router.replace` on a page that reads
     * `searchParams`): it runs on every language change.
     */
    reflectInUrl?: (id: string, options?: {
        keepHistoryState?: boolean;
    }) => void;
};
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
export declare function useDocsLanguageState(options: UseDocsLanguageStateOptions): DocsLanguageContextValue;
