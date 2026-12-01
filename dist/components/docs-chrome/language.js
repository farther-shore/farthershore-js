// Shared docs multi-language primitives (pure, no React).
//
// The docs experience (platform docs in the dashboard AND product docs in the
// SDK) is one shared chrome. A docs author can publish the SAME page for
// several SDK languages (a `node` snippet next to a `go` snippet, …) and let
// the reader pick ONE active language: every code group selects that
// language's tab, and per-language pages and `<LangBlock>`s follow it.
//
// CRITICAL invariant: a single-language doc must render BYTE-IDENTICALLY to a
// doc with no language concept at all. Every helper here is a no-op /
// pass-through whenever there is ≤1 language in play, so the language
// machinery cannot regress the overwhelming common case of a one-language
// product.
// FAITHFUL COPY of `@farthershore/contracts` docs-languages (this package
// ships contracts-free). `test/docs-language-parity.test.ts` pins every
// constant and the classifier's behaviour to the canonical module.
/** Tabs that are not a language variant (a terminal command, an HTTP
 *  exchange, a response body, a config, data, query or markup format such
 *  as YAML, TOML, `.env`, a diff, SQL, GraphQL, a Dockerfile, HTML,
 *  Markdown): shown whatever language is active. */
export const DOCS_NON_LANGUAGE_TABS = [
    "bash",
    "bat",
    "cmd",
    "console",
    "css",
    "csv",
    "curl",
    "diff",
    "docker",
    "dockerfile",
    "dotenv",
    "env",
    "gql",
    "graphql",
    "hcl",
    "html",
    "http",
    "ini",
    "json",
    "json5",
    "jsonc",
    "jsonl",
    "log",
    "make",
    "makefile",
    "markdown",
    "md",
    "mermaid",
    "ndjson",
    "nginx",
    "none",
    "output",
    "plain",
    "plaintext",
    "powershell",
    "prisma",
    "proto",
    "protobuf",
    "ps1",
    "pwsh",
    "regex",
    "request",
    "response",
    "rotate",
    "sh",
    "sh-session",
    "shell",
    "shell-session",
    "sql",
    "terminal",
    "text",
    "toml",
    "txt",
    "xml",
    "yaml",
    "yml",
    "zsh",
];
/** Common spellings mapped to a language id when the docs don't declare an
 *  alias for them (or declare no languages at all). */
export const DOCS_BUILTIN_LANGUAGE_ALIASES = {
    js: "node",
    javascript: "node",
    node: "node",
    "node.js": "node",
    nodejs: "node",
    ts: "node",
    typescript: "node",
    tsx: "node",
    jsx: "node",
    mjs: "node",
    cjs: "node",
    golang: "go",
    go: "go",
    py: "python",
    python: "python",
    py3: "python",
    python3: "python",
    rs: "rust",
    rust: "rust",
    rb: "ruby",
    ruby: "ruby",
    kt: "kotlin",
    kotlin: "kotlin",
    cs: "csharp",
    csharp: "csharp",
    "c#": "csharp",
    java: "java",
    php: "php",
};
/**
 * Spellings that belong together, each group listing the ids, aliases or
 * labels a site may give that language, closest first. With declared
 * languages, a tab written in one of these spellings goes to the first
 * declared language in its group: `ts` to a declared `typescript` before a
 * declared `node`, `ex` to a declared `elixir` with no alias needed.
 */
