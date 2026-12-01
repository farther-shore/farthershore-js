"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// Legal.* — the always-present legal surfaces of a site as named parts.
//
//   <Legal.Root>
//     <Legal.Footer>                    // or arrange its pieces yourself:
//       <Legal.SellerDetails />
//       <Legal.Routes>
//         <Legal.DocumentLinks />        // one link per published document
//         <Legal.CookieNoticeLink />
//         <Legal.AccessibilityLink />
//       </Legal.Routes>
//     </Legal.Footer>
//     <Legal.Document kind="terms" />   // a `/legal/<kind>` page
//     <Legal.Index />                   // the `/legal` page
//   </Legal.Root>
//
// The seller details, the document links, the cookie notice link and the
// accessibility link are REQUIRED surfaces: each tells the provider it is on
// the page, and in development the SDK reports any that a page leaves out (or
// that you marked as shown elsewhere with `<RequiredSurfaceOptOut>`). Nothing
// is ever blocked. `<FsFooter>`, `<LegalDocument>`, `<LegalIndex>` and
// `<DocsLegal>` are arrangements of these parts. HEADLESS: stable `.fs-*`
// classes, `data-slot` and `data-*` state, no CSS.
import { Fragment } from "react";
import { legalDocHref } from "../legal-route.js";
import { ACCESSIBILITY_HREF, COOKIE_NOTICE_HREF, legalParts, siteReportUrl, } from "../../flows/legal-site.js";
import { toPublicMessage } from "../../errors/index.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { LegalMarkdown, MarkdownErrorBoundary, usePreloadMarkdown, } from "../product-docs/markdown.js";
import { SellerDetailsBody } from "../seller-details.js";
import { useLegalDocument } from "../use-legal-document.js";
import { useLegalSite, useLegalSiteFrom, } from "../use-legal-site.js";
import { createPartFamily } from "./part.js";
/** A document's effective date as readers write it ("July 1, 2026"). A
 *  calendar date has no time zone, so it is read and printed in UTC; text
 *  that is not a date is shown as written. */
function legalDate(value) {
    const time = Date.parse(value);
    if (Number.isNaN(time))
        return value;
    return new Intl.DateTimeFormat("en-US", {
        dateStyle: "long",
        timeZone: "UTC",
    }).format(time);
}
const family = createPartFamily({
    displayName: "Legal",
    definition: legalParts,
});
const { part } = family;
function FromBoot({ boot, children, ...options }) {
    const site = useLegalSiteFrom(boot, options);
    return _jsx(family.Provider, { value: site, children: children });
}
function FromRead({ children, ...options }) {
    const site = useLegalSite(options);
    return _jsx(family.Provider, { value: site, children: children });
}
/**
 * Provides the business's legal details to every `Legal.*` part below. It
 * renders no element of its own, so one Root can serve a footer and a page
 * body at once. Pass `boot` when you already hold the resolved business.
 */
function Root({ boot, ...rest }) {
    return boot ? _jsx(FromBoot, { boot: boot, ...rest }) : _jsx(FromRead, { ...rest });
}
Root.displayName = "Legal.Root";
/* ── Footer ────────────────────────────────────────────────────── */
const Footer = part("footer", {
    tag: "footer",
    displayName: "Footer",
    className: "fs-footer",
    // Nothing until the business has loaded.
    use: (site, props) => site.business && {
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(SellerDetails, {}), _jsxs("div", { className: "fs-footer__inner", children: [_jsx(Copyright, {}), _jsx(Routes, {})] })] })),
    },
});
const Copyright = part("copyright", {
    tag: "span",
    displayName: "Copyright",
    use: (site, props) => ({
        children: props.children ?? site.copy.copyright(site.displayName ?? ""),
    }),
});
/** Who sells the product: legal name, postal address and support contact.
 *  Renders nothing while the business has none on record. Required. */
const SellerDetails = part("seller-details", {
    tag: "address",
    displayName: "SellerDetails",
    className: "fs-seller-details",
    own: ["seller"],
    use: (site, props) => {
        useRequiredSurface("seller-details");
        const seller = props.seller !== undefined
            ? props.seller
            : site.business?.sellerIdentity;
        if (!seller)
            return null;
        return {
            children: props.children ?? (_jsx(SellerDetailsBody, { seller: seller, copy: site.copy })),
        };
    },
});
/** The footer's links: documentation, every legal document, the cookie
 *  notice, the accessibility statement and the report link. */
