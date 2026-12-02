"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// The docs shell composition, ported from apps/dev-portal/src/components/
// product-docs/product-docs-view.tsx. Resolves DocsMode once from raw inputs
// (signedIn + standalonePreview) and renders topbar / sidebar / main.
//
// Chrome is gated on the mode exactly like the SSR original:
//   - standalone → the brand topbar (mode.showStandaloneHeader); the shell
//     owns the whole viewport.
//   - embedded → no topbar (the host's portal chrome surrounds the shell);
//     the mobile "Browse docs" control renders inside <main> instead
//     (mode.showMobileNav).
import { useEffect, useMemo, useRef } from "react";
import { cx } from "../_internal.js";
import { flattenBusinessDocsPages, } from "./product-docs-index.js";
import { resolveDocsMode } from "./docs-mode.js";
import { DocsCollectionSelector, DocsLanguageCoverage, } from "../docs-chrome/index.js";
import { BusinessDocsMobileNav, BusinessDocsPageActions, BusinessDocsPager, BusinessDocsSidebar, BusinessDocsTopBar, } from "./product-docs-shell.js";
import { SafeDocsMarkdown, } from "./markdown.js";
import { extractCodeGroupTabs } from "./product-docs-mdx.js";
import { BusinessDocsEndpoint, BusinessDocsReferenceOverview, } from "./reference-pages.js";
/**
 * The full docs layout for one loaded page: collection switcher, top bar
 * (public layout only), sidebar, page header, content, pager, and your slots.
 * `BusinessDocs` renders it once docs load; use it directly when you load the
 * docs yourself.
 *
 * @param props The view props.
 * @example
 * ```tsx
 * import { BusinessDocsView } from "@farthershore/farthershore-js/components";
 * import type {
 *   BusinessDocsData,
 *   BusinessDocsPage,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const docs: BusinessDocsData;
 * declare const page: BusinessDocsPage;
 *
 * export function DocsLayout({ signedIn }: { signedIn: boolean }) {
 *   const defaultSlug = docs.index.defaultPage ?? page.slug;
 *   return (
 *     <BusinessDocsView
 *       signedIn={signedIn}
 *       standalonePreview={false}
 *       productName="Acme API"
 *       docs={docs}
 *       currentSlug={page.slug}
 *       defaultSlug={defaultSlug}
 *       iconUrl={null}
 *       logoUrl="/logo.svg"
 *       pageTitle={page.title}
 *       pageDescription={page.description}
 *       mdxSource={page.mdxSource}
 *       headings={page.headings}
 *       standaloneHref={`/docs/${page.slug}?view=standalone`}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsView({ signedIn, standalonePreview, productName, docs, currentSlug, defaultSlug, iconUrl, logoUrl, pageTitle, pageDescription, mdxSource, headings, standaloneHref, className, mdxComponents, slots, activeCollection, layout, renderCodeRailSection, pageLoading = false, endpoint, referenceOverview, renderEndpointPage, renderReferenceOverview, }) {
    const codeRail = layout === "codeRail";
    // A client-side page change neither reloads nor announces anything, so
    // focus moves to the new page's h1 (WCAG 2.4.3 / 4.1.3). The first render
    // is a real page load and keeps the browser's own focus.
    const articleRef = useRef(null);
    const shownSlug = useRef(currentSlug);
    useEffect(() => {
        if (shownSlug.current === currentSlug)
            return;
        shownSlug.current = currentSlug;
        const h1 = articleRef.current?.querySelector("h1");
        if (!h1)
            return;
        if (!h1.hasAttribute("tabindex"))
            h1.setAttribute("tabindex", "-1");
        h1.focus({ preventScroll: true });
    }, [currentSlug]);
    // What the article holds: an endpoint page, a generated reference's
    // overview, or a written page (`data-page` lets the host's CSS tell them
    // apart, e.g. to give an endpoint page the full width).
    // Written pages carry no attribute, so they render exactly as before.
    const pageKind = endpoint
        ? "endpoint"
        : referenceOverview
            ? "reference-overview"
            : undefined;
    const pageKindAttr = pageKind ? { "data-page": pageKind } : {};
    const mode = resolveDocsMode({ signedIn, standalonePreview });
    // The page's code groups (LangBlocks included) for the coverage line, so it
    // is right on the first render.
    const coverageGroups = useMemo(() => extractCodeGroupTabs(mdxSource), [mdxSource]);
    // In collection mode, scope the shell (sidebar / topbar / mobile nav / pager)
    // to the active collection's bundle — its own navigation + pages — so it
    // renders exactly like a single bundle. The tab bar is the only
    // cross-collection chrome. Single bundle → navIndex === docs.index (no-op).
    //
    // When the OPTIONAL `activeCollection` prop is omitted (a consumer rendering
    // this primitive directly), derive it — currentSlug's collection prefix, then
    // the index default, then the first collection — because collection-mode
    // top-level navigation is deliberately empty and an unscoped shell would
    // silently render an empty sidebar/pager. An explicit prop (string or null)
    // is always respected.
    const collections = docs.index.collections;
    const effectiveCollection = activeCollection !== undefined
        ? activeCollection
        : (collections?.find((c) => currentSlug.startsWith(`${c.id}/`))?.id ??
            docs.index.defaultCollection ??
            collections?.[0]?.id ??
            null);
    const activeCol = effectiveCollection != null
        ? collections?.find((c) => c.id === effectiveCollection)
        : undefined;
    const navIndex = activeCol
        ? {
            ...docs.index,
            collections: undefined,
            defaultCollection: undefined,
            navigation: activeCol.navigation,
            pages: activeCol.pages,
            // Keep the GLOBAL default page here (not the active collection's): the
            // shell uses index.defaultPage to decide which slug collapses to the
            // bare `/docs`, and only the global default resolves there. Using the
            // collection's default would point a non-default collection's landing
            // page at `/docs`, bouncing the reader into the default collection.
            defaultPage: docs.index.defaultPage,
        }
        : docs.index;
    const allPages = flattenBusinessDocsPages(navIndex);
    return (_jsxs("div", { className: cx(mode.rootClassName, className), children: [slots?.headerBefore ? (_jsx("div", { className: "fs-docs-slot-header-before", children: slots.headerBefore })) : null, _jsx(DocsCollectionSelector, { className: "fs-docs-collections" }), mode.showStandaloneHeader ? (_jsx(BusinessDocsTopBar, { productName: productName, index: navIndex, currentSlug: currentSlug, iconUrl: iconUrl, logoUrl: logoUrl, view: mode.hrefView, signedIn: signedIn })) : null, _jsx(BusinessDocsSidebar, { title: docs.index.title ?? "Documentation", description: docs.index.description, index: navIndex, currentSlug: currentSlug, ...mode.sidebar, view: mode.hrefView, headings: headings, ...(slots?.sidebarFooter !== undefined
                    ? { extraFooter: slots.sidebarFooter }
                    : {}) }), _jsxs("main", { className: "fs-docs-main", children: [mode.showMobileNav ? (_jsx(BusinessDocsMobileNav, { index: navIndex, currentSlug: currentSlug, view: mode.hrefView })) : null, _jsxs("div", { className: "fs-docs-content", ...pageKindAttr, children: [_jsxs("article", { className: "fs-docs-article", ref: articleRef, ...pageKindAttr, ...(codeRail ? { "data-layout": "codeRail" } : {}), ...(pageLoading ? { "aria-busy": true } : {}), children: [_jsxs("nav", { className: "fs-docs-breadcrumb", "aria-label": "Breadcrumb", children: ["Docs / ", _jsx("span", { "aria-current": "page", children: pageTitle })] }), pageKind && docs.reference?.fromLatestRelease ? (_jsx("p", { className: "fs-docs-reference-source", role: "note", children: docs.reference.liveUrls
                                            ? "This API reference is from the latest release; its URLs point at the live API."
                                            : "This API reference is from the latest release." })) : null, endpoint ? (
                                    // The endpoint page carries its own header (group, title,
                                    // description).
                                    (renderEndpointPage ?? defaultEndpointPage)(endpoint)) : (_jsxs(_Fragment, { children: [_jsxs("header", { className: "fs-docs-hero", children: [_jsx("h1", { children: pageTitle }), pageDescription ? _jsx("p", { children: pageDescription }) : null, pageLoading || referenceOverview ? null : (_jsx(BusinessDocsPageActions, { markdown: mdxSource, standaloneHref: signedIn ? standaloneHref : null }))] }), _jsx("hr", { className: "fs-docs-rule" }), referenceOverview ? (renderReferenceOverview ? (renderReferenceOverview(referenceOverview)) : (_jsx(BusinessDocsReferenceOverview, { overview: referenceOverview, view: mode.hrefView }))) : pageLoading ? (_jsx("div", { className: "fs-docs-loading", "aria-hidden": true })) : (_jsx("div", { className: "fs-docs-prose", children: _jsx(DocsLanguageCoverage, { className: "fs-docs-language-coverage", groups: coverageGroups, children: _jsx(SafeDocsMarkdown, { source: mdxSource, ...(mdxComponents
                                                            ? { components: mdxComponents }
                                                            : {}), ...(codeRail ? { layout } : {}), ...(codeRail && renderCodeRailSection
                                                            ? { renderCodeRailSection }
                                                            : {}) }) }, currentSlug) }))] })), _jsx(BusinessDocsPager, { pages: allPages, current: currentSlug, defaultSlug: defaultSlug, view: mode.hrefView })] }, currentSlug), slots?.asideRail ? (_jsx("aside", { className: "fs-docs-aside-rail", children: slots.asideRail })) : null] })] })] }));
}
const defaultEndpointPage = (endpoint) => (_jsx(BusinessDocsEndpoint, { endpoint: endpoint }));
/**
 * An empty docs layout wrapper with the right class names for the visitor's
 * layout, for loading and empty states. `BusinessDocsLoading` and
 * `BusinessDocsEmptyState` render inside it.
 *
 * @param props The wrapper props.
 * @example
 * ```tsx
 * import { BusinessDocsEmptyShell } from "@farthershore/farthershore-js/components";
 *
 * export function DocsMaintenance({ signedIn }: { signedIn: boolean }) {
 *   return (
 *     <BusinessDocsEmptyShell signedIn={signedIn} standalonePreview={false}>
 *       <p>Docs are being updated. Check back in a few minutes.</p>
 *     </BusinessDocsEmptyShell>
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsEmptyShell({ signedIn, standalonePreview, className, children, }) {
    const mode = resolveDocsMode({ signedIn, standalonePreview });
    return (_jsx("div", { className: cx(mode.emptyShellClassName, className), children: children }));
}