const DOCS_LANGUAGE_FAMILY_GROUPS = [
    {
        spellings: ["ts", "typescript", "tsx", "mts", "cts"],
        candidates: [
            "typescript",
            "ts",
            "tsx",
            "mts",
            "cts",
            "node",
            "nodejs",
            "node.js",
            "javascript",
            "js",
            "deno",
            "bun",
        ],
    },
    {
        spellings: ["js", "javascript", "jsx", "mjs", "cjs"],
        candidates: [
            "javascript",
            "js",
            "jsx",
            "mjs",
            "cjs",
            "node",
            "nodejs",
            "node.js",
            "typescript",
            "ts",
            "deno",
            "bun",
        ],
    },
    {
        spellings: ["node", "node.js", "nodejs"],
        candidates: [
            "node",
            "nodejs",
            "node.js",
            "javascript",
            "js",
            "typescript",
            "ts",
        ],
    },
    { spellings: ["go", "golang"], candidates: ["go", "golang"] },
    {
        spellings: ["py", "python", "py3", "python3"],
        candidates: ["python", "py", "python3"],
    },
    { spellings: ["rs", "rust"], candidates: ["rust", "rs"] },
    { spellings: ["rb", "ruby"], candidates: ["ruby", "rb"] },
    { spellings: ["kt", "kts", "kotlin"], candidates: ["kotlin", "kt"] },
    {
        spellings: ["cs", "csharp", "c#"],
        candidates: ["csharp", "cs", "c#", "dotnet"],
    },
    {
        spellings: ["fs", "fsharp", "f#"],
        candidates: ["fsharp", "fs", "f#"],
    },
    { spellings: ["java"], candidates: ["java"] },
    { spellings: ["php"], candidates: ["php"] },
    { spellings: ["ex", "exs", "elixir"], candidates: ["elixir", "ex"] },
    { spellings: ["swift"], candidates: ["swift"] },
    { spellings: ["zig"], candidates: ["zig"] },
    {
        spellings: ["cpp", "c++", "cc", "cxx", "hpp"],
        candidates: ["cpp", "c++"],
    },
    { spellings: ["c"], candidates: ["c"] },
    {
        spellings: ["objc", "objective-c", "objectivec"],
        candidates: ["objective-c", "objc"],
    },
    { spellings: ["scala", "sc"], candidates: ["scala"] },
    { spellings: ["dart"], candidates: ["dart"] },
    { spellings: ["hs", "haskell"], candidates: ["haskell", "hs"] },
    { spellings: ["erl", "erlang"], candidates: ["erlang", "erl"] },
    {
        spellings: ["clj", "cljs", "clojure"],
        candidates: ["clojure", "clj"],
    },
    { spellings: ["lua"], candidates: ["lua"] },
    { spellings: ["pl", "perl"], candidates: ["perl", "pl"] },
    { spellings: ["r"], candidates: ["r"] },
    { spellings: ["jl", "julia"], candidates: ["julia", "jl"] },
    { spellings: ["ml", "ocaml"], candidates: ["ocaml", "ml"] },
    { spellings: ["cr", "crystal"], candidates: ["crystal", "cr"] },
    { spellings: ["nim"], candidates: ["nim"] },
    { spellings: ["gleam"], candidates: ["gleam"] },
    { spellings: ["elm"], candidates: ["elm"] },
    { spellings: ["groovy"], candidates: ["groovy"] },
];
/** A group's candidates with every spelling of its own language in them:
 *  its own spellings first (in candidate order, then the rest), then any
 *  related language. A language may be declared under any spelling. */
function familyCandidates(spellings, candidates) {
    const own = new Set(spellings);
    return Object.freeze([
        ...new Set([
            ...candidates.filter((candidate) => own.has(candidate)),
            ...spellings,
            ...candidates.filter((candidate) => !own.has(candidate)),
        ]),
    ]);
}
/** Each spelling's candidate languages, closest first (see the groups above).
 *  Built without side effects, so a bundle that never reads it drops it. */
