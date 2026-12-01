"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// C1 — composability + customization surface for <BusinessDocs/>.
//
// Everything here is ADDITIVE: the zero-prop `<BusinessDocs slugPath=… />`
// never touches any of it. A builder who outgrows the one-tag default reaches
// for exactly one of two escape hatches, both defined here:
//
//   1. `BusinessDocsSlots`  — host ReactNodes injected at named seams of the
//      shell (headerBefore / sidebarFooter / asideRail) without forking it.
//   2. `<BusinessDocsPageBody>` — the page body (markdown + code cards) ONLY,
//      no shell, for embedding a single docs page in a fully custom layout;
//      pairs with the single-page mode of `useBusinessDocsPage`.
//
// Styling — sidebar width, accent, spacing, everything — is CSS: retune the
// `--fs-docs-*` custom properties in the builder's own stylesheet. The SDK
// manages no styling whatsoever.
//
// `mdxComponents` (the markdown override map) lives with the renderer in
// markdown.tsx (DocsMdxComponents) and is threaded through from <BusinessDocs/>.
import { useMemo } from "react";
import { DocsLanguageCoverage } from "../docs-chrome/index.js";
import { SafeDocsMarkdown } from "./markdown.js";
import { extractCodeGroupTabs } from "./product-docs-mdx.js";
import { BusinessDocsPageActions } from "./product-docs-shell.js";
import { BusinessDocsEndpoint, BusinessDocsReferenceOverview, } from "./reference-pages.js";
/**
 * Renders one docs page's content, with its title, description, markdown, and
 * code cards, but no sidebar, top bar, or pager. Use it to place a single docs
 * page inside a layout of your own.
 *
 * The root carries `.fs-docs-page-body` and the markdown sits inside
 * `.fs-docs-prose`, so your docs stylesheet still applies. Everything around it
 * is yours.
 *
 * @param props The page body props.
 * @example
 * ```tsx
 * import { BusinessDocsPageBody } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsPage } from "@farthershore/farthershore-js/components";
 *
 * declare const page: BusinessDocsPage;
 *
 * export function ChangelogPanel() {
 *   return (
 *     <aside className="changelog">
 *       <BusinessDocsPageBody page={page} showPageActions={false} />
 *     </aside>
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsPageBody({ page, mdxComponents, showHero = true, showPageActions = true, className, renderCodeRailSection, }) {
    const coverageGroups = useMemo(() => extractCodeGroupTabs(page.mdxSource), [page.mdxSource]);
    const rootClass = className
        ? `fs-docs-page-body ${className}`
        : "fs-docs-page-body";
    // A generated API reference page: its own content, no markdown. An
    // endpoint draws its own header.
    if (page.endpoint) {
        return (_jsx("div", { className: rootClass, "data-page": "endpoint", children: _jsx(BusinessDocsEndpoint, { endpoint: page.endpoint }) }));
    }
    if (page.referenceOverview) {
        return (_jsxs("div", { className: rootClass, "data-page": "reference-overview", children: [showHero ? (_jsx("header", { className: "fs-docs-hero", children: _jsx("h1", { children: page.title }) })) : null, _jsx(BusinessDocsReferenceOverview, { overview: page.referenceOverview })] }));
    }
    return (_jsxs("div", { className: className ? `fs-docs-page-body ${className}` : "fs-docs-page-body", children: [showHero ? (_jsxs("header", { className: "fs-docs-hero", children: [_jsx("h1", { children: page.title }), page.description ? _jsx("p", { children: page.description }) : null, showPageActions ? (_jsx(BusinessDocsPageActions, { markdown: page.mdxSource })) : null] })) : null, _jsx("div", { className: "fs-docs-prose", children: _jsx(DocsLanguageCoverage, { className: "fs-docs-language-coverage", groups: coverageGroups, children: _jsx(SafeDocsMarkdown, { source: page.mdxSource, ...(mdxComponents ? { components: mdxComponents } : {}), ...(page.layout ? { layout: page.layout } : {}), ...(renderCodeRailSection ? { renderCodeRailSection } : {}) }) }, page.slug) })] }));
}
