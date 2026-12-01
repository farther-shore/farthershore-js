export type YamlLiteValue = string | number | boolean | null | YamlLiteValue[] | {
    [key: string]: YamlLiteValue;
};
/**
 * The captures of
 * `/^(?:"([^"]*)"|'([^']*)'|([^\s:#-][^:]*?))\s*:(?:[ \t]+(.*)|)$/` — the key
 * (quoted or plain) and the value after `: ` — in linear time. (The regex
 * backtracked quadratically: its lazy plain key and `\s*` both match blanks,
 * and so do `[ \t]+` and `.*`.) Pinned against the regex by an equivalence
 * fuzz test (test/product-docs-linear-scan.test.ts).
 */
export declare function matchYamlKeyLine(text: string): {
    key: string;
    value: string | undefined;
} | null;
/** Parse a block-style YAML document. Returns null for an empty document. */
export declare function parseYamlLite(source: string): YamlLiteValue;
