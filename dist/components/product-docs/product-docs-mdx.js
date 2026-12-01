// Ported from apps/dev-portal/src/components/product-docs/product-docs-mdx.ts
// (frontmatter, heading extraction, slugify, CodeRail handling — verbatim),
// plus `extractMdxSegments`: the SSR app compiled MDX so `<CodeBlock>` /
// `<CodeTab>` executed as components; the SDK's managed docs experience
// renders markdown with react-markdown (no JSX execution), so the doc source
// is split into plain markdown segments interleaved with parsed code-card
// blocks BEFORE render.
//
// C-LANG wires multi-language into the parse: every code tab carries an
// optional `lang` (classified via docs-chrome), and `<LangBlock lang=…>`
// regions parse to a `langBlock` segment kind (passthrough + recursion like
// `<CodeRail>`, keeping the `lang` so the renderer can show/skip per the active
// language). Both are ADDITIVE — a single-language doc parses byte-identically.
import { classifyTabLanguage, codeBlockTab, parseCodeBlockInfo, } from "../docs-chrome/index.js";
import { isJsWhitespace, isLineTerminator, isWhitespaceFrom, } from "./text-scan.js";
/** A leading byte-order mark is not content. */
function stripBom(source) {
    return source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
}
// ── Linear-time scanners ───────────────────────────────────────────
//
// Doc sources are builder-authored, so nothing here may backtrack
// super-linearly. The scanners below replace
// regexes that did (`/^\s*(\w+)\s*:\s*"?([^"\n]+)"?\s*$/` is cubic on
// `a:` + N spaces + `""`; the frontmatter, heading and lazy-block patterns
// are quadratic) and reproduce each one's matches EXACTLY — pinned against
// the original patterns by an equivalence fuzz test
// (test/product-docs-linear-scan.test.ts).
/**
 * The frontmatter block of `/^---\s*\n([\s\S]*?)\n---/`: `body` is the
 * capture, `closeEnd` the index just past the closing `---`. Null = no match.
 */
function matchFrontmatterBlock(source) {
    if (!source.startsWith("---"))
        return null;
    let wsEnd = 3;
    while (wsEnd < source.length && isJsWhitespace(source[wsEnd]))
        wsEnd++;
    // `\s*\n` backtracks to the LAST newline of the whitespace run first.
    const lastNewline = source.lastIndexOf("\n", wsEnd - 1);
    if (lastNewline < 3)
        return null;
    const close = source.indexOf("\n---", lastNewline + 1);
    if (close !== -1) {
        return { body: source.slice(lastNewline + 1, close), closeEnd: close + 4 };
    }
    // The only other `\n---` an earlier newline of the run can reach is the
    // run's own last newline, when `---` follows it directly.
    if (lastNewline === wsEnd - 1 && source.startsWith("---", wsEnd)) {
        const previous = source.lastIndexOf("\n", lastNewline - 1);
        if (previous >= 3) {
            return {
                body: source.slice(previous + 1, lastNewline),
                closeEnd: lastNewline + 4,
            };
        }
    }
    return null;
}
function isWordChar(ch) {
    if (ch === undefined)
        return false;
    const code = ch.charCodeAt(0);
    return ((code >= 48 && code <= 57) ||
        (code >= 65 && code <= 90) ||
        (code >= 97 && code <= 122) ||
        code === 95);
}
/** The value capture of `\s*"?([^"\n]+)"?\s*$` over `value` (the text after
 *  the key's colon). Null = no match. */
