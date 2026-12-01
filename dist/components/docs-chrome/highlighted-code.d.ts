import { type CodeLanguageWords } from "./code-language.js";
/**
 * A `<code>` element showing `code`, highlighted as the first of `language`'s
 * words that names a known language; plain text otherwise.
 * @internal Rendered by the docs code blocks, cards and API examples.
 */
export declare function DocsHighlightedCode({ code, language, className, }: {
    /** The code, exactly as it should read. */
    code: string;
    /** The words its language may be read from, tried in order. */
    language?: CodeLanguageWords;
    /** Class for the `<code>` element. */
    className?: string;
}): import("react").JSX.Element;