export const DOCS_LANGUAGE_FAMILIES = /* @__PURE__ */ Object.freeze(
/* @__PURE__ */ Object.fromEntries(
/* @__PURE__ */ DOCS_LANGUAGE_FAMILY_GROUPS.flatMap(({ spellings, candidates }) => {
    const family = familyCandidates(spellings, candidates);
    return spellings.map((spelling) => [spelling, family]);
})));
const NON_LANGUAGE = new Set(DOCS_NON_LANGUAGE_TABS);
/** A spelling's candidate languages, read as an OWN property only. */
function languageFamily(key) {
    return Object.prototype.hasOwnProperty.call(DOCS_LANGUAGE_FAMILIES, key)
        ? DOCS_LANGUAGE_FAMILIES[key]
        : undefined;
}
/** The built-in alias target for a tab key, read as an OWN property only: a
 *  key such as `constructor` or `__proto__` (user text from a fence) must
 *  never resolve to something inherited from `Object.prototype`. */
function builtinLanguageAlias(key) {
    return Object.prototype.hasOwnProperty.call(DOCS_BUILTIN_LANGUAGE_ALIASES, key)
        ? DOCS_BUILTIN_LANGUAGE_ALIASES[key]
        : undefined;
}
/** Case- and spacing-insensitive form of a tab label, fence language or
 *  alias ("Python  3" and "python 3" match). */