const Routes = part("routes", {
    tag: "nav",
    displayName: "Routes",
    className: "fs-footer__nav",
    use: (site, props) => ({
        props: { "aria-label": site.copy.footerNavigation },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(DocsLink, {}), _jsx(DocumentLinks, {}), _jsx(CookieNoticeLink, {}), _jsx(AccessibilityLink, {}), _jsx(ReportLink, {}), _jsx(PoweredBy, {})] })),
    }),
});
/** A link to the published documentation, when there is any. */
const DocsLink = part("docs-link", {
    tag: "a",
    displayName: "DocsLink",
    own: ["path", "named"],
    use: (site, props) => site.docsBaseUrl
        ? {
            props: { href: `${site.docsBaseUrl}${props.path ?? ""}` },
            children: props.children ??
                (props.named
                    ? site.copy.docsNamed(site.displayName ?? "Business")
                    : site.copy.docs),
        }
        : null,
});
/** Says the documentation is not published yet; renders only then. */
const DocsUnavailable = part("docs-unavailable", {
    tag: "p",
    displayName: "DocsUnavailable",
    use: (site, props) => site.docsBaseUrl
        ? null
        : { children: props.children ?? site.copy.docsUnavailable },
});
/**
 * One link per published legal document, in the platform's order. Renders no
 * element of its own (put it inside your list or nav). Required: it tells the
 * development report the document links are on the page.
 */
function DocumentLinks({ children }) {
    const site = family.useFamily("DocumentLinks");
    useRequiredSurface("legal-links");
    return (_jsx(_Fragment, { children: site.documents.map((document, index) => (_jsx(Fragment, { children: children ? (children(document, index)) : (_jsx(DocumentLink, { kind: document.kind })) }, document.kind))) }));
}
DocumentLinks.displayName = "Legal.DocumentLinks";
/** A link to one published document's `/legal/<kind>` page, titled from the
 *  document. Renders nothing for a kind that is not published. */
const DocumentLink = part("document-link", {
    tag: "a",
    displayName: "DocumentLink",
    own: ["kind"],
    use: (site, props) => {
        const document = site.documents.find((doc) => doc.kind === props.kind);
        if (!document)
            return null;
        return {
            state: { kind: document.kind },
            props: { href: legalDocHref(document.kind) },
            children: props.children ?? document.title,
        };
    },
});
/** A link to the cookie notice page. Required. */
const CookieNoticeLink = part("cookie-notice-link", {
    tag: "a",
    displayName: "CookieNoticeLink",
    use: (site, props) => {
        useRequiredSurface("cookie-notice-link");
        return {
            props: { href: COOKIE_NOTICE_HREF },
            children: props.children ?? site.copy.cookieNotice,
        };
    },
});
/** A link to the accessibility statement. Required. */
const AccessibilityLink = part("accessibility-link", {
    tag: "a",
    displayName: "AccessibilityLink",
    use: (site, props) => {
        useRequiredSurface("accessibility-link");
        return {
            props: { href: ACCESSIBILITY_HREF },
            children: props.children ?? site.copy.accessibility,
        };
    },
});
/** "Report this site", opening the report form in a new tab. */
const ReportLink = part("report-link", {
    tag: "a",
    displayName: "ReportLink",
    use: (site, props) => ({
        props: {
            href: siteReportUrl(typeof window === "undefined" ? "" : window.location.hostname),
            target: "_blank",
            rel: "noopener noreferrer",
        },
        children: props.children ?? (_jsxs(_Fragment, { children: [site.copy.report, _jsx("span", { className: "fs-sr-only", children: site.copy.reportNewTab })] })),
    }),
});
const PoweredBy = part("powered-by", {
    tag: "span",
    displayName: "PoweredBy",
    use: (site, props) => ({ children: props.children ?? site.copy.poweredBy }),
});
/* ── A document page ───────────────────────────────────────────── */
/** Humanize a kind for a document that is requested but not published — a
 *  published document's declared `title` is the source of truth. */
function defaultLegalTitle(kind) {
    return kind
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((piece) => piece.charAt(0).toUpperCase() + piece.slice(1))
        .join(" ");
}
/** One published legal document: its title, effective date and formatted
 *  body. A kind that is not published says so, rather than pointing at other
 *  terms. */
