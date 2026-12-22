"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// Markdown/MDX rendering for the SDK's managed docs experience + host legal
// pages.
//
// The SSR portal compiled MDX server-side (next-mdx-remote + remark-gfm +
// rehype-slug + rehype-highlight) with a SafeMDX wrapper that turned compile
// throws into an inline error card. The kit renders with react-markdown
// (remark-gfm), which cannot execute JSX components, so:
//   - `<CodeBlock>`/`<CodeRail>`/`<CodeTab>` are parsed OUT of the source
//     first (product-docs-mdx extractMdxSegments) and rendered as
//     interactive code cards inline, right where the author placed them;
//   - heading ids come from `slugifyHeading` (the same function the sidebar
//     subtree uses, so anchors line up exactly — rehype-slug equivalent);
//   - fenced ``` code renders as a monospace block with a copy button,
//     highlighted for its info string's language (DocsHighlightedCode:
//     plain text first, `fs-docs-code-token-*` token classes once loaded);
//   - any other raw HTML/JSX in the source is dropped by react-markdown's
//     safe default (graceful degrade), and a render throw is caught by
//     MarkdownErrorBoundary which shows the SSR error-card copy.
//
// Links render through the host-router seam (useDocsNav): plain anchors by
// default, the host SPA's Link when one was passed to <BusinessDocs/>.
//
// react-markdown + remark-gfm are SDK runtime dependencies, loaded lazily —
// see loadMarkdownModule below. The managed legal and docs surfaces start the
// load as they mount (usePreloadMarkdown), in parallel with their content
// fetch. While it is still loading, a renderer shows an empty
// <div className="fs-docs-md-loading">, never the raw source: unformatted
// markdown flashing before the formatted page is what readers saw. Only when
// the dependencies cannot load at all (a corrupted installation) does it
// degrade to the raw source in a <pre className="fs-docs-md-fallback">.
import { isValidElement, lazy, Suspense, useEffect, useMemo, useState, } from "react";
import { FsSkeletonGroup } from "../skeleton.js";
import { parseDocsVisual } from "../docs-visuals/model.js";
import { FsErrorBoundary } from "../error-boundary.js";
import { toPublicMessage } from "../../errors/index.js";
import { useDocsNav } from "./navigation.js";
import { codeRailSections, extractMdxSegments, slugifyHeading, stripMdxJsxComments, } from "./product-docs-mdx.js";
import { BusinessDocsCodeCard, COPY_FAILED_LABEL, CopyFeedbackIcon, CopyStatus, useCopyFeedback, } from "./product-docs-shell.js";
import { isLangBlockVisible, useDocsLanguage } from "../docs-chrome/index.js";
import { DocsHighlightedCode } from "../docs-chrome/highlighted-code.js";
import { fenceLanguageWord } from "../docs-chrome/code-language.js";
// react-markdown + remark-gfm are SDK dependencies, so every installed managed
// legal/docs surface can resolve them without app-specific package repair. They
// remain lazy so builders who never render markdown do not load that code.
let markdownModulePromise = null;
function loadMarkdownModule() {
    markdownModulePromise ??= Promise.all([
        import("react-markdown"),
        import("remark-gfm"),
    ]).then(([md, gfm]) => ({ Markdown: md.default, remarkGfm: gfm.default }), (err) => {
        console.warn("[farthershore] managed markdown dependencies failed to load — docs render as plain text. Reinstall @farthershore/farthershore-js:", err);
        return null;
    });
    return markdownModulePromise;
}
// Once settled, later mounts pick the outcome up synchronously (no loading
// frame on every navigation). `undefined` = not settled yet; `null` = the
// dependencies could not load.
let settledMarkdownModule;
function currentMarkdownState() {
    if (settledMarkdownModule === undefined)
        return { status: "loading" };
    return settledMarkdownModule
        ? { status: "ready", mod: settledMarkdownModule }
        : { status: "unavailable" };
}
function useMarkdownModule() {
    const [state, setState] = useState(currentMarkdownState);
    useEffect(() => {
        if (state.status !== "loading")
            return;
        let alive = true;
        void loadMarkdownModule().then((loaded) => {
            settledMarkdownModule = loaded;
            if (alive)
                setState(currentMarkdownState());
        });
        return () => {
            alive = false;
        };
    }, [state.status]);
    return state;
}
/**
 * Starts loading the markdown renderer when a surface that will render
 * markdown mounts, so it arrives alongside the content rather than after it.
 * @internal Used by the managed legal and docs surfaces.
 */
