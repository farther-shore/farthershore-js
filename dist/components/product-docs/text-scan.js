// Character-class helpers for the hand-written, LINEAR-time scanners that
// replace backtracking regexes on the docs render path.
//
// Doc sources are builder-authored, so a regex
// whose backtracking is super-linear in its input (`a:` + N spaces + `""`
// against a frontmatter pattern took minutes for a 10 KB page) can wedge a
// process. Every scanner built on these helpers is a single forward pass (or a
// constant number of them) and reproduces the regex it replaced exactly —
// each one is pinned against its original by an equivalence fuzz test.
const WHITESPACE = /\s/;
/** The JavaScript regex `\s` class (WhiteSpace ∪ LineTerminator) for ONE
 *  character. */
export function isJsWhitespace(ch) {
    return ch !== undefined && ch.length === 1 && WHITESPACE.test(ch);
}
/** Characters the regex `.` does not match (without the `s` flag). */
export function isLineTerminator(ch) {
    return ch === "\n" || ch === "\r" || ch === "\u2028" || ch === "\u2029";
}
/** Whether `text[from..]` is entirely `\s` (true for an empty tail). */
export function isWhitespaceFrom(text, from) {
    for (let i = from; i < text.length; i++) {
        if (!isJsWhitespace(text[i]))
            return false;
    }
    return true;
}
/** `text.replace(/\/+$/, "")` in linear time. */
export function trimTrailingSlashes(text) {
    let end = text.length;
    while (end > 0 && text.charCodeAt(end - 1) === 0x2f)
        end--;
    return end === text.length ? text : text.slice(0, end);
}
