// Minimal block-style YAML parser for the docs `_index.yaml` contract.
//
// The SDK deliberately ships no `yaml` dependency (the kit's dependency
// surface stays lean), so this parses the SUBSET the docs pipeline
// actually produces and validates server-side (apps/core doc-generator.ts +
// doc-validation.ts): nested block maps, block sequences (`- ` items,
// including `- key: value` inline-map starts), single/double-quoted and
// plain scalars, `true`/`false`/`null`/numbers, and `#` comments. No flow
// collections beyond empty `[]`/`{}`, no anchors, no multi-line scalars —
// `_index.yaml` never uses them, and core's publish-time validation runs the
// real `yaml` package before anything lands in R2.
import { isJsWhitespace, isLineTerminator } from "./text-scan.js";
function toLines(source) {
    const lines = [];
    for (const raw of source.split(/\r?\n/)) {
        const text = raw.trim();
        if (!text || text.startsWith("#"))
            continue;
        // YAML forbids tabs in indentation; treat each as a single space so a
        // stray tab degrades instead of corrupting the whole document.
        const head = raw.slice(0, raw.length - raw.trimStart().length);
        lines.push({ indent: head.replace(/\t/g, " ").length, text });
    }
    return lines;
}
function parseScalar(input) {
    const text = input.trim();
    if (text.startsWith('"')) {
        let out = "";
        for (let i = 1; i < text.length; i++) {
            const ch = text[i];
            if (ch === "\\" && i + 1 < text.length) {
                const next = text[i + 1];
                out += next === "n" ? "\n" : next === "t" ? "\t" : next;
                i++;
                continue;
            }
            if (ch === '"')
                break;
            out += ch;
        }
        return out;
    }
    if (text.startsWith("'")) {
        let out = "";
        for (let i = 1; i < text.length; i++) {
            if (text[i] === "'" && text[i + 1] === "'") {
                out += "'";
                i++;
                continue;
            }
            if (text[i] === "'")
                break;
            out += text[i];
        }
        return out;
    }
    // Plain scalar — strip a trailing comment (whitespace + `#`).
    const hash = text.search(/\s#/);
    const plain = (hash >= 0 ? text.slice(0, hash) : text).trim();
    if (plain === "" || plain === "null" || plain === "~")
        return null;
    if (plain === "true")
        return true;
    if (plain === "false")
        return false;
    if (/^-?\d+(\.\d+)?$/.test(plain))
        return Number(plain);
    if (plain === "[]")
        return [];
    if (plain === "{}")
        return {};
    return plain;
}
/**
 * The captures of
 * `/^(?:"([^"]*)"|'([^']*)'|([^\s:#-][^:]*?))\s*:(?:[ \t]+(.*)|)$/` — the key
 * (quoted or plain) and the value after `: ` — in linear time. (The regex
 * backtracked quadratically: its lazy plain key and `\s*` both match blanks,
 * and so do `[ \t]+` and `.*`.) Pinned against the regex by an equivalence
 * fuzz test (test/product-docs-linear-scan.test.ts).
 */
export function matchYamlKeyLine(text) {
    // `\s*:` then `[ \t]+(.*)$` or `$`, from `from`.
    const tail = (from) => {
        let colon = from;
        while (colon < text.length && isJsWhitespace(text[colon]))
            colon++;
        if (text[colon] !== ":")
            return null;
        const after = colon + 1;
        if (after === text.length)
            return { value: undefined };
        if (text[after] !== " " && text[after] !== "\t")
            return null;
        let valueStart = after;
        while (valueStart < text.length &&
            (text[valueStart] === " " || text[valueStart] === "\t")) {
            valueStart++;
        }
        for (let i = after; i < text.length; i++) {
            if (isLineTerminator(text[i]))
                return null;
        }
        return { value: text.slice(valueStart) };
    };
    for (const quote of ['"', "'"]) {
        if (text[0] !== quote)
            continue;
        const close = text.indexOf(quote, 1);
        if (close === -1)
            break;
        const matched = tail(close + 1);
        if (matched)
            return { key: text.slice(1, close), ...matched };
        break;
    }
    // Plain key: `[^\s:#-][^:]*?` — up to the first colon, minus the blanks
    // before it (but at least its first character).
    const first = text[0];
    if (first === undefined ||
        first === ":" ||
        first === "#" ||
        first === "-" ||
        isJsWhitespace(first)) {
        return null;
    }
    const colon = text.indexOf(":");
    if (colon === -1)
        return null;
    let keyEnd = colon;
    while (keyEnd > 1 && isJsWhitespace(text[keyEnd - 1]))
        keyEnd--;
    const matched = tail(keyEnd);
    return matched ? { key: text.slice(0, keyEnd), ...matched } : null;
}
/** `key: rest` | `key:` — key may be quoted; the value may contain colons. */
function matchKey(text) {
    const match = matchYamlKeyLine(text);
    if (!match)
        return null;
    const key = match.key.trim();
    if (!key)
        return null;
    const rest = match.value?.trim();
    // `key: # comment` — the comment is NOT the value; the child block (if any)
    // is. Treating it as a scalar made the parser skip the block entirely and
    // read an empty container (matches the full YAML parser's null-value read).
    return { key, rest: rest && !rest.startsWith("#") ? rest : null };
}
function isDashItem(text) {
    return text === "-" || text.startsWith("- ");
}
function parseBlock(lines, pos) {
    const first = lines[pos.i];
    if (!first)
        return null;
    if (isDashItem(first.text))
        return parseSequence(lines, pos, first.indent);
    return parseMap(lines, pos, first.indent);
}
function parseSequence(lines, pos, indent) {
    const items = [];
    while (pos.i < lines.length) {
        const line = lines[pos.i];
        if (!line || line.indent !== indent || !isDashItem(line.text))
            break;
        const rest = line.text === "-" ? "" : line.text.replace(/^-\s+/, "");
        if (!rest) {
            pos.i++;
            const next = lines[pos.i];
            items.push(next && next.indent > indent ? parseBlock(lines, pos) : null);
            continue;
        }
        const kv = matchKey(rest);
        if (kv) {
            // `- key: value` opens a map whose remaining keys align with the first
            // key's column (the dash prefix length is the extra indent).
            const virtualIndent = indent + (line.text.length - rest.length);
            lines[pos.i] = { indent: virtualIndent, text: rest };
            items.push(parseMap(lines, pos, virtualIndent));
        }
        else {
            items.push(parseScalar(rest));
            pos.i++;
        }
    }
    return items;
}
function parseMap(lines, pos, indent) {
    const out = {};
    while (pos.i < lines.length) {
        const line = lines[pos.i];
        if (!line || line.indent !== indent)
            break;
        const kv = matchKey(line.text);
        if (!kv) {
            pos.i++; // unrecognized line at this level — skip, keep progressing
            continue;
        }
        pos.i++;
        if (kv.rest !== null) {
            out[kv.key] = parseScalar(kv.rest);
            continue;
        }
        const next = lines[pos.i];
        if (next && next.indent > indent) {
            out[kv.key] = parseBlock(lines, pos);
        }
        else if (next && next.indent === indent && isDashItem(next.text)) {
            // YAML allows sequence items at the SAME indent as their parent key.
            out[kv.key] = parseSequence(lines, pos, next.indent);
        }
        else {
            out[kv.key] = null;
        }
    }
    return out;
}
/** Parse a block-style YAML document. Returns null for an empty document. */
export function parseYamlLite(source) {
    const lines = toLines(source);
    if (lines.length === 0)
        return null;
    return parseBlock(lines, { i: 0 });
}
