// Which dependency-graph nodes a frontend's SOURCE provides.
//
// What this is for: catching HONEST omissions (a create-key button with no
// way to revoke, a metered product with no usage view). It is not proof
// against a builder who hides or fakes a piece on purpose: such a builder
// can already write `data-fs-satisfies` on anything. So where the scan
// cannot tell what a piece of code means, it assumes the code is fine: an
// unknown name earns nothing, requires nothing and refuses nothing. The
// rules are listed in README.md ("The model").
//
// A node is provided when the source:
//  - uses one of the node's `parts` in code (`<ApiKeys.RevokeButton>`, or a
//    value such as `render={ApiKeys.RevokeButton}`);
//  - writes one of the node's `defaults` as a tag with no children
//    (`<ApiKeys.Row />`, `<ApiKeys.Row></ApiKeys.Row>`) that does not replace
//    its content, or names it as a value (`memo(ApiKeysPanel)`). A `children`
//    prop replaces the content, and so does a `render` that plainly throws
//    it away (`render={() => null}`);
//  - marks its own element `data-fs-satisfies="<node id>"`, as an attribute
//    of a JSX opening tag.
//
// Pure text analysis with no dependencies, so it runs in the CLI, in a build
// and in a test alike. It reads `.ts` / `.tsx` / `.js` / `.jsx` text with a
// small lexer that tells code from what only looks like it: the content of a
// string, a template literal, a comment, a regular expression or JSX text is
// never a part, a marker or an import (code inside a template's `${…}` is).
// A `/` opens a regular expression wherever a statement or an expression
// starts (after `if (…)`, a `}`, `return`, an operator) and divides after a
// value. A `.ts` file has no JSX.
//
// A name counts only where it is reached from the SDK: imported from it
// (named, renamed, as a namespace), passed on by the builder's own modules
// through a relative import, or renamed in the same file (`const K =
// ApiKeys`, `const { List } = ApiKeys`). A TypeScript type position
// (`typeof ApiKeys.List`, `import type`) is not a use.
//
// `incomplete` lists only the files that could not be READ to their end:
// nested past the lexer's bound, or making it go back too often. What such a
// file provides and requires is unknown, so a caller must treat it as
// unchecked, never as "provides nothing".
import { nodeConditionKey, defaultConditionKey, partConditionKey, } from "./dependency-graph.js";
// A JSX child that is only comments, or nothing at all: a block comment in
// braces, a line comment in braces, or empty braces. It contributes no child.
// A block comment's body never contains its own terminator, so each comment
// matches one way only and the pattern cannot backtrack across comments.
const COMMENT_ONLY_CHILD = /\{(?:\s|\/\*(?:[^*]|\*(?!\/))*\*\/|\/\/[^\n\r\u2028\u2029]*(?=[\n\r\u2028\u2029]))*\}/g;
const SDK_IMPORT = /^@farthershore\/farthershore-js(\/|$)/;
/** A file that cannot hold JSX: there `<` is always an operator. */
const NO_JSX_FILE = /\.[cm]?ts$/;
/** Identifiers after which an expression starts, so `<` opens a tag and `/`
 *  a regular expression. */
const EXPRESSION_KEYWORDS = new Set([
    "return",
    "typeof",
    "instanceof",
    "in",
    "of",
    "new",
    "delete",
    "void",
    "throw",
    "case",
    "do",
    "else",
    "yield",
    "await",
    "default",
    "export",
]);
/** Statements whose `(…)` is a condition, not a value: what follows the
 *  closing `)` starts a statement, so a `/` there opens a regular expression
 *  (`if (ok) /x/.test(y)`), where after a call's `)` it divides. */
const CONDITION_KEYWORDS = new Set(["if", "while", "for", "with"]);
const MAX_DEPTH = 512;
const TOO_DEEP = Symbol("too deep");
const GAVE_UP_ON_TAGS = Symbol("gave up on tags");
const HEX = /^[0-9a-fA-F]+$/;
/** The `\uXXXX` or `\u{…}` whose `u` is at `at`: the character it stands
 *  for and where it ends, or `null` when it is not one. */
function unicodeEscape(text, at) {
    if (text[at] !== "u")
        return null;
    if (text[at + 1] === "{") {
        const close = text.indexOf("}", at + 2);
        if (close < 0 || close - at > 8)
            return null;
        const digits = text.slice(at + 2, close);
        if (!HEX.test(digits))
            return null;
        const code = Number.parseInt(digits, 16);
        if (code > 0x10ffff)
            return null;
        return { value: String.fromCodePoint(code), end: close + 1 };
    }
    const digits = text.slice(at + 1, at + 5);
    if (digits.length !== 4 || !HEX.test(digits))
        return null;
    return {
        value: String.fromCharCode(Number.parseInt(digits, 16)),
        end: at + 5,
    };
}
const SIMPLE_ESCAPES = {
    n: "\n",
    t: "\t",
    r: "\r",
    b: "\b",
    f: "\f",
    v: "\v",
    0: "\0",
};
/**
 * What a string literal's source text says once its escapes are read, the
 * way a bundler reads a module specifier: `"@farthershore/farthershore\u002djs"`
 * names the SDK. Nothing is evaluated.
 */
function decodeString(raw) {
    if (!raw.includes("\\"))
        return raw;
    let out = "";
    for (let i = 0; i < raw.length; i += 1) {
        const ch = raw[i];
        if (ch !== "\\") {
            out += ch;
            continue;
        }
        const next = raw[i + 1];
        if (next === undefined)
            break;
        if (next === "u") {
            const escape = unicodeEscape(raw, i + 1);
            if (escape) {
                out += escape.value;
                i = escape.end - 1;
                continue;
            }
        }
        else if (next === "x") {
            const digits = raw.slice(i + 2, i + 4);
            if (digits.length === 2 && HEX.test(digits)) {
                out += String.fromCharCode(Number.parseInt(digits, 16));
                i += 3;
                continue;
            }
        }
        else if (isLineEnd(next.charCodeAt(0))) {
            // A line continuation is no character at all.
            i += next === "\r" && raw[i + 2] === "\n" ? 2 : 1;
            continue;
        }
        out += SIMPLE_ESCAPES[next] ?? next;
        i += 1;
    }
    return out;
}
/** An ECMAScript LineTerminator: LF, CR, LS, PS. */
const isLineEnd = (code) => code === 10 || code === 13 || code === 0x2028 || code === 0x2029;
const LINE_END = /[\n\r\u2028\u2029]/;
/** ECMAScript WhiteSpace (tab, VT, FF, ZWNBSP and every space separator) or
 *  a LineTerminator: what may stand between two tokens. */
