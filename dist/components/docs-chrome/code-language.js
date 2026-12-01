// Which language a docs code block is highlighted as (pure, no React, no
// highlighter code). The highlighter's own language list is passed in, so
// this module stays free of it; `code-highlighter.ts` hands over the list
// once it has loaded.
//
// A block's language is the word its author wrote: a fence's info-string
// first word (```ts, ```elixir, ```c#), a code tab's label or written
// language, or the media type of an API example. Words are matched,
// case-insensitively, against the highlighter's language ids and aliases plus
// a few common spellings it lacks (`golang`, `node`, `ex`, …). Anything else,
// and words that mean "not code" (`text`, `output`, `console`, …), renders as
// plain text.
/** Blocks longer than this many characters are not highlighted. */
export const CODE_HIGHLIGHT_MAX_CHARS = 100_000;
/** Blocks with more lines than this are not highlighted. */
export const CODE_HIGHLIGHT_MAX_LINES = 5_000;
/** Words that mean "this is not code": always plain text. */
const PLAIN_WORDS = new Set([
    "ansi",
    "console",
    "no-highlight",
    "nohighlight",
    "none",
    "output",
    "plain",
    "plaintext",
    "raw",
    "text",
    "txt",
]);
/** Common spellings the highlighter has no alias for, mapped to one of its
 *  ids. Only used when that id is in the list. */
const EXTRA_ALIASES = new Map([
    ["cjs", "javascript"],
    ["curl", "shellscript"],
    ["env", "dotenv"],
    ["ex", "elixir"],
    ["exs", "elixir"],
    ["golang", "go"],
    ["node", "javascript"],
    ["node.js", "javascript"],
    ["nodejs", "javascript"],
    ["py3", "python"],
    ["python3", "python"],
]);
/** One lookup table per language list (a Map, so no word reaches an
 *  object's prototype). */
const tables = new WeakMap();
function tableFor(languages) {
    let table = tables.get(languages);
    if (table)
        return table;
    const built = new Map();
    // Aliases first, so a language's own id always wins over another's alias.
    for (const language of languages) {
        for (const alias of language.aliases ?? []) {
            built.set(alias.toLowerCase(), language.id);
        }
    }
    for (const language of languages) {
        built.set(language.id.toLowerCase(), language.id);
    }
    table = built;
    tables.set(languages, table);
    return table;
}
/** The normalized first word of `value` (lowercase), or `""`. */
function firstWord(value) {
    if (typeof value !== "string")
        return "";
    return (value.trim().split(/\s/, 1)[0] ?? "").toLowerCase();
}
/**
 * The non-empty words in `words`, each reduced to its first word and
 * lowercased, in order.
 */
export function codeLanguageWords(words) {
    const list = typeof words === "string" ? [words] : (words ?? []);
    const out = [];
    for (const word of list) {
        const normalized = firstWord(word);
        if (normalized)
            out.push(normalized);
    }
    return out;
}
/**
 * The highlighter language id for the first of `words` that names one, or
 * `null` when none does (unknown, empty, or a "not code" word such as
 * `text`): the block then shows as plain text.
 */
export function resolveCodeLanguage(words, languages) {
    const table = tableFor(languages);
    for (const word of codeLanguageWords(words)) {
        if (PLAIN_WORDS.has(word))
            return null;
        const id = table.get(word);
        if (id !== undefined)
            return id;
        const extra = EXTRA_ALIASES.get(word);
        if (extra !== undefined && table.has(extra))
            return table.get(extra);
    }
    return null;
}
/**
 * Whether `words` could name a language in some list: `false` when they are
 * empty or a "not code" word comes first, so there is nothing to look up.
 */
export function mayNameCodeLanguage(words) {
    const [first] = codeLanguageWords(words);
    return first !== undefined && !PLAIN_WORDS.has(first);
}
/** The language a fenced block's `language-…` class names, or `null`. */
export function fenceLanguageWord(className) {
    if (typeof className !== "string")
        return null;
    for (const name of className.split(/\s+/)) {
        if (name.startsWith("language-") && name.length > "language-".length) {
            return name.slice("language-".length);
        }
    }
    return null;
}
/** Whether `code` reads as a JSON object or array. */
export function looksLikeJson(code) {
    const text = code.trim();
    return ((text.startsWith("{") && text.endsWith("}")) ||
        (text.startsWith("[") && text.endsWith("]")));
}
/**
 * The words a code tab's language is read from. A titled block's written
 * language alone decides (an empty one is plain text, never its title). Any
 * other tab is read from its label, then its classified language; a
 * "Response" tab with a JSON body reads as JSON.
 */
export function codeTabLanguageWords(tab) {
    if (tab.rawLang !== undefined)
        return codeLanguageWords(tab.rawLang);
    const words = codeLanguageWords([tab.syntax, tab.label, tab.lang]);
    if (firstWord(tab.label) === "response" && looksLikeJson(tab.code)) {
        words.push("json");
    }
    return words;
}
/** The language of a body with this media type, or `null` for plain. */
export function mediaTypeLanguageWord(mediaType) {
    const type = (mediaType.split(";")[0] ?? "").trim().toLowerCase();
    if (type === "application/json" || type.endsWith("+json"))
        return "json";
    if (type.endsWith("/xml") || type.endsWith("+xml"))
        return "xml";
    if (type.endsWith("/yaml") || type.endsWith("/x-yaml"))
        return "yaml";
    if (type === "text/html")
        return "html";
    if (type === "application/graphql")
        return "graphql";
    return null;
}
/** Whether `code` is too large to highlight without stalling the page. */
export function exceedsHighlightLimits(code) {
    if (code.length > CODE_HIGHLIGHT_MAX_CHARS)
        return true;
    let lines = 1;
    for (let index = code.indexOf("\n"); index !== -1; index = code.indexOf("\n", index + 1)) {
        lines += 1;
        if (lines > CODE_HIGHLIGHT_MAX_LINES)
            return true;
    }
    return false;
}
