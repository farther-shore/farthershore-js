/** A selectable documentation language (an SDK/runtime target). */
export type DocsLanguage = {
    /** Stable id used in `?lang=`, storage, and tab/page matching (e.g. "node"). */
    id: string;
    /** Human label shown on code tabs and in coverage notes (e.g. "Node.js"). */
    label: string;
    /** Optional icon key (renderer maps it to a glyph). */
    icon?: string;
    /**
     * Additional spellings that should map to this language id (e.g. `["rb"]` for
     * Ruby, `["ts"]` for TypeScript). Matching is case-insensitive.
     */
    aliases?: string[];
};
/** Tabs that are not a language variant (a terminal command, an HTTP
 *  exchange, a response body, a config, data, query or markup format such
 *  as YAML, TOML, `.env`, a diff, SQL, GraphQL, a Dockerfile, HTML,
 *  Markdown): shown whatever language is active. */
export declare const DOCS_NON_LANGUAGE_TABS: readonly string[];
/** Common spellings mapped to a language id when the docs don't declare an
 *  alias for them (or declare no languages at all). */
export declare const DOCS_BUILTIN_LANGUAGE_ALIASES: Readonly<Record<string, string>>;
/** Each spelling's candidate languages, closest first (see the groups above).
 *  Built without side effects, so a bundle that never reads it drops it. */
export declare const DOCS_LANGUAGE_FAMILIES: Readonly<Record<string, readonly string[]>>;
/**
 * The language id a code tab belongs to, or `null` for a non-language tab
 * (terminal, HTTP, response…). Matching ignores case and spacing.
 *
 * With declared `languages`: a declared id, alias or label wins (even over
 * the non-language list, e.g. a site that declares `curl`); then
 * non-language tabs are `null`; then the first declared language in the
 * tab's family (`ts` → a declared TypeScript, else a declared Node.js); then
 * a built-in alias, but only when it names a declared language; otherwise the
 * normalized label. Without declared languages the
 * non-language list and the built-in aliases (js→node, py→python, golang→go)
 * apply.
 *
 * @param labelOrProp The tab label or the code block's language.
 * @param languages The languages your docs declare. Optional.
 * @returns The language id, or `null` when the tab is not a language variant.
 * @example
 * ```ts
 * import { classifyTabLanguage } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * classifyTabLanguage("JS"); // "node"
 * classifyTabLanguage("Response"); // null
 * ```
 * @category Docs
 */
export declare function classifyTabLanguage(labelOrProp: string, languages?: ReadonlyArray<DocsLanguage>): string | null;
/** Inputs to {@link resolveActiveLanguage} — every source is optional. */
export type ResolveActiveLanguageInput = {
    /** Explicit selection from the URL (`?lang=`); highest precedence. */
    explicit?: string | null;
    /** Last persisted selection (scoped localStorage). */
    stored?: string | null;
    /** The doc's declared default language. */
    defaultLanguage?: string | null;
    /** The doc's full language list. */
    languages?: ReadonlyArray<DocsLanguage> | null;
};
/**
 * Picks which docs language is active. Checks the explicit selection (the
 * `?lang=` query parameter), then the stored selection, then the default
 * language, then the first language.
 *
 * A candidate only wins when it is one of `languages`, so an unknown `?lang=`
 * value or a stale stored value falls through to the next source. With no
 * languages at all the result is `null`: no language is active.
 *
 * @param input The candidate sources and the language list. Every field is optional.
 * @returns The active language id, or `null` when there are no languages.
 * @example
 * ```ts
 * import { resolveActiveLanguage } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * const active = resolveActiveLanguage({
 *   explicit: new URLSearchParams(window.location.search).get("lang"),
 *   defaultLanguage: "node",
 *   languages: [
 *     { id: "node", label: "Node.js" },
 *     { id: "python", label: "Python" },
 *   ],
 * });
 * ```
 * @category Docs
 */
