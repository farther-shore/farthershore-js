/** The JavaScript regex `\s` class (WhiteSpace ∪ LineTerminator) for ONE
 *  character. */
export declare function isJsWhitespace(ch: string | undefined): boolean;
/** Characters the regex `.` does not match (without the `s` flag). */
export declare function isLineTerminator(ch: string | undefined): boolean;
/** Whether `text[from..]` is entirely `\s` (true for an empty tail). */
export declare function isWhitespaceFrom(text: string, from: number): boolean;
/** `text.replace(/\/+$/, "")` in linear time. */
export declare function trimTrailingSlashes(text: string): string;
