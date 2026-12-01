"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// One block of docs code: a `<code>` element that renders the plain text at
// once and swaps in coloured tokens when the highlighter is ready. The tokens
// spell out exactly the same text in the same element, so the font, size and
// line layout do not change. Tokens are React elements (never injected HTML)
// with a class per kind, `fs-docs-code-token-keyword` and so on; like every
// docs part they set no style, so the host's CSS colours them (the template
// with the `--fs-docs-code-token-*` variables). A highlighted block carries
// `data-highlighted="true"`.
import { useEffect, useLayoutEffect, useState } from "react";
import { highlightCode, peekHighlightedCode, } from "./code-highlighter.js";
import { codeLanguageWords } from "./code-language.js";
/** A layout effect in the browser; on the server (where effects never run)
 *  a plain effect, which React does not warn about. */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** The words back from their key (a word never contains a space). */
const wordsOf = (languageKey) => languageKey ? languageKey.split(" ") : [];
/** The highlighted lines for `code`, or `null` while (or when) it is plain. */
function useHighlightedLines(code, language) {
    // A stable key, so a fresh array of the same words does not reload.
    const languageKey = codeLanguageWords(language).join(" ");
    // The first render is always plain, as on the server, so hydration
    // matches; a result already cached is applied before the browser paints.
    const [state, setState] = useState(() => ({
        code,
        languageKey,
        lines: null,
    }));
    useIsomorphicLayoutEffect(() => {
        const ready = peekHighlightedCode(code, wordsOf(languageKey));
        if (!ready)
            return;
        setState((current) => current.code === code &&
            current.languageKey === languageKey &&
            current.lines === ready
            ? current
            : { code, languageKey, lines: ready });
    }, [code, languageKey]);
    useEffect(() => {
        let alive = true;
        void highlightCode(code, wordsOf(languageKey)).then((lines) => {
            if (!alive)
                return;
            setState((current) => current.code === code &&
                current.languageKey === languageKey &&
                current.lines === lines
                ? current
                : { code, languageKey, lines });
        });
        return () => {
            alive = false;
        };
    }, [code, languageKey]);
    if (state.code === code && state.languageKey === languageKey) {
        return state.lines;
    }
    // The code changed (another tab): use a ready result rather than flash
    // plain text until the effect runs.
    return peekHighlightedCode(code, wordsOf(languageKey)) ?? null;
}
function renderLines(lines) {
    const nodes = [];
    lines.forEach((line, lineIndex) => {
        if (lineIndex > 0)
            nodes.push("\n");
        line.forEach((token, tokenIndex) => {
            nodes.push(token.kind ? (_jsx("span", { className: `fs-docs-code-token-${token.kind}`, children: token.content }, `${lineIndex}:${tokenIndex}`)) : (token.content));
        });
    });
    return nodes;
}
/**
 * A `<code>` element showing `code`, highlighted as the first of `language`'s
 * words that names a known language; plain text otherwise.
 * @internal Rendered by the docs code blocks, cards and API examples.
 */
export function DocsHighlightedCode({ code, language, className, }) {
    const lines = useHighlightedLines(code, language);
    return (_jsx("code", { className: className, "data-highlighted": lines ? "true" : undefined, children: lines ? renderLines(lines) : code }));
}