function matchFrontmatterValue(value) {
    const n = value.length;
    // `[^"\n]+` from `start`, then `"?\s*$`: the run is maximal (a shorter one
    // leaves a non-blank character before the end), so it matches iff what
    // follows the run is an optional `"` and then only whitespace.
    const runFrom = (start) => {
        let end = start;
        while (end < n && value[end] !== '"' && value[end] !== "\n")
            end++;
        if (end === start)
            return null;
        const rest = value[end] === '"' ? end + 1 : end;
        return isWhitespaceFrom(value, rest) ? value.slice(start, end) : null;
    };
    let k = 0;
    while (k < n && isJsWhitespace(value[k]))
        k++;
    if (k < n && value[k] === '"') {
        const quoted = runFrom(k + 1);
        if (quoted !== null)
            return quoted;
        // `\s*` gives back one blank: the run is that blank, the quote closes it.
        if (k >= 1 && value[k - 1] !== "\n" && isWhitespaceFrom(value, k + 1)) {
            return value[k - 1];
        }
        return null;
    }
    if (k < n)
        return runFrom(k);
    // All whitespace: the capture is its last character that is not `\n`.
    for (let j = k - 1; j >= 0; j--) {
        if (value[j] !== "\n")
            return value[j];
    }
    return null;
}
/** `line.match(/^\s*(\w+)\s*:\s*"?([^"\n]+)"?\s*$/)` as `[key, value]`. */
export function matchFrontmatterLine(line) {
    let i = 0;
    while (i < line.length && isJsWhitespace(line[i]))
        i++;
    const keyStart = i;
    while (i < line.length && isWordChar(line[i]))
        i++;
    if (i === keyStart)
        return null;
    const key = line.slice(keyStart, i);
    while (i < line.length && isJsWhitespace(line[i]))
        i++;
    if (line[i] !== ":")
        return null;
    const value = matchFrontmatterValue(line.slice(i + 1));
    return value === null ? null : [key, value];
}
/** `line.match(/^(#{2,3})\s+(.+)$/)` as `{ depth, text }`. */
export function matchHeadingLine(line) {
    const depth = line.startsWith("###") ? 3 : line.startsWith("##") ? 2 : 0;
    if (depth === 0)
        return null;
    let p = depth;
    while (p < line.length && isJsWhitespace(line[p]))
        p++;
    const run = p - depth;
    if (run === 0)
        return null;
    if (p === line.length) {
        // All whitespace: `\s+` keeps all but the last character, `.+` takes it.
        const last = line[line.length - 1];
        return run >= 2 && !isLineTerminator(last) ? { depth, text: last } : null;
    }
    for (let i = p; i < line.length; i++) {
        if (isLineTerminator(line[i]))
            return null;
    }
    return { depth, text: line.slice(p) };
}
/** Remove every `open … close` block (lazy, non-overlapping, left to right)
 *  — `source.replace(/open[\s\S]*?close/g, "")` in linear time. */