export function usePreloadMarkdown() {
    useEffect(() => {
        if (settledMarkdownModule !== undefined)
            return;
        void loadMarkdownModule().then((loaded) => {
            settledMarkdownModule = loaded;
        });
    }, []);
}
/** Every exported renderer routes through this: rich markdown once the
 *  dependencies resolve, an empty placeholder while they load, and the raw
 *  source in a <pre> only when they cannot load. */
function LazyMarkdown({ source, components, }) {
    const state = useMarkdownModule();
    if (state.status === "loading") {
        return _jsx("div", { className: "fs-docs-md-loading", "aria-hidden": "true" });
    }
    if (state.status === "unavailable") {
        return _jsx("pre", { className: "fs-docs-md-fallback", children: source });
    }
    const { Markdown, remarkGfm } = state.mod;
    return (_jsx(Markdown, { remarkPlugins: [remarkGfm], components: components, children: source }));
}
/** Anchor bound to the host-router seam — react-markdown's component map is
 *  module-level, so the context read lives in this component. */
function NavAnchor({ href, children, ...rest }) {
    const { Link } = useDocsNav();
    return (_jsx(Link, { href: href, ...rest, children: children }));
}
export function reactNodeToText(node) {
    if (node === null || node === undefined || typeof node === "boolean") {
        return "";
    }
    if (typeof node === "string" || typeof node === "number") {
        return String(node);
    }
    if (Array.isArray(node)) {
        return node.map(reactNodeToText).join("");
    }
    if (isValidElement(node)) {
        return reactNodeToText(node.props.children);
    }
    return "";
}
function headingId(children) {
    return slugifyHeading(reactNodeToText(children)
        .replace(/[#*_`]/g, "")
        .trim());
}
/** The `<code>` react-markdown rendered inside a fenced block, when it is
 *  the plain element (a builder's own `code` override is left alone). */
function plainFenceCode(children) {
    return isValidElement(children) && children.type === "code"
        ? children
        : null;
}
const LazyVisual = lazy(async () => ({
    default: (await import("../docs-visuals/visual.js")).DocsVisualView,
}));
/** Fenced ``` code block — monospace card with a copy affordance, its code
 *  highlighted for the language its info string names. */
function FencedCodeBlock({ children }) {
    const { state, attempt, copy } = useCopyFeedback();
    const code = reactNodeToText(children).replace(/\n$/, "");
    const fenceCode = plainFenceCode(children);
    const language = fenceLanguageWord(fenceCode?.props.className);
    const visual = language ? parseDocsVisual(language, code) : null;
    const source = (_jsxs("div", { className: "fs-docs-fence", children: [_jsx("button", { type: "button", className: "fs-docs-fence-copy", "data-copied": state === "copied" || undefined, "data-copy-failed": state === "failed" || undefined, "aria-label": state === "failed" ? COPY_FAILED_LABEL : "Copy code", title: state === "failed" ? COPY_FAILED_LABEL : undefined, onClick: () => void copy(code), children: _jsx(CopyFeedbackIcon, { state: state }) }), _jsx(CopyStatus, { state: state, attempt: attempt, copied: "Code copied" }), _jsx("pre", { children: fenceCode ? (_jsx(DocsHighlightedCode, { code: reactNodeToText(fenceCode.props.children), language: language, ...(fenceCode.props.className
                        ? { className: fenceCode.props.className }
                        : {}) })) : (children) })] }));
    if (!visual)
        return source;
    return (_jsx(FsErrorBoundary, { renderError: () => source, children: _jsx(Suspense, { fallback: _jsx(FsSkeletonGroup, { label: "Loading visual", lines: 4 }), children: _jsx(LazyVisual, { visual: visual }) }) }, code));
}
/** react-markdown hands every component its AST `node`; strip it so the
 *  rest-props spread stays valid DOM attributes. */
function domProps(props) {
    const { node, ...rest } = props;
    void node;
    return rest;
}
/**
 * Groups fenced code blocks in a docs page into one tabbed code card, one tab
 * per block, labeled by each block's language. Write `<CodeGroup>` in your
 * page source; the docs renderer turns it into a code card.
 *
 * Rendered directly from React, the component itself renders nothing. It is
 * exported so you can reference it in a custom `mdxComponents` map.
 *
 * @param props The code group props.
 * @returns Always `null`; the docs renderer builds the code card from the page source.
 * @example
 * ```tsx
 * import { SafeDocsMarkdown } from "@farthershore/farthershore-js/components";
 *
 * const ticks = "`".repeat(3);
 * const source = [
 *   '<CodeGroup title="Install the SDK">',
 *   `${ticks}node`,
 *   "npm install @acme/sdk",
 *   ticks,
 *   `${ticks}python`,
 *   "pip install acme-sdk",
 *   ticks,
 *   "</CodeGroup>",
 * ].join("\n");
 *
 * export function InstallPage() {
 *   return <SafeDocsMarkdown source={source} />;
 * }
 * ```
 * @category Docs
 */
export function CodeGroup(props) {
    // pre-processed at parse time — stub body never runs; props are typed for the
    // component-map registration requirement only.
    void props;
    return null;
}
/** Shared component map: heading anchors + client-side internal links. */
const baseComponents = {
    h1: ({ children, ...props }) => (_jsx("h1", { id: headingId(children), ...domProps(props), children: children })),
    h2: ({ children, ...props }) => (_jsx("h2", { id: headingId(children), ...domProps(props), children: children })),
    h3: ({ children, ...props }) => (_jsx("h3", { id: headingId(children), ...domProps(props), children: children })),
    h4: ({ children, ...props }) => (_jsx("h4", { id: headingId(children), ...domProps(props), children: children })),
    // The seam's Link client-side navigates same-origin paths when the host
    // passed its router; the default plain anchor handles every other case
    // (external URLs, #anchors, router-less hosts).
    a: ({ href, children, ...props }) => (_jsx(NavAnchor, { href: href ?? "", ...domProps(props), children: children })),
};
const docsComponents = {
    ...baseComponents,
    pre: ({ children }) => _jsx(FencedCodeBlock, { children: children }),
};
/**
 * Catches an error thrown while rendering markdown and shows your fallback
 * instead of crashing the page. Wrap a `LegalMarkdown` or custom markdown
 * renderer in it.
 *
 * @param props The boundary props.
 * @example
 * ```tsx
 * import {
 *   LegalMarkdown,
 *   MarkdownErrorBoundary,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function TermsPage({ source }: { source: string }) {
 *   return (
 *     <MarkdownErrorBoundary
 *       renderError={() => <p>These terms could not be displayed. Please try again later.</p>}
 *       onError={(error) => console.error(error)}
 *     >
 *       <LegalMarkdown source={source} />
 *     </MarkdownErrorBoundary>
 *   );
 * }
 * ```
 * @category Docs
 */
export function MarkdownErrorBoundary({ renderError, onError, children, }) {
    return (_jsx(FsErrorBoundary, { renderError: (error) => renderError(error), ...(onError ? { onError } : {}), children: children }));
}
/** Render a parsed segment list, skipping `langBlock` regions that the active
 *  language hides. Recursive so nested code cards / markdown inside a visible
 *  `<LangBlock>` still resolve. */
function renderSegments(segments, components, activeLanguage, keyPrefix = "") {
    const nodes = [];
    segments.forEach((segment, index) => {
        const key = `${keyPrefix}${index}`;
        if (segment.kind === "code") {
            nodes.push(_jsx(BusinessDocsCodeCard, { block: segment.block }, key));
        }
        else if (segment.kind === "rail") {
            nodes.push(...renderSegments(segment.segments, components, activeLanguage, `${key}.`));
        }
        else if (segment.kind === "langBlock") {
            if (isLangBlockVisible(segment.lang, activeLanguage)) {
                nodes.push(...renderSegments(segment.segments, components, activeLanguage, `${key}.`));
            }
        }
        else {
            nodes.push(_jsx(LazyMarkdown, { source: segment.content, components: components }, key));
        }
    });
    return nodes;
}
/**
 * A `layout: codeRail` page as sections: each `.fs-docs-code-rail-section`
 * holds its prose and the code that follows it (`data-rail` says whether it
 * has any). How a section is arranged is the host's: `renderSection` places
 * the two parts, and without it they follow each other in document order.
 * Prose after the page's last code is a section of its own with no rail.
 */
function CodeRailSections({ segments, components, activeLanguage, renderSection, }) {
    const sections = codeRailSections(segments, (lang) => isLangBlockVisible(lang, activeLanguage));
    return (_jsx("div", { className: "fs-docs-code-rail-layout", children: sections.map((section, index) => {
            const prose = (_jsx("div", { className: "fs-docs-code-rail-prose", children: renderSegments(section.prose, components, activeLanguage, `${index}.p`) }));
            const rail = section.rail.length > 0 ? (_jsx("div", { className: "fs-docs-code-rail", children: renderSegments(section.rail, components, activeLanguage, `${index}.r`) })) : null;
            return (_jsx("div", { className: "fs-docs-code-rail-section", "data-rail": rail ? "true" : "false", children: renderSection ? (renderSection({ index, prose, rail })) : (_jsxs(_Fragment, { children: [prose, rail] })) }, index));
        }) }));
}
function DocsMarkdownInner({ source, components, layout, renderCodeRailSection, }) {
    const codeRail = layout === "codeRail";
    // The active language threads into the segment memo dep + the render so
    // switching languages re-filters `<LangBlock>` regions (M6) — the same rule
    // as the `<LangBlock>` component. When the docs declare no languages
    // activeLanguage is null and every region renders.
    const { activeLanguage } = useDocsLanguage();
    const segments = useMemo(() => codeRail
        ? extractMdxSegments(source, { keepRails: true })
        : extractMdxSegments(source), [source, codeRail]);
    // Merge AFTER the managed map so a builder's `h2`/`a`/`code`/etc. win, while
    // un-overridden tags keep their anchor/link/copy behavior.
    const merged = useMemo(() => (components ? { ...docsComponents, ...components } : docsComponents), [components]);
    if (codeRail) {
        return (_jsx(CodeRailSections, { segments: segments, components: merged, activeLanguage: activeLanguage, ...(renderCodeRailSection
                ? { renderSection: renderCodeRailSection }
                : {}) }));
    }
    return _jsx(_Fragment, { children: renderSegments(segments, merged, activeLanguage) });
}
/**
 * Renders one docs page's markdown source, including code cards, language
 * blocks, heading anchors, and copyable code blocks. If rendering fails it
 * shows a "This page couldn't be displayed" message instead of crashing the
 * page.
 *
 * Give it a `key` of the page slug so the error state resets when the reader
 * moves to another page. Tables and other GitHub-flavored markdown are
 * supported; raw HTML is never rendered as HTML.
 *
 * @param props The markdown props.
 * @example
 * ```tsx
 * import { SafeDocsMarkdown } from "@farthershore/farthershore-js/components";
 *
 * export function DocsArticle({ slug, source }: { slug: string; source: string }) {
 *   return (
 *     <SafeDocsMarkdown
 *       key={slug}
 *       source={source}
 *       components={{
 *         table: ({ children }) => (
 *           <div className="table-scroll">
 *             <table>{children}</table>
 *           </div>
 *         ),
 *       }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function SafeDocsMarkdown({ source, components, layout, renderCodeRailSection, }) {
    return (_jsx(MarkdownErrorBoundary, { renderError: (error) => (_jsxs("div", { className: "fs-docs-render-error", children: [_jsx("h3", { children: "This page couldn't be displayed" }), _jsx("p", { children: toPublicMessage(error, "Please try again later.") })] })), children: _jsx(DocsMarkdownInner, { source: source, ...(components ? { components } : {}), ...(layout ? { layout } : {}), ...(renderCodeRailSection ? { renderCodeRailSection } : {}) }) }));
}
/**
 * Renders a legal document's markdown, such as your terms or privacy policy,
 * with heading anchors and GitHub-flavored markdown (tables, lists, links). It
 * has no code cards and no element overrides.
 *
 * JSX-style comments in the source are removed before rendering.
 *
 * @param props The markdown props.
 * @example
 * ```tsx
 * import { LegalMarkdown } from "@farthershore/farthershore-js/components";
 *
 * export function PrivacyPolicy({ source }: { source: string }) {
 *   return (
 *     <article className="legal">
 *       <LegalMarkdown source={source} />
 *     </article>
 *   );
 * }
 * ```
 * @category Docs
 */
export function LegalMarkdown({ source, }) {
    // Legal MDX scaffolds carry JSX comments ({/* ... */}); this renderer is
    // plain markdown (not MDX), where they'd leak as literal text. Strip them
    // before rendering — same intent as extractMdxSegments in the docs flow.
    const cleaned = useMemo(() => stripMdxJsxComments(source), [source]);
    return _jsx(LazyMarkdown, { source: cleaned, components: baseComponents });
}