export declare function resolveActiveLanguage(input: ResolveActiveLanguageInput): string | null;
/** A docs code tab — language variants carry a `lang`, aux tabs do not. */
export type DocsLanguageTab = {
    /** The tab's visible label (e.g. "Node.js" or "Response"). */
    label: string;
    /**
     * The tab's language id. When absent it is derived from the label via
     * {@link classifyTabLanguage} (so existing tab shapes need no change).
     */
    lang?: string | null;
    /**
     * The language written on a TITLED code block (```` ```golang Go ````).
     * When present it alone decides the tab's language, matched against the
     * site's declared languages; the label is display-only (a "Python" title
     * on a `json` block is not a Python tab). See {@link codeBlockTab}.
     */
    rawLang?: string;
};
/**
 * A code block's info line split the way every docs reader reads it:
 * ```` ```lang Title ```` → `{ lang: "lang", title: "Title" }` (Mintlify's
 * syntax); ```` ```lang title="Title" ```` (or `title='Title'`) → the same;
 * ```` ```lang ```` → no title; an empty info line → `lang: ""`. A
 * `title="…"` with no language (```` ``` title="notes" ````) is a title on a
 * block with no language.
 *
 * @param info The text after a code block's opening backticks.
 * @returns The code block's language and its title, or `null` when there is no title.
 * @example
 * ```ts
 * import { parseCodeBlockInfo } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * parseCodeBlockInfo("golang Go"); // { lang: "golang", title: "Go" }
 * ```
 * @category Docs
 */
export declare function parseCodeBlockInfo(info: string): {
    lang: string;
    title: string | null;
};
/**
 * The tab for one code block — the ONE rule every docs reader (the product
 * docs `<CodeGroup>` parser, the platform docs page and its coverage scan)
 * uses:
 *
 * - a titled block (```` ```golang Go ````) is labelled by its title and
 *   carries its written language as `rawLang`, which alone decides its
 *   language at render time against the declared languages
 *   ({@link codeTabLanguage});
 * - a block titled with `title="…"` but no language is labelled by its title
 *   and is no language variant (`rawLang: ""`);
 * - an untitled block is labelled `label` (the reader's display name for its
 *   language; default the language itself, or "code") and keeps the
 *   label-first rule, with its language as `lang`.
 *
 * @param lang The code block's language.
 * @param title The code block's title, if any.
 * @param label The display name for an untitled block. Defaults to the language.
 * @returns The code tab.
 * @category Docs
 */
export declare function codeBlockTab(lang: string, title?: string | null, label?: string): DocsLanguageTab;
/** How the active language selects a tab in one code group. */
export type DocsCodeGroupSelection = {
    /**
     * The tab the active language selects, or `null` when the language has no
     * say: no active language, or the site declares ≤1 language. `null` leaves
     * the group's own default in charge, so single-language docs render exactly
     * as they did before languages existed.
     */
    selectedIndex: number | null;
    /**
     * The active language when the group has language variants but none for
     * it: the group keeps its first tab selected and says so ("Not available in
     * Go") instead of silently showing another language. `null` otherwise.
     */
    missingLanguage: DocsLanguage | null;
};
/**
 * Pick a code group's selected tab for the active language. Every tab stays
 * visible — this only decides which one is selected:
 *
 * - the active language's variant when the group has one;
 * - otherwise the group's first tab, with `missingLanguage` set when the group
 *   has variants in other declared languages (a group of only terminal/HTTP/
 *   response tabs, or of a language the site doesn't offer as a choice, has
 *   nothing to be missing);
 * - `selectedIndex: null` when there is no active language or the site
 *   declares ≤1 language (the single-language fast path).
 *
 * @param tabs The code group's tabs, in order.
 * @param activeLanguage The active language id, or `null` for none.
 * @param languages The languages your docs declare.
 * @returns The selected tab index and, when it applies, the missing language.
 * @example
 * ```ts
 * import { selectCodeGroupTab } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * selectCodeGroupTab(
 *   [{ label: "Node.js" }, { label: "Python" }],
 *   "python",
 *   [
 *     { id: "node", label: "Node.js" },
 *     { id: "python", label: "Python" },
 *   ],
 * );
 * // { selectedIndex: 1, missingLanguage: null }
 * ```
 * @category Docs
 */
