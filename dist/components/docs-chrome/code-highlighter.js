// The docs code highlighter: one shared instance per page, loaded lazily.
//
// The highlighter is an SDK runtime dependency, but nothing here imports it
// at module top level (type imports are erased): it loads on the first code
// block that names a language, in three parts fetched in parallel — the
// language list, the highlighter core and its JavaScript regex engine (no
// WebAssembly). Each grammar is its own chunk, loaded the first time a block
// uses it; concurrent requests for the same grammar share one load. The
// language list (code-grammars.ts, generated) leaves out grammars under a
// copyleft licence; blocks in those languages show as plain text.
//
// Tokens carry no colours: the theme maps every token to one of the
// `--fs-docs-code-token-*` CSS variable names, which the renderer turns into
// a class (`fs-docs-code-token-keyword`, …). The host's stylesheet colours
// each class, conventionally with the variable of the same name; a host that
// styles none shows the code in the surrounding text colour.
import { exceedsHighlightLimits, mayNameCodeLanguage, resolveCodeLanguage, } from "./code-language.js";
const THEME_NAME = "fs-docs-code";
/** The prefix of every token colour variable (`--fs-docs-code-token-…`). */
export const CODE_VARIABLE_PREFIX = "--fs-docs-code-";
/** A token's kind from the theme's `var(--fs-docs-code-token-<kind>)`;
 *  plain text (the foreground) and anything else has none. */
const TOKEN_KIND = /^var\(--fs-docs-code-token-([a-z]+(?:-[a-z]+)*)\)$/;
/** Longer lines (minified code) are left plain within a highlighted block. */
const MAX_TOKENIZED_LINE_LENGTH = 2_000;
/** Highlighted blocks kept for remounts (tab switches, navigation). */
const RESULT_CACHE_SIZE = 64;
let warned = false;
function warnUnavailable(err) {
    if (warned)
        return;
    warned = true;
    console.warn("[farthershore] the docs code highlighter failed to load — code shows as plain text. Reinstall @farthershore/farthershore-js:", err);
}
// `undefined` = not settled yet; `null` = could not load.
let languageListPromise = null;
let settledLanguageList;
function loadLanguageList() {
    languageListPromise ??= import("./code-grammars.js").then((mod) => (settledLanguageList = mod.CODE_GRAMMARS), (err) => {
        warnUnavailable(err);
        return (settledLanguageList = null);
    });
    return languageListPromise;
}
let highlighterPromise = null;
let settledHighlighter;
function loadHighlighter() {
    highlighterPromise ??= Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
    ])
        .then(([core, engine]) => core.createHighlighterCore({
        themes: [
            core.createCssVariablesTheme({
                name: THEME_NAME,
                variablePrefix: CODE_VARIABLE_PREFIX,
                // Bold/italic could change glyph widths; colour only.
                fontStyle: false,
            }),
        ],
        langs: [],
        // Forgiving: a grammar pattern the engine cannot run is skipped
        // instead of failing the whole block.
        engine: engine.createJavaScriptRegexEngine({ forgiving: true }),
    }))
        .then((highlighter) => (settledHighlighter = highlighter), (err) => {
        warnUnavailable(err);
        return (settledHighlighter = null);
    });
    return highlighterPromise;
}
/** Grammar loads by language id: `true` once loaded, `false` if it failed. */
const grammarLoads = new Map();
const loadedGrammars = new Set();
const failedGrammars = new Set();
function loadGrammar(highlighter, languages, id) {
    let load = grammarLoads.get(id);
    if (load)
        return load;
    const info = languages.find((language) => language.id === id);
    load = info
        ? highlighter.loadLanguage(info.import).then(() => {
            loadedGrammars.add(id);
            return true;
        }, () => {
            failedGrammars.add(id);
            return false;
        })
        : Promise.resolve(false);
    grammarLoads.set(id, load);
    return load;
}
const results = new Map();
function remember(key, lines) {
    results.set(key, lines);
    if (results.size > RESULT_CACHE_SIZE) {
        results.delete(results.keys().next().value);
    }
    return lines;
}
function tokenize(highlighter, id, code) {
    const key = `${id}\u0000${code}`;
    const cached = results.get(key);
    if (cached !== undefined)
        return cached;
    try {
        const { tokens } = highlighter.codeToTokens(code, {
            lang: id,
            theme: THEME_NAME,
            tokenizeMaxLineLength: MAX_TOKENIZED_LINE_LENGTH,
        });
        const lines = tokens.map((line) => line.map((token) => {
            const kind = token.color ? TOKEN_KIND.exec(token.color)?.[1] : null;
            return kind
                ? { content: token.content, kind }
                : { content: token.content };
        }));
        // The highlighted text must be exactly the code (line endings aside), or
        // swapping it in would move the layout: show it plain instead.
        const text = lines
            .map((line) => line.map((token) => token.content).join(""))
            .join("\n");
        return remember(key, text === code.replace(/\r\n?/g, "\n") ? lines : null);
    }
    catch {
        return remember(key, null);
    }
}
/**
 * The highlighted code when it is available right now: the tokens, `null`
 * when the code shows as plain text (no or unknown language, too large, or
 * the highlighter is unavailable), or `undefined` while it is still loading.
 */
export function peekHighlightedCode(code, language) {
    if (exceedsHighlightLimits(code))
        return null;
    if (settledLanguageList === undefined) {
        // Nothing to load for a block with no language word, or a "not code" one.
        return mayNameCodeLanguage(language) ? undefined : null;
    }
    if (settledLanguageList === null)
        return null;
    const id = resolveCodeLanguage(language, settledLanguageList);
    if (id === null || failedGrammars.has(id) || settledHighlighter === null) {
        return null;
    }
    if (settledHighlighter === undefined || !loadedGrammars.has(id)) {
        return undefined;
    }
    return tokenize(settledHighlighter, id, code);
}
/**
 * Highlights `code` as the first of `language`'s words that names a known
 * language. Resolves `null` when the code shows as plain text; never
 * rejects.
 */
export async function highlightCode(code, language) {
    const ready = peekHighlightedCode(code, language);
    if (ready !== undefined)
        return ready;
    const [languages, highlighter] = await Promise.all([
        loadLanguageList(),
        loadHighlighter(),
    ]);
    if (!languages || !highlighter)
        return null;
    const id = resolveCodeLanguage(language, languages);
    if (id === null)
        return null;
    if (!(await loadGrammar(highlighter, languages, id)))
        return null;
    return tokenize(highlighter, id, code);
}
