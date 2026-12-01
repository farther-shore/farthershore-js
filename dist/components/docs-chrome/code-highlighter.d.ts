import { type CodeLanguageWords } from "./code-language.js";
/** One token: its text and, unless it is plain text, its kind — the
 *  `<kind>` of `--fs-docs-code-token-<kind>` (`keyword`, `string`, …). */
export type HighlightedToken = {
    readonly content: string;
    readonly kind?: string;
};
/** Highlighted code, one token list per line. */
export type HighlightedLines = ReadonlyArray<ReadonlyArray<HighlightedToken>>;
/** The prefix of every token colour variable (`--fs-docs-code-token-…`). */
export declare const CODE_VARIABLE_PREFIX = "--fs-docs-code-";
/**
 * The highlighted code when it is available right now: the tokens, `null`
 * when the code shows as plain text (no or unknown language, too large, or
 * the highlighter is unavailable), or `undefined` while it is still loading.
 */
export declare function peekHighlightedCode(code: string, language: CodeLanguageWords): HighlightedLines | null | undefined;
/**
 * Highlights `code` as the first of `language`'s words that names a known
 * language. Resolves `null` when the code shows as plain text; never
 * rejects.
 */
export declare function highlightCode(code: string, language: CodeLanguageWords): Promise<HighlightedLines | null>;
