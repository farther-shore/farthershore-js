/** One language the highlighter can load: its id and the other names it
 *  answers to. */
export type CodeLanguageInfo = {
    readonly id: string;
    readonly aliases?: ReadonlyArray<string>;
};
/** The words a block's language may be read from, tried in order. */
export type CodeLanguageWords = string | ReadonlyArray<string | null | undefined> | null | undefined;
/** Blocks longer than this many characters are not highlighted. */
export declare const CODE_HIGHLIGHT_MAX_CHARS = 100000;
/** Blocks with more lines than this are not highlighted. */
export declare const CODE_HIGHLIGHT_MAX_LINES = 5000;
/**
 * The non-empty words in `words`, each reduced to its first word and
 * lowercased, in order.
 */
export declare function codeLanguageWords(words: CodeLanguageWords): string[];
/**
 * The highlighter language id for the first of `words` that names one, or
 * `null` when none does (unknown, empty, or a "not code" word such as
 * `text`): the block then shows as plain text.
 */
export declare function resolveCodeLanguage(words: CodeLanguageWords, languages: ReadonlyArray<CodeLanguageInfo>): string | null;
/**
 * Whether `words` could name a language in some list: `false` when they are
 * empty or a "not code" word comes first, so there is nothing to look up.
 */
export declare function mayNameCodeLanguage(words: CodeLanguageWords): boolean;
/** The language a fenced block's `language-…` class names, or `null`. */
export declare function fenceLanguageWord(className: string | null | undefined): string | null;
/** Whether `code` reads as a JSON object or array. */
export declare function looksLikeJson(code: string): boolean;
/**
 * The words a code tab's language is read from. A titled block's written
 * language alone decides (an empty one is plain text, never its title). Any
 * other tab is read from its label, then its classified language; a
 * "Response" tab with a JSON body reads as JSON.
 */
export declare function codeTabLanguageWords(tab: {
    readonly label: string;
    readonly code: string;
    readonly lang?: string | null;
    readonly rawLang?: string;
    readonly syntax?: string;
}): string[];
/** The language of a body with this media type, or `null` for plain. */
export declare function mediaTypeLanguageWord(mediaType: string): string | null;
/** Whether `code` is too large to highlight without stalling the page. */
export declare function exceedsHighlightLimits(code: string): boolean;
