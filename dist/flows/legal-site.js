// The legal site kit: the always-present legal surfaces of a site (seller
// details, a link to every published legal document, the cookie notice and
// accessibility statement links, a document page and the document index) as
// data, with no markup. They read only what the business publishes, so there
// is nothing to act on: the action list is empty.
//
// Every business that has had a release publishes the four standard kinds
// (terms, privacy, refund, acceptable-use), and a builder's own `legal/` kinds
// replace or add to them. Before the first release the list is empty, and
// every list surface renders nothing rather than inventing a link.
import { legalDocHref } from "../components/legal-route.js";
import { defineActions, defineParts } from "./kit/index.js";
/** The legal surfaces change nothing: no actions. */
export const legalActions = defineActions({});
/** Every `Legal.*` part and the state attributes it emits. */
export const legalParts = defineParts("legal", {
    footer: [],
    copyright: [],
    "seller-details": [],
    routes: [],
    "docs-link": [],
    "docs-unavailable": [],
    "document-link": ["kind"],
    "cookie-notice-link": [],
    "accessibility-link": [],
    "report-link": [],
    "powered-by": [],
    document: ["kind", "status"],
    index: [],
    "index-item": ["kind"],
    "index-empty": [],
});
/** The page that lists the site's cookies and browser storage. */
export const COOKIE_NOTICE_HREF = "/cookie-notice";
/** The page with the site's accessibility statement. */
export const ACCESSIBILITY_HREF = "/accessibility";
export const legalCopy = Object.freeze({
    footerNavigation: "Footer navigation",
    docs: "Docs",
    docsNamed: (name) => `${name} documentation`,
    docsUnavailable: "Documentation is not yet published for this product.",
    cookieNotice: "Cookie notice",
    accessibility: "Accessibility",
    report: "Report this site",
    reportNewTab: " (opens in a new tab)",
    poweredBy: "Powered by Farther Shore",
    copyright: (name) => `© ${name}`,
    soldBy: (name) => `Sold by ${name}`,
    support: "Support",
    effective: (date) => `Effective ${date}`,
    documentUnpublished: "This document has not been published.",
    documentUnavailable: "This document couldn't be displayed. Please try again later.",
    indexEmpty: "This product has not published any legal documents.",
});
/** Merge copy overrides onto the defaults. */
export function resolveLegalCopy(overrides) {
    return overrides ? { ...legalCopy, ...overrides } : legalCopy;
}
/** The published documents, in the order the platform lists them. */
export function legalSiteDocuments(business) {
    return Object.entries(business?.legal?.documents ?? {}).map(([kind, reference]) => ({ kind, ...reference }));
}
/**
 * Every legal page a site links to: one per published document, then the
 * cookie notice and the accessibility statement. For a custom footer that
 * renders the links itself.
 */
export function legalSiteRoutes(documents, copy = legalCopy) {
    return [
        ...documents.map((document) => ({
            kind: "document",
            href: legalDocHref(document.kind),
            documentKind: document.kind,
            label: document.title,
        })),
        {
            kind: "cookie-notice",
            href: COOKIE_NOTICE_HREF,
            label: copy.cookieNotice,
        },
        {
            kind: "accessibility",
            href: ACCESSIBILITY_HREF,
            label: copy.accessibility,
        },
    ];
}
/** The seller's support page, only when it is a plain `https:` URL. */
export function safeSupportUrl(value) {
    try {
        const parsed = new URL(value ?? "");
        if (parsed.protocol === "https:" && !parsed.username && !parsed.password)
            return parsed.href;
    }
    catch {
        /* Optional URL absent or invalid. */
    }
    return null;
}
/** Where a visitor reports a site, for the site at `hostname`. */
export function siteReportUrl(hostname) {
    const isStage = hostname.includes("farthershore-stage") ||
        hostname.endsWith(".localhost.test") ||
        hostname === "localhost" ||
        hostname === "127.0.0.1";
    const root = isStage ? "farthershore-stage.com" : "farthershore.com";
    return `https://${root}/report?site=${encodeURIComponent(hostname)}`;
}