const isSpace = (code) => code === 32 ||
    (code >= 9 && code <= 13) ||
    (code > 127 &&
        (code === 0xa0 ||
            code === 0x1680 ||
            (code >= 0x2000 && code <= 0x200a) ||
            code === 0x2028 ||
            code === 0x2029 ||
            code === 0x202f ||
            code === 0x205f ||
            code === 0x3000 ||
            code === 0xfeff));
/** Past ASCII, everything that is not space is read as part of a name: in
 *  code that compiles nothing else can stand there, so a name written in any
 *  script (surrogate pairs and joiners included) is one name, never split and
 *  never run together with its neighbour. */
const isIdentifierStart = (code) => (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 36 || // $
    code === 95 || // _
    (code > 127 && !isSpace(code));
const isDigit = (code) => code >= 48 && code <= 57;
const isIdentifierPart = (code) => isIdentifierStart(code) || isDigit(code);
/**
 * One file, lexed just far enough to know what is code. Three modes: JS,
 * inside a JSX tag (its attributes), and JSX children (text). A `<` in JS
 * opens a tag only where an expression can start; if what follows then turns
 * out not to be an element (a TypeScript `<T,>(x: T) => x`), the lexer goes
 * back and reads the `<` as an operator.
 */
class Lexer {
    text;
    jsx;
    tokens = [];
    tags = [];
    pos = 0;
    /** `<` positions already tried as a tag and refused. */
    refused = new Set();
    /** Characters read and thrown away by going back. Bounded, so a file
     *  built to make the lexer go back cannot make it slow. */
    wasted = 0;
    /** How deep `{…}` / `${…}` / elements are nested. Bounded, so a file
     *  cannot run the lexer out of stack. */
    depth = 0;
    constructor(text, jsx) {
        this.text = text;
        this.jsx = jsx;
    }
    /**
     * Lex the file. `null` when it was read to its end; otherwise why it was
     * not, with nothing kept: nested past the bound (`"nesting"`), or made to
     * go back past the work bound (`"elements"`). Neither is "this file names
     * nothing": the caller must report the file as unread.
     */
    run() {
        try {
            this.js(false);
            return null;
        }
        catch (error) {
            this.tokens.length = 0;
            this.tags.length = 0;
            if (error === TOO_DEEP)
                return "nesting";
            if (error === GAVE_UP_ON_TAGS)
                return "elements";
            throw error;
        }
    }
    code(at = this.pos) {
        return this.text.charCodeAt(at);
    }
    skipSpace() {
        while (this.pos < this.text.length && isSpace(this.code()))
            this.pos += 1;
    }
    /** Skip a comment at the cursor. False when there is none. */
    comment() {
        const { text } = this;
        if (text[this.pos] !== "/")
            return false;
        const next = text[this.pos + 1];
        if (next === "/") {
            while (this.pos < text.length && !isLineEnd(this.code()))
                this.pos += 1;
            return true;
        }
        if (next === "*") {
            const end = text.indexOf("*/", this.pos + 2);
            this.pos = end < 0 ? text.length : end + 2;
            return true;
        }
        return false;
    }
    /** `Name` or `Name.Member.Member` at the cursor, or `""`. `dashes` also
     *  takes the `-` and `:` of a tag or attribute name. */
    name(dashes) {
        const { text } = this;
        let start = this.pos;
        // Set once a `\u…` escape is read: the name as it is MEANT
        // (`Create\u0042utton` is `CreateButton`), not as it is spelled.
        let decoded = null;
        const startsName = (at) => isIdentifierStart(this.code(at)) ||
            (text[at] === "\\" && unicodeEscape(text, at + 1) !== null);
        if (!startsName(this.pos))
            return "";
        for (;;) {
            for (;;) {
                if (this.pos < text.length &&
                    (isIdentifierPart(this.code()) ||
                        (dashes && (text[this.pos] === "-" || text[this.pos] === ":")))) {
                    this.pos += 1;
                    continue;
                }
                const escape = text[this.pos] === "\\" ? unicodeEscape(text, this.pos + 1) : null;
                if (!escape)
                    break;
                decoded = (decoded ?? "") + text.slice(start, this.pos) + escape.value;
                this.pos = escape.end;
                start = this.pos;
            }
            if (text[this.pos] === "." && startsName(this.pos + 1))
                this.pos += 1;
            else
                break;
        }
        const rest = text.slice(start, this.pos);
        return decoded === null ? rest : decoded + rest;
    }
    /**
     * JS until the `}` that closes the expression it was entered for (or the
     * end of the file when `closes` is false). False when that `}` never came.
     */
    js(closes) {
        const { text } = this;
        if (closes && ++this.depth > MAX_DEPTH)
            throw TOO_DEEP;
        let depth = 0;
        // Whether the last token ended a value, so that `<` is "less than" and
        // `/` is "divided by".
        let value = false;
        // One entry per open `(`: whether it holds a statement's condition.
        const conditions = [];
        // Set by `if` / `while` / `for` / `with` (and kept across the `await` of
        // `for await`): the `(` that comes next opens its condition.
        let conditionNext = false;
        while (this.pos < text.length) {
            const code = this.code();
            if (isSpace(code)) {
                this.pos += 1;
                continue;
            }
            const ch = text[this.pos];
            const start = this.pos;
            if (ch === "/") {
                if (this.comment())
                    continue;
                if (!value && this.regex()) {
                    value = true;
                    continue;
                }
                this.pos += 1;
                this.tokens.push({ kind: "punct", value: ch, index: start });
                value = false;
                continue;
            }
            if (ch === '"' || ch === "'") {
                this.pos += 1;
                while (this.pos < text.length) {
                    const inner = text[this.pos];
                    // An unclosed string ends with its line.
                    if (inner === ch || inner === "\n" || inner === "\r")
                        break;
                    this.pos += inner === "\\" ? 2 : 1;
                }
                this.tokens.push({
                    kind: "str",
                    value: text.slice(start + 1, this.pos),
                    index: start,
                });
                if (text[this.pos] === ch)
                    this.pos += 1;
                value = true;
                continue;
            }
            if (ch === "`") {
                if (!this.template())
                    return false;
                value = true;
                continue;
            }
            const name = isIdentifierStart(code) || ch === "\\" ? this.name(false) : "";
            if (name) {
                // After one `.`; the name after a `...` is a value of its own.
                const member = text[start - 1] === "." && text[start - 2] !== ".";
                this.tokens.push({ kind: "id", value: name, index: start, member });
                // A property is a value whatever its name: `row?.in / 2`.
                value = member || !EXPRESSION_KEYWORDS.has(name);
                // `x.if(a)` is a call, and `for await (…)` a condition.
                conditionNext =
                    text[start - 1] === "."
                        ? false
                        : CONDITION_KEYWORDS.has(name) ||
                            (conditionNext && name === "await");
                continue;
            }
            if (isDigit(code)) {
                while (this.pos < text.length &&
                    (isIdentifierPart(this.code()) || text[this.pos] === "."))
                    this.pos += 1;
                this.tokens.push({
                    kind: "punct",
                    value: text.slice(start, this.pos),
                    index: start,
                });
                value = true;
                continue;
            }
            if (ch === "<" && this.jsx && !value && this.opensTag()) {
                if (this.attempt()) {
                    value = true;
                    continue;
                }
            }
            this.pos = start + 1;
            // A value stays a value after what can only follow one: TypeScript's
            // `!` (`used! / total`; `!=` compares, and a `!` on a new line starts
            // a statement) and a `++` or `--`. Read as the start of an expression
            // instead, the `/` after it would open a regular expression and
            // swallow the code that follows.
            if (value) {
                if (ch === "!" && text[start + 1] !== "=" && this.onLineOf(start)) {
                    this.tokens.push({ kind: "punct", value: ch, index: start });
                    continue;
                }
                if ((ch === "+" || ch === "-") && text[start + 1] === ch) {
                    this.tokens.push({ kind: "punct", value: ch, index: start });
                    this.tokens.push({ kind: "punct", value: ch, index: start + 1 });
                    this.pos = start + 2;
                    continue;
                }
            }
            if (ch === "}" && depth === 0 && closes) {
                this.tokens.push({
                    kind: "punct",
                    value: ch,
                    index: start,
                    container: true,
                });
                this.depth -= 1;
                return true;
            }
            this.tokens.push({ kind: "punct", value: ch, index: start });
            if (ch === "{")
                depth += 1;
            else if (ch === "}")
                depth -= 1;
            // A `)` ends a value unless it closes a statement's condition. A `}`
            // is read as the end of a block, after which a statement starts: an
            // object literal is all but never divided or compared, and reading a
            // regular expression as code is the mistake that credits a name that
            // is not there.
            if (ch === "(") {
                conditions.push(conditionNext);
                value = false;
            }
            else if (ch === ")")
                value = conditions.pop() !== true;
            // A `>` that is not the arrow's closes a type (`x as Box<number>`) or
            // compares. Neither is decidable here, and nothing honest compares
            // with a regular expression, so the `/` after it divides.
            else
                value = ch === "]" || (ch === ">" && text[start - 1] !== "=");
            conditionNext = false;
        }
        return !closes;
    }
    /** Whether only spaces lie between the last token and `at`: no line
     *  break, and not the start of the file. */
    onLineOf(at) {
        let i = at - 1;
        while (i >= 0 && isSpace(this.text.charCodeAt(i))) {
            if (isLineEnd(this.text.charCodeAt(i)))
                return false;
            i -= 1;
        }
        return i >= 0;
    }
    /** A regular expression literal at the cursor. False (cursor unmoved)
     *  when the `/` does not close on its line. */
    regex() {
        const { text } = this;
        let i = this.pos + 1;
        let inClass = false;
        for (; i < text.length; i += 1) {
            const ch = text[i];
            if (isLineEnd(text.charCodeAt(i)))
                return false;
            if (ch === "\\")
                i += 1;
            else if (ch === "[")
                inClass = true;
            else if (ch === "]")
                inClass = false;
            else if (ch === "/" && !inClass)
                break;
        }
        if (i >= text.length)
            return false;
        const start = this.pos;
        this.pos = i + 1;
        while (this.pos < text.length && isIdentifierPart(this.code()))
            this.pos += 1;
        this.tokens.push({
            kind: "punct",
            value: "/…/",
            index: start,
        });
        return true;
    }
    /** A template literal at the cursor. Its text is skipped; each `${…}` is
     *  JS. False when a `${` never closes. */
    template() {
        const { text } = this;
        const start = this.pos;
        let substitutions = 0;
        this.pos += 1;
        while (this.pos < text.length) {
            const ch = text[this.pos];
            if (ch === "\\")
                this.pos += 2;
            else if (ch === "`")
                break;
            else if (ch === "$" && text[this.pos + 1] === "{") {
                this.pos += 2;
                substitutions += 1;
                if (!this.js(true))
                    return false;
            }
            else
                this.pos += 1;
        }
        this.tokens.push({
            kind: substitutions === 0 ? "str" : "tpl",
            value: substitutions === 0 ? text.slice(start + 1, this.pos) : "",
            index: start,
        });
        this.pos += 1;
        return true;
    }
    /** Whether the `<` at the cursor, where an expression can start, can be
     *  a tag: `<Name` or `<>`, and not one already refused. */
    opensTag() {
        if (this.refused.has(this.pos))
            return false;
        const next = this.pos + 1;
        return this.text[next] === ">" || isIdentifierStart(this.code(next));
    }
    /** Try the `<` at the cursor as an element. On refusal everything it
     *  read is dropped and the cursor is back on the `<`. */
    attempt() {
        const start = this.pos;
        const tokens = this.tokens.length;
        const tags = this.tags.length;
        const depth = this.depth;
        if (this.element())
            return true;
        this.wasted += this.pos - start;
        if (this.wasted > 16 * this.text.length + 4096)
            throw GAVE_UP_ON_TAGS;
        this.depth = depth;
        this.refused.add(start);
        this.tokens.length = tokens;
        this.tags.length = tags;
        this.pos = start;
        return false;
    }
    /** An element at the cursor (`<`): its opening tag, and its children up
     *  to the matching closing tag. `null` when it is not one. */
    element() {
        const { text } = this;
        if (++this.depth > MAX_DEPTH)
            throw TOO_DEEP;
        const index = this.pos;
        this.pos += 1;
        this.skipSpace();
        const name = this.name(true);
        const tag = {
            name,
            index,
            end: index,
            selfClosing: false,
            empty: false,
            attributes: new Map(),
        };
        // `<Table<Row> …>`: type arguments.
        if (name && text[this.pos] === "<") {
            let depth = 0;
            for (; this.pos < text.length; this.pos += 1) {
                if (text[this.pos] === "<")
                    depth += 1;
                else if (text[this.pos] === ">" && --depth === 0)
                    break;
            }
            this.pos += 1;
        }
        for (;;) {
            this.skipSpace();
            if (this.pos >= text.length)
                return null;
            if (this.comment())
                continue;
            const ch = text[this.pos];
            if (ch === "/" && text[this.pos + 1] === ">") {
                if (!name)
                    return null;
                this.pos += 2;
                tag.selfClosing = true;
                this.tags.push(tag);
                tag.end = this.pos;
                this.depth -= 1;
                return tag;
            }
            if (ch === ">") {
                this.pos += 1;
                this.tags.push(tag);
                const inside = this.pos;
                if (!this.children(tag))
                    return null;
                // JSX drops text that is only spaces and tabs when it spans a line;
                // on one line (`<li> </li>`) the space is a child, and so is any
                // other space character (a no-break space is text on the page).
                // `{/* a note */}` and `{}` are no child at all: React hands the
                // part nothing, so its default content still renders.
                const between = text
                    .slice(inside, text.lastIndexOf("<", this.pos - 1))
                    .replace(COMMENT_ONLY_CHILD, "");
                tag.empty =
                    between === "" ||
                        (/^[ \t\r\n]*$/.test(between) && /[\r\n]/.test(between));
                tag.end = this.pos;
                this.depth -= 1;
                return tag;
            }
            if (!name)
                return null;
            if (ch === "{") {
                // `{...props}`: its tokens are code like any other.
                this.pos += 1;
                if (!this.js(true))
                    return null;
                continue;
            }
            const attribute = this.name(true);
            if (!attribute)
                return null;
            this.skipSpace();
            if (text[this.pos] !== "=") {
                tag.attributes.set(attribute, { kind: "bare" });
                continue;
            }
            this.pos += 1;
            this.skipSpace();
            const value = this.attributeValue();
            if (!value)
                return null;
            tag.attributes.set(attribute, value);
        }
    }
    attributeValue() {
        const { text } = this;
        const ch = text[this.pos];
        if (ch === '"' || ch === "'") {
            // A JSX string has no escapes and may span lines.
            const end = text.indexOf(ch, this.pos + 1);
            if (end < 0)
                return null;
            const value = text.slice(this.pos + 1, end);
            this.pos = end + 1;
            return { kind: "string", value };
        }
        if (ch === "<") {
            const tag = this.element();
            return tag && { kind: "element", tag };
        }
        if (ch !== "{")
            return null;
        this.pos += 1;
        this.skipSpace();
        const start = this.pos;
        const tokens = this.tokens.length;
        const tags = this.tags.length;
        if (!this.js(true))
            return null;
        // `{<Tag … />}`: one element and nothing else.
        for (let at = tags; at < this.tags.length; at += 1) {
            const tag = this.tags[at];
            if (tag.index !== start)
                continue;
            if (text.slice(tag.end, this.pos - 1).trim() === "")
                return { kind: "element", tag };
        }
        return {
            kind: "expression",
            // Without the closing `}`.
            tokens: [tokens, this.tokens.length - 1],
            tags: [tags, this.tags.length],
        };
    }
    /** JSX children up to and including `</name>`. Text is skipped; `{…}` is
     *  JS. False when the closing tag never comes or names another tag, or
     *  when the text holds a bare `>` or `}`: JSX text cannot, so this was
     *  never an element (`<T>(x: T) => T`), and saying so at once keeps going
     *  back cheap. */
    children(tag) {
        const { text } = this;
        const { name } = tag;
        while (this.pos < text.length) {
            const ch = text[this.pos];
            if (ch === "{") {
                this.pos += 1;
                if (!this.js(true))
                    return false;
            }
            else if (ch === "<") {
                let i = this.pos + 1;
                while (i < text.length && isSpace(this.code(i)))
                    i += 1;
                if (text[i] !== "/") {
                    if (!this.element())
                        return false;
                    continue;
                }
                this.pos = i + 1;
                this.skipSpace();
                const closing = this.name(true);
                this.skipSpace();
                if (closing !== name || text[this.pos] !== ">")
                    return false;
                this.pos += 1;
                return true;
            }
            else if (ch === ">" || ch === "}")
                return false;
            else
                this.pos += 1;
        }
        return false;
    }
}
/** How far past a `:` the `=` of a declaration is looked for. */
const MAX_TYPE_TOKENS = 64;
/** A statement this does not understand is skipped: it names nothing. */
function readFacts(tokens, text) {
    const facts = {
        imports: new Map(),
        exports: new Map(),
        stars: [],
        renames: new Map(),
        passive: new Set(),
    };
    const is = (at, kind, value) => tokens[at]?.kind === kind &&
        (value === undefined || tokens[at].value === value);
    /** A plain name: one identifier, not a member and not a chain. */
    const plain = (at) => is(at, "id") && !tokens[at].member && !tokens[at].value.includes(".");
    const word = (at, value) => is(at, "id", value) && !tokens[at].member;
    /** The module a string token names, escapes read. */
    const specifier = (at) => is(at, "str") ? decodeString(tokens[at].value) : null;
    const passive = (from, to) => {
        for (let at = from; at < to; at += 1)
            facts.passive.add(at);
    };
    /** Whether the token at `at` is written straight after the one before it,
     *  with only space between: JSX leaves no tokens, so in
     *  `const a = <Mine as={Row} />` the token after `=` is `Row`. */
    const follows = (at) => /^\S+\s*$/.test(text.slice(tokens[at - 1].index, tokens[at].index));
    const first = (map, key, value) => {
        if (!map.has(key))
            map.set(key, value);
    };
    /**
     * The `{ a, b as c }` (or, destructuring, `{ a, b: c }`) at `open`, as
     * [first name, second name, type-only] entries and where its `}` is.
     * `null` for anything else: a default value, a rest, a nested pattern, a
     * string name.
     */
    const clause = (open, destructuring) => {
        const renames = (at) => destructuring ? is(at, "punct", ":") : is(at, "id", "as");
        const pairs = [];
        let at = open + 1;
        for (;;) {
            if (is(at, "punct", "}"))
                return { pairs, close: at };
            if (!plain(at))
                return null;
            let one = tokens[at].value;
            at += 1;
            // `import { type Props }`: the modifier, not a name.
            let typeOnly = false;
            if (!destructuring && one === "type" && plain(at) && !renames(at)) {
                typeOnly = true;
                one = tokens[at].value;
                at += 1;
            }
            let two = one;
            if (renames(at) && plain(at + 1)) {
                two = tokens[at + 1].value;
                at += 2;
            }
            pairs.push([one, two, typeOnly]);
            if (is(at, "punct", ","))
                at += 1;
            else if (!is(at, "punct", "}"))
                return null;
        }
    };
    /** Whether a reference that ends just before `at` ends its statement: a
     *  `;`, a `,`, a `}`, the end of the file, or a new line that starts with
     *  a name. Anything else goes on (`ApiKeys[name]`, `memo(Row)`). */
    const ends = (at) => {
        const token = tokens[at];
        if (!token)
            return true;
        if (token.kind === "punct")
            return token.value === ";" || token.value === "," || token.value === "}";
        return (token.kind === "id" &&
            LINE_END.test(text.slice(tokens[at - 1].index, token.index)));
    };
    const readImport = (i) => {
        let at = i + 1;
        // `import type …` binds no value (`import type from "…"` and
        // `import type, { … }` import a default named `type`).
        let typeOnly = false;
        if (word(at, "type") &&
            !word(at + 1, "from") &&
            !is(at + 1, "punct", ",")) {
            typeOnly = true;
            at += 1;
        }
        const names = [];
        if (plain(at) && (word(at + 1, "from") || is(at + 1, "punct", ","))) {
            names.push([tokens[at].value, "default"]);
            at += is(at + 1, "punct", ",") ? 2 : 1;
        }
        if (is(at, "punct", "*") && word(at + 1, "as") && plain(at + 2)) {
            names.push([tokens[at + 2].value, null]);
            at += 3;
        }
        else if (is(at, "punct", "{")) {
            const named = clause(at, false);
            if (!named)
                return;
            for (const [imported, local, type] of named.pairs)
                if (!type)
                    names.push([local, imported]);
            at = named.close + 1;
        }
        const origin = word(at, "from") ? specifier(at + 1) : null;
        if (origin === null)
            return;
        passive(i, at + 2);
        if (typeOnly)
            return;
        for (const [local, imported] of names)
            first(facts.imports, local, { imported, origin });
    };
    const readExport = (i) => {
        let at = i + 1;
        let typeOnly = false;
        if (word(at, "type") &&
            (is(at + 1, "punct", "{") || is(at + 1, "punct", "*"))) {
            typeOnly = true;
            at += 1;
        }
        if (is(at, "punct", "*")) {
            let exported = null;
            if (word(at + 1, "as") && plain(at + 2)) {
                exported = tokens[at + 2].value;
                at += 2;
            }
            const origin = word(at + 1, "from") ? specifier(at + 2) : null;
            if (origin === null)
                return;
            passive(i, at + 3);
            if (typeOnly)
                return;
            if (exported === null)
                facts.stars.push(origin);
            else
                first(facts.exports, exported, { imported: null, origin });
            return;
        }
        if (word(at, "default")) {
            // `export default Row`: the reference is this module's default export.
            const value = at + 1;
            if (is(value, "id") &&
                !tokens[value].member &&
                follows(value) &&
                ends(value + 1)) {
                first(facts.exports, "default", { local: tokens[value].value });
                facts.passive.add(value);
            }
            return;
        }
        if (!is(at, "punct", "{")) {
            // `export function Row`, `export class Row`: a name of the module's
            // own, which hides what an `export *` would pass on under it.
            while (["declare", "async", "abstract"].some((one) => word(at, one)))
                at += 1;
            if (word(at, "function") || word(at, "class")) {
                at += is(at + 1, "punct", "*") ? 2 : 1;
                if (plain(at))
                    first(facts.exports, tokens[at].value, { local: tokens[at].value });
            }
            return;
        }
        const names = clause(at, false);
        if (!names)
            return;
        const from = word(names.close + 1, "from");
        const origin = from ? specifier(names.close + 2) : null;
        if (from && origin === null)
            return;
        passive(i, names.close + (from ? 3 : 1));
        for (const [one, exported, type] of names.pairs) {
            if (typeOnly || type)
                continue;
            first(facts.exports, exported, origin === null ? { local: one } : { imported: one, origin });
        }
    };
    /** The declarators after the `const` / `let` / `var` at `i` that are plain
     *  renames: `K = ApiKeys`, `{ List, Row: R } = ApiKeys`, either with a type
     *  (`List: typeof ApiKeys.List = ApiKeys.List`) or a cast
     *  (`K = ApiKeys as Parts`). */
    const readDeclaration = (i, exported) => {
        let at = i + 1;
        for (;;) {
            let names;
            let after;
            if (plain(at)) {
                names = [[null, tokens[at].value]];
                after = at + 1;
                // Exported, the name is the module's own whatever it is given.
                if (exported)
                    first(facts.exports, tokens[at].value, { local: tokens[at].value });
            }
            else if (is(at, "punct", "{")) {
                const pattern = clause(at, true);
                if (!pattern)
                    return;
                names = pattern.pairs.map(([member, local]) => [member, local]);
                after = pattern.close + 1;
            }
            else
                return;
            if (is(after, "punct", ":")) {
                // Past the type, to the `=` that is not the `=>` of a function type.
                const limit = after + MAX_TYPE_TOKENS;
                while (!is(after, "punct", "=") || is(after + 1, "punct", ">")) {
                    if (after >= limit || !tokens[after] || is(after, "punct", ";"))
                        return;
                    after += 1;
                }
            }
            const value = after + 1;
            if (!is(after, "punct", "=") ||
                !is(value, "id") ||
                tokens[value].member ||
                !follows(value))
                return;
            const cast = word(value + 1, "as") || word(value + 1, "satisfies");
            if (!cast && !ends(value + 1))
                return;
            const from = tokens[value].value;
            for (const [member, local] of names) {
                first(facts.renames, local, member === null ? from : `${from}.${member}`);
                if (exported)
                    first(facts.exports, local, { local });
            }
            passive(at, value + 1);
            if (cast || !is(value + 1, "punct", ","))
                return;
            at = value + 2;
        }
    };
    for (let i = 0; i < tokens.length; i += 1) {
        const token = tokens[i];
        if (token.kind !== "id" || token.member)
            continue;
        if (token.value === "import") {
            // A dynamic `import("…")` is not followed.
            if (!is(i + 1, "punct", "("))
                readImport(i);
        }
        else if (token.value === "export")
            readExport(i);
        else if (token.value === "const" ||
            token.value === "let" ||
            token.value === "var")
            readDeclaration(i, word(i - 1, "export"));
    }
    return facts;
}
const MODULE = "*";
/** A path as its segments, `.` and `..` worked out. */
function pathSegments(path) {
    const out = [];
    for (const segment of path.replace(/\\/g, "/").split("/")) {
        if (segment === "" || segment === ".")
            continue;
        if (segment === ".." && out.length > 0 && out[out.length - 1] !== "..")
            out.pop();
        else
            out.push(segment);
    }
    return out;
}
const SCRIPT_EXTENSIONS = [
    ".ts",
    ".tsx",
    ".mts",
    ".cts",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
];
/** The TypeScript sources a specifier written with a JS extension may stand
 *  for (`./keys.js` is `keys.ts` or `keys.tsx`). */
const WRITTEN_AS = {
    ".js": [".ts", ".tsx"],
    ".jsx": [".tsx"],
    ".mjs": [".mts"],
    ".cjs": [".cts"],
};
/**
 * The scanned file a relative specifier names, read from the importing
 * file's folder: the file itself (or the TypeScript source its JS extension
 * stands for), else the file with a script extension added, else the `index`
 * file of that folder. `null` when it is not relative (a package, a path
 * alias), when no scanned file answers, or when more than one does at the
 * same step (`keys.ts` beside `keys.tsx`: which one wins is the bundler's
 * choice). Paths are compared exactly, letter case included.
 */
function resolveSpecifier(paths, importer, specifier) {
    if (!/^\.\.?(\/|$)/.test(specifier))
        return null;
    const base = pathSegments(`${importer}/../${specifier}`).join("/");
    const extension = /\.[cm]?[jt]sx?$/.exec(base)?.[0];
    const stem = extension ? base.slice(0, -extension.length) : base;
    const steps = [
        extension
            ? [base, ...(WRITTEN_AS[extension] ?? []).map((as) => stem + as)]
            : [],
        SCRIPT_EXTENSIONS.map((add) => base + add),
        SCRIPT_EXTENSIONS.map((add) => `${base}/index${add}`),
    ];
    for (const step of steps) {
        const found = step.flatMap((path) => paths.get(path) ?? []);
        if (found.length > 0)
            return found.length === 1 ? found[0] : null;
    }
    return null;
}
/** How many modules and renames one name is followed through. */
const MAX_HOPS = 64;
/**
 * What a name stands for, followed from module to module. An import is read
 * against the exports of the module its specifier leads to: a name means
 * what THAT module exports under it, never what a module elsewhere happens
 * to export under the same name. Where it cannot tell (a cycle, a chain
 * longer than `MAX_HOPS`, the work bound) the answer is `null`.
 */
class Resolver {
    modules;
    paths;
    known;
    found = new Map();
    sources = new Map();
    /** The questions being answered now, outermost first. */
    asking = new Set();
    /** An answer below was cut short, so a `null` above it is not final. */
    cut = false;
    /** Questions left to ask. Bounded, so a frontend built of modules that
     *  re-export one another cannot make the scan slow. */
    budget;
    constructor(modules, paths, 
    /** Every graph name and every prefix of one (`ApiKeys`,
     *  `ApiKeys.List`): what an `export *` of the SDK passes on. */
    known) {
        this.modules = modules;
        this.paths = paths;
        this.known = known;
        this.budget = 64 * modules.length + 1_000_000;
    }
    ask(key, answer) {
        const done = this.found.get(key);
        if (done !== undefined)
            return done;
        if (this.asking.has(key) ||
            this.asking.size >= MAX_HOPS ||
            --this.budget < 0) {
            this.cut = true;
            return null;
        }
        const outer = this.cut;
        this.cut = false;
        this.asking.add(key);
        const target = answer();
        this.asking.delete(key);
        // A `null` that came of cutting a cycle short is final only once the
        // outermost question is answered.
        if (target !== null || !this.cut || this.asking.size === 0)
            this.found.set(key, target);
        this.cut ||= outer;
        return target;
    }
    source(id, specifier) {
        const key = `${id}:${specifier}`;
        let source = this.sources.get(key);
        if (source === undefined) {
            source = SDK_IMPORT.test(specifier)
                ? "sdk"
                : resolveSpecifier(this.paths, this.modules[id].file.path, specifier);
            this.sources.set(key, source);
        }
        return source;
    }
    /** What `name` taken from a specifier of module `id` stands for (`null`:
     *  all of it). */
    from(id, specifier, name) {
        const source = this.source(id, specifier);
        if (source === "sdk")
            return name ?? "";
        if (source === null)
            return null;
        return name === null ? MODULE + source : this.exported(source, name);
    }
    /** What module `id` exports as `name`: its own export, or else (never for
     *  `default`) what the modules its `export *` lead to export, nearest
     *  first. A module's own export of the name hides what its `export *`
     *  would pass on. */
    exported(id, name) {
        return this.ask(`${id}>${name}`, () => {
            const queue = [id];
            const seen = new Set(queue);
            for (let next = 0; next < queue.length; next += 1) {
                const at = queue[next];
                const facts = this.modules[at].facts;
                if (!facts)
                    continue;
                const own = facts.exports.get(name);
                if (own) {
                    const target = "local" in own
                        ? this.reference(at, own.local)
                        : this.from(at, own.origin, own.imported);
                    if (target !== null)
                        return target;
                    continue;
                }
                if (name === "default")
                    break;
                for (const star of facts.stars) {
                    const source = this.source(at, star);
                    if (source === "sdk") {
                        if (this.known.has(name))
                            return name;
                    }
                    else if (source !== null && !seen.has(source)) {
                        seen.add(source);
                        queue.push(source);
                    }
                }
            }
            return null;
        });
    }
    /** What the local `name` of module `id` stands for: an import, or a
     *  rename of one. */
    local(id, name) {
        const facts = this.modules[id].facts;
        const imported = facts?.imports.get(name);
        const renamed = facts?.renames.get(name);
        if (!imported && renamed === undefined)
            return null;
        return this.ask(`${id}<${name}`, () => imported
            ? this.from(id, imported.origin, imported.imported)
            : this.reference(id, renamed));
    }
    /** What a reference (`K`, `K.List`, `UI.K.List`) written in module `id`
     *  stands for. */
    reference(id, reference) {
        const [root, ...members] = reference.split(".");
        let target = this.local(id, root);
        for (const member of members) {
            if (target === null)
                return null;
            if (target.startsWith(MODULE))
                target = this.exported(Number(target.slice(1)), member);
            else
                target = target === "" ? member : `${target}.${member}`;
        }
        return target;
    }
}
const INCOMPLETE = {
    nesting: [
        `nests elements or brackets more than ${MAX_DEPTH} deep, deeper than we read`,
        "Split it into smaller components.",
    ],
    elements: [
        "has too many `<` that open an element which never closes, so we could not read it to the end",
        "Close each element, or split the file into smaller ones.",
    ],
};
/** The node a tag's `data-fs-satisfies` names: a string, or an expression
 *  that is one string (`{"key-revoke"}`). */
function markerOf(tag, tokens) {
    const value = tag.attributes.get("data-fs-satisfies");
    if (value?.kind === "string")
        return value.value;
    if (value?.kind !== "expression")
        return null;
    const [from, to] = value.tokens;
    const only = tokens[from];
    return to - from === 1 && only?.kind === "str" ? only.value : null;
}
/* ── A default whose content is replaced ───────────────────────── */
/** Where the `(`, `[` or `{` at `open` closes, or `to` when it never does. */
function closingOf(tokens, open, to) {
    let depth = 0;
    for (let at = open; at < to; at += 1) {
        const token = tokens[at];
        if (token.kind !== "punct" || token.container)
            continue;
        if ("([{".includes(token.value))
            depth += 1;
        else if (")]}".includes(token.value) && --depth === 0)
            return at;
    }
    return to;
}
const LITERALS = new Set(["null", "undefined", "true", "false"]);
/**
 * Whether the tokens `[from, to)` are a function written in place (an arrow
 * or a `function` expression, `async` or not) that plainly throws away the
 * content it is handed. A part hands a `render` function its props, the
 * content among them as `children`, as the FIRST argument. So the function
 * discards when it:
 *  - returns nothing but a literal (`() => null`, `(props) => "Soon"`,
 *    `({ children }) => { log(children); return null; }`);
 *  - or holds JSX of its own while nothing in its body names the props it
 *    was handed or their children (`() => <li>Soon</li>`,
 *    `(props) => <li className={props.className} />`).
 *
 * Everything else keeps the credit: a function with JSX that names what it
 * was handed anywhere at all (even where that places nothing), one that
 * returns a call or a condition, parameters the scan does not read, and a
 * `render` that is not a function written in place.
 */
function plainlyDiscards(tokens, from, to, jsx) {
    const id = (at, value) => at < to &&
        tokens[at].kind === "id" &&
        !tokens[at].member &&
        (value === undefined || tokens[at].value === value);
    const punct = (at, value) => at >= from &&
        at < to &&
        tokens[at].kind === "punct" &&
        tokens[at].value === value;
    const arrowAt = (at) => punct(at, "=") && punct(at + 1, ">");
    // Its parameters `[open, close)` and where its body starts.
    let at = from;
    if (id(at, "async") && (punct(at + 1, "(") || id(at + 1)))
        at += 1;
    const arrow = !id(at, "function");
    let params;
    let body;
    if (!arrow) {
        at += punct(at + 1, "*") ? 2 : 1;
        if (id(at))
            at += 1;
        if (!punct(at, "("))
            return false;
        const close = closingOf(tokens, at, to);
        params = [at + 1, close];
        // Past a return type to the block.
        body = close + 1;
        while (body < to && !punct(body, "{"))
            body += 1;
        if (body >= to)
            return false;
    }
    else if (punct(at, "(")) {
        const close = closingOf(tokens, at, to);
        // Past a return type (`(props): ReactNode => …`) to the arrow.
        let arrowIndex = close + 1;
        if (punct(arrowIndex, ":")) {
            while (arrowIndex < to && !arrowAt(arrowIndex)) {
                if (punct(arrowIndex, "(") || punct(arrowIndex, "{"))
                    arrowIndex = closingOf(tokens, arrowIndex, to);
                arrowIndex += 1;
            }
        }
        if (!arrowAt(arrowIndex))
            return false;
        params = [at + 1, close];
        body = arrowIndex + 2;
    }
    else if (id(at) && !tokens[at].value.includes(".") && arrowAt(at + 1)) {
        params = [at, at + 1];
        body = at + 3;
    }
    else
        return false;
    // The names that hold what the function was handed: its first parameter,
    // or the `children` and the `...rest` taken out of it.
    const handed = new Set(arrow ? [] : ["arguments"]);
    let props = null;
    const head = tokens[params[0]];
    if (params[0] < params[1] && head) {
        if (head.kind === "id")
            props = head.value;
        else if (head.kind !== "punct" || head.value !== "{")
            return false;
        else {
            const close = closingOf(tokens, params[0], params[1]);
            for (let inner = params[0] + 1; inner < close; inner += 1) {
                const token = tokens[inner];
                if (token.kind === "punct" && "([{".includes(token.value))
                    inner = closingOf(tokens, inner, close);
                if (token.kind !== "id")
                    continue;
                if (punct(inner - 1, "."))
                    handed.add(token.value);
                else if (token.value === "children") {
                    const renamed = punct(inner + 1, ":") && tokens[inner + 2];
                    handed.add(renamed && renamed.kind === "id" ? renamed.value : "children");
                }
            }
        }
    }
    // What it returns: all of an arrow's expression body, or each `return …`
    // of a block (a block with none returns nothing).
    const literal = (start, end) => {
        while (punct(start, "(") && closingOf(tokens, start, end) === end - 1) {
            start += 1;
            end -= 1;
        }
        const only = tokens[start];
        if (end - start !== 1 || !only)
            return false;
        return only.kind === "id"
            ? !only.member && LITERALS.has(only.value)
            : only.kind === "str" || isDigit(only.value.charCodeAt(0));
    };
    let literals = true;
    if (arrow && !punct(body, "{"))
        literals = literal(body, to);
    else {
        const close = closingOf(tokens, body, to);
        for (let inner = body + 1; literals && inner < close; inner += 1) {
            if (!id(inner, "return"))
                continue;
            let end = inner + 1;
            for (; end < close && !punct(end, ";"); end += 1) {
                if (punct(end, "(") || punct(end, "{") || punct(end, "["))
                    end = closingOf(tokens, end, close);
            }
            // JSX leaves no tokens: with any in the function, an empty `return`
            // may be returning it.
            literals = end === inner + 1 ? !jsx : literal(inner + 1, end);
            inner = end;
        }
    }
    if (literals)
        return true;
    if (!jsx)
        return false;
    for (let inner = body; inner < to; inner += 1) {
        if (!id(inner))
            continue;
        const path = tokens[inner].value.split(".");
        if (handed.has(path[0]))
            return false;
        if (path[0] === props && (path.length === 1 || path[1] === "children"))
            return false;
    }
    return true;
}
/**
 * Whether a tag with no children still renders its default content. It does
 * not when it is given a `children` prop, a `render` element with content of
 * its own (`render={<li>…</li>}`), or a `render` function written in place
 * that plainly throws its content away (see `plainlyDiscards`). Any other
 * `render` keeps the credit.
 */
function keepsDefaultContent(lexed, tag) {
    if (tag.attributes.has("children"))
        return false;
    const render = tag.attributes.get("render");
    if (!render || render.kind === "bare" || render.kind === "string") {
        return true;
    }
    if (render.kind === "element") {
        return ((render.tag.selfClosing || render.tag.empty) &&
            !render.tag.attributes.has("children"));
    }
    const [from, to] = render.tokens;
    return !plainlyDiscards(lexed.tokens, from, to, render.tags[0] < render.tags[1]);
}
/**
 * Whether a prop that switches a part's behaviour on is written on: bare
 * (`confirm`), or with any value but one that is plainly off (`{false}`,
 * `{null}`, `{undefined}`). A prop that is not written is off, whatever a
 * `{...props}` beside it may carry.
 */
function isOn(lexed, value) {
    if (!value)
        return false;
    if (value.kind !== "expression")
        return true;
    const [from, to] = value.tokens;
    const only = lexed.tokens[from];
    return !(to - from === 1 &&
        value.tags[0] === value.tags[1] &&
        only?.kind === "id" &&
        !only.member &&
        (only.value === "false" ||
            only.value === "null" ||
            only.value === "undefined"));
}
function lineOf(text, index) {
    let line = 1;
    for (let i = 0; i < index; i += 1)
        if (text[i] === "\n")
            line += 1;
    return line;
}
/**
 * The dependency-graph nodes the given source files provide.
 *
 * ```ts
 * scanFrontendSource(dependencyGraph, [
 *   { path: "src/pages/keys.tsx", text: "<ApiKeys.Row />" },
 * ]).provided; // ["key-list", "key-revoke", …]
 * ```
 *
 * Check `incomplete` before you trust the rest: a file listed there could
 * not be read to its end, so what it provides and requires is unknown.
 */
export function scanFrontendSource(graph, files) {
    // JSX name → the nodes it provides always / only with its default content
    // / has whatever fills it.
    const always = new Map();
    const withDefaults = new Map();
    const holds = new Map();
    // Every name the graph knows, and every prefix of one (`ApiKeys`).
    const known = new Set();
    const know = (name) => {
        const segments = name.split(".");
        for (let length = 1; length <= segments.length; length += 1)
            known.add(segments.slice(0, length).join("."));
    };
    const push = (map, name, node) => {
        know(name);
        const list = map.get(name);
        if (list)
            list.push(node);
        else
            map.set(name, [node]);
    };
    for (const [id, node] of Object.entries(graph.nodes)) {
        for (const name of node.parts)
            push(always, name, id);
        for (const name of node.defaults)
            push(withDefaults, name, id);
        for (const name of node.holders ?? [])
            push(holds, name, id);
    }
    // The `part` conditions of the rules, by the part they name.
    const conditions = new Map();
    for (const rule of graph.rules) {
        if (!("part" in rule.when))
            continue;
        know(rule.when.part);
        const list = conditions.get(rule.when.part) ?? [];
        list.push({ prop: rule.when.prop, key: partConditionKey(rule.when) });
        conditions.set(rule.when.part, list);
    }
    // The `default` conditions of the rules: the parts that, left with their
    // default content, include a control some rule is about.
    const defaultConditions = new Set();
    for (const rule of graph.rules) {
        if (!("default" in rule.when))
            continue;
        know(rule.when.default);
        defaultConditions.add(rule.when.default);
    }
    const evidence = {};
    const written = new Set();
    const held = new Set();
    const incomplete = [];
    // First every file on its own: its markers, and what it imports, renames
    // and exports. Its tokens are not kept (a frontend is tens of megabytes of
    // text); a file that turns out to use the SDK is lexed again below.
    const modules = [];
    /** Every scanned file's path, worked out, to its module. */
    const paths = new Map();
    for (const file of files) {
        if (!/\.[cm]?[jt]sx?$/.test(file.path))
            continue;
        const path = pathSegments(file.path).join("/");
        if (!paths.has(path))
            paths.set(path, modules.length);
        const entry = { file, markers: [], facts: null };
        modules.push(entry);
        const lexed = new Lexer(file.text, !NO_JSX_FILE.test(file.path));
        const failure = lexed.run();
        if (failure) {
            const [reason, fix] = INCOMPLETE[failure];
            incomplete.push({ path: file.path, reason, fix });
            continue;
        }
        for (const tag of lexed.tags) {
            const id = markerOf(tag, lexed.tokens);
            if (id !== null && id in graph.nodes)
                entry.markers.push([id, tag.index]);
        }
        const facts = readFacts(lexed.tokens, file.text);
        if (facts.imports.size > 0 || facts.exports.size > 0 || facts.stars.length)
            entry.facts = facts;
    }
    // Then every use of a name that stands for a part of the SDK.
    const resolver = new Resolver(modules, paths, known);
    modules.forEach((entry, id) => {
        const { file, markers, facts } = entry;
        const provide = (node, index) => {
            if (!(node in evidence))
                evidence[node] = `${file.path}:${lineOf(file.text, index)}`;
        };
        for (const [node, index] of markers)
            provide(node, index);
        if (!facts)
            return;
        // Only an import gives a name a meaning; a rename starts from one.
        const reaches = [...facts.imports.keys()].some((name) => resolver.reference(id, name) !== null);
        if (!reaches)
            return;
        const lexed = new Lexer(file.text, !NO_JSX_FILE.test(file.path));
        if (lexed.run())
            return; // Reported the first time.
        const { tokens } = lexed;
        /** One use of `name`: as a tag, or (`tag: null`) as a value. */
        const use = (name, index, tag) => {
            const target = resolver.reference(id, name);
            if (target === null || target.startsWith(MODULE))
                return;
            const segments = target === "" ? [] : target.split(".");
            // A longer chain still names its part: `ApiKeys.RevokeButton.name`.
            for (let length = 1; length <= segments.length; length += 1) {
                const part = segments.slice(0, length).join(".");
                for (const node of always.get(part) ?? [])
                    provide(node, index);
                for (const condition of conditions.get(part) ?? []) {
                    // A prop counts only where it is written: on this tag.
                    if (condition.prop === undefined ||
                        (tag !== null &&
                            length === segments.length &&
                            isOn(lexed, tag.attributes.get(condition.prop))))
                        written.add(condition.key);
                }
            }
            // A holder written as a tag has its node, whatever fills it.
            if (tag !== null)
                for (const node of holds.get(target) ?? [])
                    held.add(node);
            // A default named as a value (`memo(ApiKeysPanel)`,
            // `render={ApiKeys.Row}`) is rendered somewhere the scan does not
            // see: it is taken to keep its default content.
            if (tag === null ||
                ((tag.selfClosing || tag.empty) && keepsDefaultContent(lexed, tag))) {
                for (const node of withDefaults.get(target) ?? [])
                    provide(node, index);
                // What a default brings in unnamed is asked for only where the tag is
                // written: a name passed around as a value may never be rendered.
                if (tag !== null && defaultConditions.has(target))
                    written.add(defaultConditionKey(target));
            }
        };
        const punct = (at, value) => tokens[at]?.kind === "punct" && tokens[at].value === value;
        for (const tag of lexed.tags)
            use(tag.name, tag.index, tag);
        tokens.forEach((token, at) => {
            if (token.kind !== "id" || token.member || facts.passive.has(at))
                return;
            // A type, not a value: `typeof ApiKeys.List`.
            const before = tokens[at - 1];
            if (before?.kind === "id" && !before.member && before.value === "typeof")
                return;
            // The key of an object literal (`{ ApiKeys: 1 }`) names nothing.
            if (punct(at + 1, ":") && (punct(at - 1, "{") || punct(at - 1, ",")))
                return;
            use(token.value, token.index, null);
        });
    });
    // A held node is a condition of its own only where nothing provides it.
    for (const node of held) {
        if (!(node in evidence))
            written.add(nodeConditionKey(node));
    }
    return {
        provided: Object.keys(evidence).sort(),
        evidence,
        written: [...written].sort(),
        incomplete,
    };
}
