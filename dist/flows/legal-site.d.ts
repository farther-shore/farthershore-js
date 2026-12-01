import type { Business, LegalDocumentReference } from "../types.js";
/** The legal surfaces change nothing: no actions. */
export declare const legalActions: Readonly<{}>;
/** Every `Legal.*` part and the state attributes it emits. */
export declare const legalParts: import("./index.js").PartsDefinition<{
    readonly footer: readonly [];
    readonly copyright: readonly [];
    readonly "seller-details": readonly [];
    readonly routes: readonly [];
    readonly "docs-link": readonly [];
    readonly "docs-unavailable": readonly [];
    readonly "document-link": readonly ["kind"];
    readonly "cookie-notice-link": readonly [];
    readonly "accessibility-link": readonly [];
    readonly "report-link": readonly [];
    readonly "powered-by": readonly [];
    readonly document: readonly ["kind", "status"];
    readonly index: readonly [];
    readonly "index-item": readonly ["kind"];
    readonly "index-empty": readonly [];
}>;
/** The page that lists the site's cookies and browser storage. */
export declare const COOKIE_NOTICE_HREF = "/cookie-notice";
/** The page with the site's accessibility statement. */
export declare const ACCESSIBILITY_HREF = "/accessibility";
/** Every string the legal surfaces show. */
export interface LegalCopy {
    /** The accessible name of the footer's link list. */
    footerNavigation: string;
    /** The footer's documentation link. */
    docs: string;
    /** A documentation link that names the business. */
    docsNamed: (name: string) => string;
    docsUnavailable: string;
    cookieNotice: string;
    accessibility: string;
    report: string;
    /** Read after the report link's text by assistive technology. */
    reportNewTab: string;
    poweredBy: string;
    copyright: (name: string) => string;
    soldBy: (name: string) => string;
    support: string;
    effective: (date: string) => string;
    documentUnpublished: string;
    documentUnavailable: string;
    indexEmpty: string;
}
export declare const legalCopy: LegalCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveLegalCopy(overrides?: Partial<LegalCopy>): LegalCopy;
/** One published legal document. */
export interface LegalSiteDocument extends LegalDocumentReference {
    kind: string;
}
/** One page every site links to. */
export interface LegalSiteRoute {
    /** `document`, `cookie-notice` or `accessibility`. */
    kind: "document" | "cookie-notice" | "accessibility";
    href: string;
    /** The document kind, for a `document` route. */
    documentKind?: string;
    label: string;
}
/** The published documents, in the order the platform lists them. */
export declare function legalSiteDocuments(business: Pick<Business, "legal"> | null | undefined): LegalSiteDocument[];
/**
 * Every legal page a site links to: one per published document, then the
 * cookie notice and the accessibility statement. For a custom footer that
 * renders the links itself.
 */
export declare function legalSiteRoutes(documents: readonly LegalSiteDocument[], copy?: LegalCopy): LegalSiteRoute[];
/** The seller's support page, only when it is a plain `https:` URL. */
export declare function safeSupportUrl(value: string | null | undefined): string | null;
/** Where a visitor reports a site, for the site at `hostname`. */
export declare function siteReportUrl(hostname: string): string;