function removeDelimitedBlocks(source, open, close) {
    let out = "";
    let cursor = 0;
    for (;;) {
        const start = source.indexOf(open, cursor);
        if (start === -1)
            break;
        const end = source.indexOf(close, start + open.length);
        // No closer after this opener means none after any later opener either.
        if (end === -1)
            break;
        out += source.slice(cursor, start);
        cursor = end + close.length;
    }
    return cursor === 0 ? source : out + source.slice(cursor);
}
export function stripFrontmatter(source) {
    source = stripBom(source);
    const block = matchFrontmatterBlock(source);
    if (!block)
        return source;
    // `---\s*\n?` after the body: the closing fence and every blank after it.
    let end = block.closeEnd;
    while (end < source.length && isJsWhitespace(source[end]))
        end++;
    return source.slice(end);
}
export function parsePageFrontmatter(source) {
    source = stripBom(source);
    const block = matchFrontmatterBlock(source);
    if (!block)
        return {};
    const meta = {};
    for (const line of block.body.split("\n")) {
        const kv = matchFrontmatterLine(line);
        if (!kv)
            continue;
        const key = kv[0];
        if (key === "layout" && kv[1] !== "prose" && kv[1] !== "codeRail") {
            continue;
        }
        meta[key] = kv[1];
    }
    return meta;
}
export function slugifyHeading(text) {
    return text
        .toLowerCase()
        .replace(/`([^`]+)`/g, "$1")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}
/**
 * Strip MDX JSX comments (`{&#47;* … *&#47;}`). Legal scaffolds carry them and
 * the legal renderers are plain markdown (not MDX), where they would leak as
 * literal text.
 */
export function stripMdxJsxComments(source) {
    return removeDelimitedBlocks(source, "{/*", "*/}");
}
export function extractHeadings(source) {
    return stripBusinessDocsCodeRail(stripMdxComments(stripFrontmatter(source)))
        .split("\n")
        .map((line) => {
        const match = matchHeadingLine(line);
        if (!match)
            return null;
        const text = match.text.replace(/[#*_`]/g, "").trim();
        return { id: slugifyHeading(text), text, depth: match.depth };
    })
        .filter((h) => Boolean(h));
}
export function stripBusinessDocsCodeRail(source) {
    return removeDelimitedBlocks(source, "<CodeRail>", "</CodeRail>");
}
/** `name={\`…\`}`, else `name="…"` — the captures of
 *  `/name=\{\`([\s\S]*?)\`\}/` and `/name="([^"]*)"/`, in linear time. */
export function extractAttr(attrs, name) {
    const bracedOpen = `${name}={\``;
    const braced = attrs.indexOf(bracedOpen);
    if (braced !== -1) {
        // A later opener can only close where this one would.
        const close = attrs.indexOf("`}", braced + bracedOpen.length);
        if (close !== -1) {
            return attrs.slice(braced + bracedOpen.length, close).trim();
        }
    }
    const quotedOpen = `${name}="`;
    const quoted = attrs.indexOf(quotedOpen);
    if (quoted === -1)
        return null;
    // A later `name="` would itself contain the quote that closes this one.
    const close = attrs.indexOf('"', quoted + quotedOpen.length);
    return close === -1
        ? null
        : attrs.slice(quoted + quotedOpen.length, close).trim();
}
/**
 * Scan past a JSX-ish open tag's attributes to its `>`/`/>`, tracking quote
 * and `{`…`}` expression state so template-literal attribute values (e.g.
 * `label={\`…\`}` on a CodeTab, `lang="…"` on a LangBlock, or `title="…"` on
 * a CodeGroup) can safely contain `>`.
 */
function scanTagEnd(source, attrsStart) {
    let quote = null;
    let depth = 0;
    for (let i = attrsStart; i < source.length; i++) {
        const ch = source[i];
        if (quote) {
            if (ch === "\\") {
                i++;
                continue;
            }
            if (ch === quote)
                quote = null;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            quote = ch;
            continue;
        }
        if (ch === "{") {
            depth++;
            continue;
        }
        if (ch === "}") {
            depth = Math.max(0, depth - 1);
            continue;
        }
        if (ch === ">" && depth === 0) {
            const selfClosing = source[i - 1] === "/";
            return {
                attrText: source.slice(attrsStart, selfClosing ? i - 1 : i),
                selfClosing,
                end: i + 1,
            };
        }
    }
    return null;
}
function buildCodeBlock(attrText, childrenSource) {
    const tabs = childrenSource ? extractCodeTabs(childrenSource) : [];
    if (tabs.length === 0)
        return null;
    return {
        title: extractAttr(attrText, "title") ?? "Code",
        tabs,
        method: extractAttr(attrText, "method") ?? undefined,
        endpoint: extractAttr(attrText, "endpoint") ?? undefined,
        status: extractAttr(attrText, "status") ?? undefined,
        latency: extractAttr(attrText, "latency") ?? undefined,
        tokens: extractAttr(attrText, "tokens") ?? undefined,
        cost: extractAttr(attrText, "cost") ?? undefined,
    };
}
/** Opening fence: up to 3 spaces, then 3+ backticks or 3+ tildes. */
const FENCE_OPEN = /^( {0,3})(`{3,}(?!`)|~{3,}(?!~))(.*)$/;
/**
 * Parse the code blocks inside a `<CodeGroup>` body, one `BusinessDocsCodeTab`
 * per block, read the way CommonMark reads them:
 *
 * - ``` or ~~~ blocks of 3 or more characters; the closer is the same
 *   character, at least as long, alone on its line — so a longer block can
 *   hold a shorter one, and an inline ``` in the body is body text; the
 *   opener's indentation is removed from body lines;
 * - each block's tab comes from the shared code block rule
 *   (`parseCodeBlockInfo` + `codeBlockTab`): an untitled block's language is
 *   its label; a titled one (```` ```json Response ````, or
 *   `lang title="index.ts"`) is labelled by its title and keeps its written
 *   language as `rawLang`, which alone decides its language.
 *
 * A block that is never closed is dropped.
 */
function extractFencedTabs(source) {
    const tabs = [];
    let open = null;
    let bodyLines = [];
    for (const line of source.split("\n")) {
        if (!open) {
            const match = FENCE_OPEN.exec(line);
            // A backtick block's info string cannot contain a backtick.
            if (!match || (match[2].startsWith("`") && match[3].includes("`"))) {
                continue;
            }
            open = {
                char: match[2][0],
                length: match[2].length,
                indent: match[1].length,
                info: match[3] ?? "",
            };
            bodyLines = [];
            continue;
        }
        const close = /^ {0,3}(`+|~+)\s*$/.exec(line);
        if (close &&
            close[1][0] === open.char &&
            close[1].length >= open.length) {
            const { lang, title } = parseCodeBlockInfo(open.info);
            const code = bodyLines.join("\n").replace(/\n$/, "");
            tabs.push({ ...codeBlockTab(lang, title), code });
            open = null;
            continue;
        }
        // CommonMark removes the opening block's indentation from body lines.
        bodyLines.push(line.replace(new RegExp(`^ {0,${open.indent}}`), ""));
    }
    return tabs;
}
/**
 * Build a `BusinessDocsCodeBlock` from a `<CodeGroup>` body (native fenced
 * blocks) and its attribute text (for the optional `title` attribute).
 * Returns `null` when no fenced blocks are found inside the group.
 */
function buildCodeGroup(attrText, bodySource) {
    const tabs = extractFencedTabs(bodySource);
    if (tabs.length === 0)
        return null;
    return {
        title: extractAttr(attrText, "title") ?? "Code",
        tabs,
    };
}
/** `<CodeTab label code/>` or `<CodeTab label>code text</CodeTab>` children. */
function extractCodeTabs(source) {
    const tabs = [];
    let cursor = 0;
    while (true) {
        const start = source.indexOf("<CodeTab", cursor);
        if (start === -1)
            break;
        const scanned = scanTagEnd(source, start + "<CodeTab".length);
        if (!scanned)
            break;
        const label = extractAttr(scanned.attrText, "label");
        let code = extractAttr(scanned.attrText, "code");
        cursor = scanned.end;
        if (!scanned.selfClosing) {
            const close = source.indexOf("</CodeTab>", scanned.end);
            const inner = close === -1 ? "" : source.slice(scanned.end, close).trim();
            if (!code)
                code = inner;
            cursor = close === -1 ? source.length : close + "</CodeTab>".length;
        }
        // The tab label IS the language source (a `<CodeTab label="Node.js">`
        // classifies to "node"; `<CodeTab label="Response">` to null/aux).
        if (label && code)
            tabs.push({ label, code, lang: classifyTabLanguage(label) });
    }
    return tabs;
}
/** `target.push(...items)` without spreading: a spread passes every item as
 *  a call argument and overflows the stack for a large enough array. */
function appendAll(target, items) {
    for (const item of items)
        target.push(item);
}
/** Push a markdown segment, its MDX comments removed (never shown). */
function pushMarkdown(segments, raw) {
    const content = stripMdxComments(raw);
    if (content.trim().length > 0)
        segments.push({ kind: "markdown", content });
}
/** `[start, end)` of each fenced code block (CommonMark, as
 *  {@link extractFencedTabs} reads them: ``` or ~~~, 3+ long, closed by the
 *  same character at least as long; an unclosed one runs to the end) and
 *  each terminated MDX comment `{/* … *\/}` outside fenced and inline code.
 *  An unterminated `{/*` is text. One pass over the source. */
function codeAndCommentSpans(source) {
    const fences = [];
    const comments = [];
    const length = source.length;
    const lastClose = source.lastIndexOf("*/}");
    let i = 0;
    let atLineStart = true;
    while (i < length) {
        let lineEnd = source.indexOf("\n", i);
        if (lineEnd === -1)
            lineEnd = length;
        if (atLineStart) {
            const open = FENCE_OPEN.exec(source.slice(i, lineEnd));
            if (open && !(open[2].startsWith("`") && open[3].includes("`"))) {
                const char = open[2][0];
                const minimum = open[2].length;
                let end = length;
                let cursor = lineEnd + 1;
                while (cursor < length) {
                    let next = source.indexOf("\n", cursor);
                    if (next === -1)
                        next = length;
                    const close = /^ {0,3}(`+|~+)\s*$/.exec(source.slice(cursor, next));
                    if (close && close[1][0] === char && close[1].length >= minimum) {
                        end = next;
                        break;
                    }
                    cursor = next + 1;
                }
                fences.push([i, end]);
                i = end + 1;
                atLineStart = true;
                continue;
            }
        }
        // Inline code on this line: pair backtick runs of equal length in one
        // pass (each run's next run of the same length).
        const runStarts = [];
        const runLengths = [];
        for (let p = i; p < lineEnd; p++) {
            if (source[p] !== "`")
                continue;
            let run = 1;
            while (p + run < lineEnd && source[p + run] === "`")
                run += 1;
            runStarts.push(p);
            runLengths.push(run);
            p += run - 1;
        }
        const nextSame = new Array(runStarts.length).fill(-1);
        const seen = new Map();
        for (let k = runStarts.length - 1; k >= 0; k--) {
            nextSame[k] = seen.get(runLengths[k]) ?? -1;
            seen.set(runLengths[k], k);
        }
        let k = 0;
        let p = i;
        let resumeAt = -1;
        while (p < lineEnd) {
            while (k < runStarts.length && runStarts[k] < p)
                k += 1;
            if (k < runStarts.length && runStarts[k] === p) {
                const pair = nextSame[k];
                p =
                    pair === -1
                        ? p + runLengths[k]
                        : runStarts[pair] + runLengths[pair];
                continue;
            }
            if (source.startsWith("{/*", p) && lastClose >= p + 3) {
                const end = source.indexOf("*/}", p + 3) + 3;
                comments.push([p, end]);
                p = end;
                if (p > lineEnd) {
                    resumeAt = p;
                    break;
                }
                continue;
            }
            p += 1;
        }
        if (resumeAt !== -1) {
            i = resumeAt;
            atLineStart = false;
            continue;
        }
        i = lineEnd + 1;
        atLineStart = true;
    }
    return { fences, comments };
}
/**
 * Remove MDX comments (`{/* … *\/}`, single- or multi-line) from a markdown
 * segment — MDX renders them as nothing, so a subscriber must never see
 * them. Fenced and inline code are left alone (a comment shown in an example
 * is code), and so is an unterminated `{/*`, which never swallows what
 * follows. A line that held only a comment is dropped. Applied per markdown
 * segment AFTER segmentation, so `<CodeTab>` code and `code={…}` attributes
 * are never touched.
 */
export function stripMdxComments(source) {
    if (!source.includes("{/*"))
        return source;
    const { comments } = codeAndCommentSpans(source);
    if (comments.length === 0)
        return source;
    let out = "";
    let last = 0;
    for (const [start, end] of comments) {
        out += source.slice(last, start);
        last = end;
        // A comment alone on its line(s) takes the line with it.
        const lineStart = out.lastIndexOf("\n") + 1;
        let lineEnd = source.indexOf("\n", end);
        if (lineEnd === -1)
            lineEnd = source.length;
        if (out.slice(lineStart).trim() === "" &&
            source.slice(end, lineEnd).trim() === "") {
            out = out.slice(0, lineStart);
            last = Math.min(lineEnd + 1, source.length);
        }
    }
    return out + source.slice(last);
}
/**
 * The source with fenced code blocks and MDX comments replaced by spaces —
 * same length, newlines kept. Tag lookups run on this, so `<CodeGroup>` /
 * `<CodeBlock>` / `<LangBlock>` markup inside an example fence or a comment
 * is never a live component; the fences inside a `<CodeGroup>` body are
 * blanked too, which only keeps a `</CodeGroup>` in a tab's code from
 * closing the group.
 */
function blankNonMarkup(source) {
    const { fences, comments } = codeAndCommentSpans(source);
    const spans = [...fences, ...comments].sort((a, b) => a[0] - b[0]);
    if (spans.length === 0)
        return source;
    let out = "";
    let last = 0;
    for (const [start, end] of spans) {
        if (start < last)
            continue;
        out +=
            source.slice(last, start) +
                source.slice(start, end).replace(/[^\n]/g, " ");
        last = end;
    }
    return out + source.slice(last);
}
/**
 * Split MDX source into markdown chunks and code-card blocks. `<CodeRail>`
 * wrappers are passthroughs (their content flows inline, matching the SSR
 * component map); `<CodeBlock>` becomes an interactive code card right where
 * the author placed it; `<CodeGroup>` becomes a multi-tab code card built from
 * native fenced block children; `<LangBlock lang=…>` becomes a `langBlock`
 * segment whose inner content is parsed recursively (passthrough-with-recursion,
 * like `<CodeRail>`) so the renderer can show/skip it per the active language.
 * Unterminated tags degrade to plain markdown text.
 *
 * Linear time: each structural tag's next occurrence is cached and searched
 * again only once the cursor has moved past it (a cached index `>= cursor`
 * is still the first match from the cursor — nothing between the older search
 * start and it matched), so every tag's search position only moves forward.
 * Re-searching all four tags from the cursor on every iteration was
 * quadratic (many tags of one kind with another kind far away or absent).
 * A `<CodeRail>` / `<LangBlock>` body cannot contain its own closer, so the
 * recursion below is at most three levels deep over disjoint text. Pinned
 * against the original implementation by an equivalence fuzz test
 * (test/product-docs-mdx-segments-linear.test.ts).
 */
export function extractMdxSegments(source, options = {}) {
    // CRLF reads as LF (a fence line ending in \r is still a fence), and a
    // leading BOM is not content.
    return segmentMdx(stripBom(source).replace(/\r\n/g, "\n"), options);
}
function segmentMdx(source, options) {
    const segments = [];
    // Tags and closing tags are looked for in `live`: the source with fenced
    // code and MDX comments blanked, so a component shown inside an example
    // fence (or commented out) stays text.
    const live = blankNonMarkup(source);
    let cursor = 0;
    const isTagBoundary = (index, tag) => {
        const after = source[index + tag.length];
        return after === undefined || /[\s/>]/.test(after);
    };
    // Each tag's next position, re-searched only once the cursor passes it
    // (or never again once a tag is absent), so a page with many segments
    // stays linear.
    const nextPosition = new Map();
    const nextTag = (tag, boundary) => {
        const known = nextPosition.get(tag);
        if (known !== undefined && (known === -1 || known >= cursor))
            return known;
        let at = live.indexOf(tag, cursor);
        while (boundary && at !== -1 && !isTagBoundary(at, tag)) {
            at = live.indexOf(tag, at + 1);
        }
        nextPosition.set(tag, at);
        return at;
    };
    while (cursor < source.length) {
        const railIdx = nextTag("<CodeRail>", false);
        const langIdx = nextTag("<LangBlock", false);
        const blockIdx = nextTag("<CodeBlock", true);
        const groupIdx = nextTag("<CodeGroup", true);
        // Earliest of the four structural tags wins (-1 = absent).
        const next = [railIdx, langIdx, blockIdx, groupIdx].reduce((min, idx) => (idx === -1 ? min : min === -1 ? idx : Math.min(min, idx)), -1);
        if (next === -1) {
            pushMarkdown(segments, source.slice(cursor));
            break;
        }
        pushMarkdown(segments, source.slice(cursor, next));
        if (next === railIdx) {
            const close = live.indexOf("</CodeRail>", next);
            if (close === -1) {
                // Unterminated rail — keep the rest as markdown (graceful degrade).
                pushMarkdown(segments, source.slice(next));
                break;
            }
            const inner = source.slice(next + "<CodeRail>".length, close);
            if (options.keepRails) {
                segments.push({
                    kind: "rail",
                    segments: segmentMdx(inner, options),
                });
            }
            else {
                appendAll(segments, segmentMdx(inner, options));
            }
            cursor = close + "</CodeRail>".length;
            continue;
        }
        if (next === langIdx) {
            const scanned = scanTagEnd(source, next + "<LangBlock".length);
            if (!scanned) {
                pushMarkdown(segments, source.slice(next));
                break;
            }
            const lang = extractAttr(scanned.attrText, "lang") ?? "";
            // A self-closing `<LangBlock lang=… />` has no body — nothing to show.
            if (scanned.selfClosing) {
                cursor = scanned.end;
                continue;
            }
            const close = live.indexOf("</LangBlock>", scanned.end);
            if (close === -1) {
                // Unterminated block — keep the rest as markdown (graceful degrade).
                pushMarkdown(segments, source.slice(next));
                break;
            }
            const inner = source.slice(scanned.end, close);
            // Drop a `lang`-less block (malformed) by flowing its content inline,
            // matching the no-op-on-≤1-language invariant.
            if (lang) {
                segments.push({
                    kind: "langBlock",
                    lang,
                    segments: segmentMdx(inner, options),
                });
            }
            else {
                appendAll(segments, segmentMdx(inner, options));
            }
            cursor = close + "</LangBlock>".length;
            continue;
        }
        if (next === groupIdx) {
            const scanned = scanTagEnd(source, next + "<CodeGroup".length);
            if (!scanned) {
                pushMarkdown(segments, source.slice(next));
                break;
            }
            // A self-closing <CodeGroup /> has no fenced children — skip silently.
            if (scanned.selfClosing) {
                cursor = scanned.end;
                continue;
            }
            const close = live.indexOf("</CodeGroup>", scanned.end);
            if (close === -1) {
                // Unterminated — keep the rest as markdown (graceful degrade).
                pushMarkdown(segments, source.slice(next));
                break;
            }
            const body = source.slice(scanned.end, close);
            cursor = close + "</CodeGroup>".length;
            const block = buildCodeGroup(scanned.attrText, body);
            if (block)
                segments.push({ kind: "code", block });
            continue;
        }
        const scanned = scanTagEnd(source, next + "<CodeBlock".length);
        if (!scanned) {
            pushMarkdown(segments, source.slice(next));
            break;
        }
        let childrenSource = null;
        cursor = scanned.end;
        if (!scanned.selfClosing) {
            const close = live.indexOf("</CodeBlock>", scanned.end);
            childrenSource =
                close === -1
                    ? source.slice(scanned.end)
                    : source.slice(scanned.end, close);
            cursor = close === -1 ? source.length : close + "</CodeBlock>".length;
        }
        const block = buildCodeBlock(scanned.attrText, childrenSource);
        if (block)
            segments.push({ kind: "code", block });
    }
    return segments;
}
/**
 * Every code card's tabs in a page source, `<LangBlock>` regions included
 * (whatever the active language) — the page's code groups as
 * `<DocsLanguageCoverage groups>` wants them.
 */
export function extractCodeGroupTabs(source) {
    const groups = [];
    const visit = (segments) => {
        for (const segment of segments) {
            if (segment.kind === "code")
                groups.push(segment.block.tabs);
            else if (segment.kind === "langBlock" || segment.kind === "rail")
                visit(segment.segments);
        }
    };
    visit(extractMdxSegments(source));
    return groups;
}
/**
 * Split a `layout: codeRail` page into sections. A section is a run of prose
 * plus the code that follows it, up to the next prose: code cards and
 * `<CodeRail>` regions go in the section's rail, so each section's code sits
 * beside the prose it belongs to, and reading the sections top to bottom
 * (prose, then its rail) is document order. `<LangBlock>` regions the active
 * language hides are dropped; visible ones flow inline, like the prose
 * renderer.
 */
export function codeRailSections(segments, isVisible) {
    const sections = [];
    let current = { prose: [], rail: [] };
    const toRail = (list) => {
        for (const segment of list) {
            if (segment.kind === "langBlock") {
                if (isVisible(segment.lang))
                    toRail(segment.segments);
            }
            else if (segment.kind === "rail") {
                toRail(segment.segments);
            }
            else {
                current.rail.push(segment);
            }
        }
    };
    const walk = (list) => {
        for (const segment of list) {
            if (segment.kind === "markdown") {
                if (current.rail.length > 0) {
                    sections.push(current);
                    current = { prose: [], rail: [] };
                }
                current.prose.push(segment);
            }
            else if (segment.kind === "langBlock") {
                if (isVisible(segment.lang))
                    walk(segment.segments);
            }
            else {
                toRail([segment]);
            }
        }
    };
    walk(segments);
    if (current.prose.length > 0 || current.rail.length > 0) {
        sections.push(current);
    }
    return sections;
}