function tabKey(labelOrLang) {
    return labelOrLang.trim().replace(/\s+/g, " ").toLowerCase();
}
function declaredLanguageFor(key, languages) {
    // Ids and aliases first, across every language, then labels: a label must
    // never take a spelling another language declares outright.
    for (const language of languages) {
        if (tabKey(language.id) === key)
            return language.id;
        if (language.aliases?.some((alias) => tabKey(alias) === key)) {
            return language.id;
        }
    }
    for (const language of languages) {
        if (tabKey(language.label) === key)
            return language.id;
    }
    return undefined;
}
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
export function classifyTabLanguage(labelOrProp, languages) {
    const key = tabKey(labelOrProp);
    if (!key)
        return null;
    if (languages && languages.length > 0) {
        const declared = declaredLanguageFor(key, languages);
        if (declared !== undefined)
            return declared;
        if (NON_LANGUAGE.has(key))
            return null;
        for (const candidate of languageFamily(key) ?? []) {
            const relative = declaredLanguageFor(candidate, languages);
            if (relative !== undefined)
                return relative;
        }
        const builtin = builtinLanguageAlias(key);
        if (builtin && languages.some((language) => language.id === builtin)) {
            return builtin;
        }
        return key;
    }
    if (NON_LANGUAGE.has(key))
        return null;
    return builtinLanguageAlias(key) ?? key;
}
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
export function resolveActiveLanguage(input) {
    const languages = input.languages ?? [];
    if (languages.length === 0)
        return null;
    const known = new Set(languages.map((language) => language.id));
    const candidates = [input.explicit, input.stored, input.defaultLanguage];
    for (const candidate of candidates) {
        if (candidate && known.has(candidate))
            return candidate;
    }
    return languages[0]?.id ?? null;
}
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
export function parseCodeBlockInfo(info) {
    const trimmed = info.trim();
    const boundary = trimmed.search(/\s/);
    const token = boundary === -1 ? trimmed : trimmed.slice(0, boundary);
    const remainder = boundary === -1 ? "" : trimmed.slice(boundary).trim();
    // The previous dot capture rejected an internal line terminator in the title.
    const valid = !/[\r\n\u2028\u2029]/.test(remainder);
    const first = valid ? token : "";
    const lang = first.startsWith("title=") ? "" : first;
    const attribute = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/.exec(info);
    if (attribute) {
        const title = (attribute[1] ?? attribute[2] ?? "").trim();
        return { lang, title: title || null };
    }
    const title = valid ? remainder : "";
    return { lang, title: lang && title ? title : null };
}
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
export function codeBlockTab(lang, title, label) {
    if (lang && title)
        return { label: title, rawLang: lang };
    // A title on a block with no language: the title still only names the
    // tab, and the empty written language makes it no language variant.
    if (title)
        return { label: title, rawLang: "" };
    return {
        label: label ?? (lang || "code"),
        lang: lang ? classifyTabLanguage(lang) : null,
    };
}
const NO_LANGUAGE_SELECTION = {
    selectedIndex: null,
    missingLanguage: null,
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
export function selectCodeGroupTab(tabs, activeLanguage, languages) {
    if (activeLanguage === null || languages.length <= 1) {
        return NO_LANGUAGE_SELECTION;
    }
    let hasLanguageTab = false;
    for (let index = 0; index < tabs.length; index += 1) {
        const lang = codeTabLanguage(tabs[index], languages);
        if (lang === activeLanguage) {
            return { selectedIndex: index, missingLanguage: null };
        }
        if (lang !== null && languages.some((language) => language.id === lang)) {
            hasLanguageTab = true;
        }
    }
    const active = languages.find((language) => language.id === activeLanguage);
    return {
        selectedIndex: 0,
        missingLanguage: hasLanguageTab ? (active ?? null) : null,
    };
}
/**
 * The language id a code tab belongs to, or `null` for a non-language tab
 * (terminal, HTTP, response…).
 *
 * @param tab The code tab.
 * @param languages The languages your docs declare. Optional.
 * @returns The language id, or `null` for a non-language tab.
 * @category Docs
 */
export function codeTabLanguage(tab, languages) {
    // A titled code block: its written language alone decides, never its title.
    if (tab.rawLang !== undefined) {
        return classifyTabLanguage(tab.rawLang, languages);
    }
    if (languages && languages.length > 0) {
        const declaredIds = new Set(languages.map((language) => language.id));
        // The label is what the author wrote (a fence's `js`, a tab's "Node.js"),
        // so it is tried first. `lang` is usually derived by a parser that ran
        // without the declared set — it may carry a built-in alias (js→node) this
        // site doesn't use — so it only decides when the label names no declared
        // language (e.g. a "Request" tab whose `lang` is "python").
        for (const candidate of [tab.label, tab.lang]) {
            if (candidate === undefined || candidate === null)
                continue;
            const id = classifyTabLanguage(candidate, languages);
            if (id !== null && declaredIds.has(id))
                return id;
        }
    }
    if (tab.lang !== undefined && tab.lang !== null) {
        return classifyTabLanguage(tab.lang, languages);
    }
    return classifyTabLanguage(tab.label, languages);
}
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
export function isLangBlockVisible(lang, activeLanguage) {
    if (activeLanguage === null)
        return true;
    return lang
        .split(",")
        .map((entry) => entry.trim())
        .includes(activeLanguage);
}
/**
 * The declared languages a code group has a tab for, in tab order.
 *
 * @param tabs The code group's tabs.
 * @param languages The languages your docs declare.
 * @returns The language ids, without repeats.
 * @category Docs
 */
export function codeGroupLanguages(tabs, languages) {
    const declared = new Set(languages.map((language) => language.id));
    const present = [];
    for (const tab of tabs) {
        const lang = codeTabLanguage(tab, languages);
        if (lang !== null && declared.has(lang) && !present.includes(lang)) {
            present.push(lang);
        }
    }
    return present;
}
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
export function pageLanguageCoverageGap(groups, activeLanguage, languages) {
    if (activeLanguage === null || languages.length <= 1)
        return null;
    const languageGroups = groups.filter((group) => group.length > 0);
    if (languageGroups.length === 0)
        return null;
    if (languageGroups.some((group) => group.includes(activeLanguage))) {
        return null;
    }
    const present = new Set(languageGroups.flat());
    return languages.filter((language) => present.has(language.id));
}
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
export function joinLanguageLabels(languages) {
    const labels = languages.map((language) => language.label);
    if (labels.length <= 1)
        return labels[0] ?? "";
    return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}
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
export function codeTabKeyTarget(key, index, count) {
    if (count <= 0)
        return null;
    switch (key) {
        case "ArrowRight":
            return (index + 1) % count;
        case "ArrowLeft":
            return (index - 1 + count) % count;
        case "Home":
            return 0;
        case "End":
            return count - 1;
        default:
            return null;
    }
}