const Document = part("document", {
    tag: "section",
    displayName: "Document",
    className: "fs-legal-document",
    own: ["kind"],
    use: (site, props) => {
        const legal = useLegalDocument(props.kind);
        // The renderer loads while the document is fetched, not after it.
        usePreloadMarkdown();
        const reference = site.business?.legal?.documents[props.kind] ?? null;
        const title = reference?.title ?? defaultLegalTitle(props.kind);
        const { copy } = site;
        return {
            state: {
                kind: props.kind,
                status: legal.loading
                    ? "loading"
                    : legal.mdxSource
                        ? "published"
                        : "unpublished",
            },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("header", { className: "fs-legal-document__header", children: [_jsx("h2", { className: "fs-legal-document__title", children: title }), legal.effectiveDate ? (_jsx("p", { className: "fs-legal-document__effective-date", children: copy.effective(legalDate(legal.effectiveDate)) })) : null] }), legal.loading ? (_jsx("div", { className: "fs-legal-document__loading", "aria-hidden": true })) : legal.mdxSource ? (_jsx(MarkdownErrorBoundary, { renderError: (error) => (_jsx("div", { className: "fs-legal-document__error", children: toPublicMessage(error, copy.documentUnavailable) })), children: _jsx(LegalMarkdown, { source: legal.mdxSource }) })) : (_jsx("div", { className: "fs-legal-document__unpublished", children: _jsx("p", { children: copy.documentUnpublished }) }))] })),
        };
    },
});
/* ── The index page ────────────────────────────────────────────── */
/** Every published document, each linking to its page with its effective
 *  date. Renders nothing while none is published. Required (as the
 *  document links). */
const Index = part("index", {
    tag: "ul",
    displayName: "Index",
    className: "fs-legal-index",
    use: (site, props) => {
        useRequiredSurface("legal-links");
        if (site.documents.length === 0)
            return null;
        return {
            children: props.children ??
                site.documents.map((document) => (_jsx(IndexItem, { kind: document.kind }, document.kind))),
        };
    },
});
const IndexItem = part("index-item", {
    tag: "li",
    displayName: "IndexItem",
    className: "fs-legal-index__item",
    own: ["kind"],
    use: (site, props) => {
        const document = site.documents.find((doc) => doc.kind === props.kind);
        if (!document)
            return null;
        return {
            state: { kind: document.kind },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("a", { href: legalDocHref(document.kind), children: document.title }), document.effectiveDate && (_jsx("span", { className: "fs-legal-index__date", children: site.copy.effective(legalDate(document.effectiveDate)) }))] })),
        };
    },
});
/** Shown only while no legal document is published. */
const IndexEmpty = part("index-empty", {
    tag: "p",
    displayName: "IndexEmpty",
    use: (site, props) => site.documents.length > 0
        ? null
        : { children: props.children ?? site.copy.indexEmpty },
});
/**
 * The legal surfaces of a site as parts you arrange yourself, under
 * `Legal.Root`. Every part takes `className`, DOM props, a ref and `render`
 * (an element, or `(props, state) => node`) — `render={<RouterLink />}` keeps
 * client-side navigation — and always carries `data-slot="legal-<part>"`.
 *
 * Leaving out a required part (the seller details, the document links, the
 * cookie notice or accessibility link) never breaks the page; in development
 * the SDK logs which ones a page is missing.
 *
 * @category Docs
 * @example A custom footer that keeps every required link
 * ```tsx
 * import { Legal } from "@farthershore/farthershore-js/components";
 *
 * export function SiteFooter() {
 *   return (
 *     <Legal.Root>
 *       <footer className="site-footer">
 *         <Legal.SellerDetails />
 *         <nav aria-label="Legal">
 *           <Legal.DocumentLinks />
 *           <Legal.CookieNoticeLink />
 *           <Legal.AccessibilityLink />
 *         </nav>
 *       </footer>
 *     </Legal.Root>
 *   );
 * }
 * ```
 */
export const Legal = {
    Root,
    Footer,
    Copyright,
    SellerDetails,
    Routes,
    DocsLink,
    DocsUnavailable,
    DocumentLinks,
    DocumentLink,
    CookieNoticeLink,
    AccessibilityLink,
    ReportLink,
    PoweredBy,
    Document,
    Index,
    IndexItem,
    IndexEmpty,
};