export declare function selectCodeGroupTab(tabs: ReadonlyArray<DocsLanguageTab>, activeLanguage: string | null, languages: ReadonlyArray<DocsLanguage>): DocsCodeGroupSelection;
/**
 * The language id a code tab belongs to, or `null` for a non-language tab
 * (terminal, HTTP, response…).
 *
 * @param tab The code tab.
 * @param languages The languages your docs declare. Optional.
 * @returns The language id, or `null` for a non-language tab.
 * @category Docs
 */
export declare function codeTabLanguage(tab: DocsLanguageTab, languages?: ReadonlyArray<DocsLanguage>): string | null;
/**
 * Whether a `<LangBlock lang="go,node">` region shows: when its
 * comma-separated list includes the active language. With no active language
 * (the docs declare none) the region's content renders — `<LangBlock>` never
 * hides content on a site that has no language choice to make.
 *
 * @param lang One language id or a comma-separated list.
 * @param activeLanguage The active language id, or `null` for none.
 * @returns `true` when the region shows.
 * @example
 * ```ts
 * import { isLangBlockVisible } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * isLangBlockVisible("go,node", "node"); // true
 * isLangBlockVisible("go", null); // true
 * ```
 * @category Docs
 */
export declare function isLangBlockVisible(lang: string, activeLanguage: string | null): boolean;
/**
 * The declared languages a code group has a tab for, in tab order.
 *
 * @param tabs The code group's tabs.
 * @param languages The languages your docs declare.
 * @returns The language ids, without repeats.
 * @category Docs
 */
export declare function codeGroupLanguages(tabs: ReadonlyArray<DocsLanguageTab>, languages: ReadonlyArray<DocsLanguage>): string[];
/**
 * The languages a page's examples are in, when NONE of its code groups has a
 * variant for the active language — the page says so once ("Examples on
 * this page are in Node.js") instead of a note on every group. `null` when
 * there is no language choice (≤1 declared language), the page has no
 * language code groups, or at least one group covers the active language.
 * Languages come back in declared order.
 *
 * @param groups Each code group's languages, as returned by `codeGroupLanguages`.
 * @param activeLanguage The active language id, or `null` for none.
 * @param languages The languages your docs declare.
 * @returns The languages the examples are in, or `null` when nothing is missing.
 * @category Docs
 */
export declare function pageLanguageCoverageGap(groups: ReadonlyArray<ReadonlyArray<string>>, activeLanguage: string | null, languages: ReadonlyArray<DocsLanguage>): DocsLanguage[] | null;
/**
 * "Node.js", "Node.js and Go", "Node.js, Python and Go".
 *
 * @param languages The languages to list.
 * @returns The labels joined as an English list.
 * @example
 * ```ts
 * import { joinLanguageLabels } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * joinLanguageLabels([
 *   { id: "node", label: "Node.js" },
 *   { id: "go", label: "Go" },
 * ]); // "Node.js and Go"
 * ```
 * @category Docs
 */
export declare function joinLanguageLabels(languages: ReadonlyArray<DocsLanguage>): string;
/**
 * The tab a key moves to in a code group's tab list (the ARIA tabs pattern:
 * Left/Right wrap, Home/End jump), or `null` for any other key.
 *
 * @param key The `KeyboardEvent.key` pressed.
 * @param index The focused tab's index.
 * @param count How many tabs the group has.
 * @returns The index of the tab to move to, or `null`.
 * @example
 * ```ts
 * import { codeTabKeyTarget } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * codeTabKeyTarget("ArrowRight", 2, 3); // 0
 * ```
 * @category Docs
 */
export declare function codeTabKeyTarget(key: string, index: number, count: number): number | null;
