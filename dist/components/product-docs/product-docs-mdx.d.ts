export type BusinessDocsFrontmatter = {
    /** Page title. Overrides the title in the docs index. */
    title?: string;
    /** Page summary. Overrides the description in the docs index. */
    description?: string;
    /** Page layout: `"prose"` or `"codeRail"`. */
    layout?: "prose" | "codeRail";
    /** The `previous` value from the page's frontmatter, as written. */
    previous?: string;
    /** The `next` value from the page's frontmatter, as written. */
    next?: string;
};
export type BusinessDocsHeading = {
    /** The heading's anchor id. */
    id: string;
    /** The heading text. */
    text: string;
    /** Heading level: 2 or 3. */
    depth: 2 | 3;
};
/** One tab inside a code card. `label` is the tab's name: a fence's
 *  `title="…"` when it has one, else its language (or a `<CodeTab>`'s
 *  `label`). `lang` is the canonical language id (via
 *  {@link classifyTabLanguage}) for language-variant tabs, or `null` for
 *  non-language tabs (terminal, HTTP, curl, response…), which the active
 *  language never selects. Every tab is always shown. */
export type BusinessDocsCodeTab = {
    /** The tab label. */
    label: string;
    /** The code shown, and copied, for this tab. */
    code: string;
    /** The tab's language id, or `null` for a tab that is not a language variant. Derived from the label when absent. */
    lang?: string | null;
    /** The language written on a titled code block; alone decides the tab's
     *  language (see `codeBlockTab`). */
    rawLang?: string;
};
export type BusinessDocsCodeBlock = {
    /** The card title. */
    title: string;
    /** The card's tabs, in order. */
    tabs: BusinessDocsCodeTab[];
    /** HTTP method shown in the response strip, with `endpoint`. */
    method?: string;
    /** Endpoint path shown in the response strip, with `method`. */
    endpoint?: string;
    /** Response status shown in the response strip, such as "201 Created". */
    status?: string;
    /** Latency shown next to the status, such as "120ms". */
    latency?: string;
    /** Token count shown in the response strip. */
    tokens?: string;
    /** Cost shown in the response strip. */
    cost?: string;
};
/** `line.match(/^\s*(\w+)\s*:\s*"?([^"\n]+)"?\s*$/)` as `[key, value]`. */
export declare function matchFrontmatterLine(line: string): [string, string] | null;
/** `line.match(/^(#{2,3})\s+(.+)$/)` as `{ depth, text }`. */
export declare function matchHeadingLine(line: string): {
    depth: 2 | 3;
    text: string;
} | null;
export declare function stripFrontmatter(source: string): string;
export declare function parsePageFrontmatter(source: string): BusinessDocsFrontmatter;
export declare function slugifyHeading(text: string): string;
/**
 * Strip MDX JSX comments (`{&#47;* … *&#47;}`). Legal scaffolds carry them and
 * the legal renderers are plain markdown (not MDX), where they would leak as
 * literal text.
 */
export declare function stripMdxJsxComments(source: string): string;
export declare function extractHeadings(source: string): BusinessDocsHeading[];
export declare function stripBusinessDocsCodeRail(source: string): string;
/** `name={\`…\`}`, else `name="…"` — the captures of
 *  `/name=\{\`([\s\S]*?)\`\}/` and `/name="([^"]*)"/`, in linear time. */
export declare function extractAttr(attrs: string, name: string): string | null;
export type MdxSegment = {
    kind: "markdown";
    content: string;
} | {
    kind: "code";
    block: BusinessDocsCodeBlock;
}
/** A `<LangBlock lang="go,node">…</LangBlock>` region: its inner segments are
 *  parsed recursively (so nested code cards / markdown still resolve) and the
 *  renderer shows or skips the whole region per the active language. */
 | {
    kind: "langBlock";
    lang: string;
    segments: MdxSegment[];
}
/** A `<CodeRail>…</CodeRail>` region on a `layout: codeRail` page: its
 *  inner segments go in the code rail. Only produced when
 *  {@link extractMdxSegments} is asked to keep rails; otherwise the region
 *  is a passthrough and its content flows inline. */
 | {
    kind: "rail";
    segments: MdxSegment[];
};
export type ExtractMdxSegmentsOptions = {
    /** Keep `<CodeRail>` regions as `rail` segments instead of flowing their
     *  content inline. Set for `layout: codeRail` pages. */
    keepRails?: boolean;
};
/**
 * Remove MDX comments (`{/* … *\/}`, single- or multi-line) from a markdown
 * segment — MDX renders them as nothing, so a subscriber must never see
 * them. Fenced and inline code are left alone (a comment shown in an example
 * is code), and so is an unterminated `{/*`, which never swallows what
 * follows. A line that held only a comment is dropped. Applied per markdown
 * segment AFTER segmentation, so `<CodeTab>` code and `code={…}` attributes
 * are never touched.
 */
export declare function stripMdxComments(source: string): string;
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
export declare function extractMdxSegments(source: string, options?: ExtractMdxSegmentsOptions): MdxSegment[];
/**
 * Every code card's tabs in a page source, `<LangBlock>` regions included
 * (whatever the active language) — the page's code groups as
 * `<DocsLanguageCoverage groups>` wants them.
 */
export declare function extractCodeGroupTabs(source: string): BusinessDocsCodeTab[][];
/** One row of a `layout: codeRail` page: prose for the main column and the
 *  code that follows it for the rail beside it. */
export type CodeRailSection = {
    /** Markdown segments, in document order. */
    prose: Array<Extract<MdxSegment, {
        kind: "markdown";
    }>>;
    /** Code cards, and the markdown of explicit `<CodeRail>` regions, in
     *  document order. */
    rail: Array<Extract<MdxSegment, {
        kind: "markdown" | "code";
    }>>;
};
/**
 * Split a `layout: codeRail` page into sections. A section is a run of prose
 * plus the code that follows it, up to the next prose: code cards and
 * `<CodeRail>` regions go in the section's rail, so each section's code sits
 * beside the prose it belongs to, and reading the sections top to bottom
 * (prose, then its rail) is document order. `<LangBlock>` regions the active
 * language hides are dropped; visible ones flow inline, like the prose
 * renderer.
 */
export declare function codeRailSections(segments: ReadonlyArray<MdxSegment>, isVisible: (lang: string) => boolean): CodeRailSection[];
