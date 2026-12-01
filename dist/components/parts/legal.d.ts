import { type ReactNode } from "react";
import { type LegalCopy, type LegalSiteDocument } from "../../flows/legal-site.js";
import type { Bootstrap, Business } from "../../types.js";
import { type UseLegalSiteOptions } from "../use-legal-site.js";
export interface LegalRootProps extends UseLegalSiteOptions {
    /** Use this resolved business instead of reading it. */
    boot?: Pick<Bootstrap, "business"> & {
        branding?: Bootstrap["branding"];
    };
    children?: ReactNode;
}
/**
 * Provides the business's legal details to every `Legal.*` part below. It
 * renders no element of its own, so one Root can serve a footer and a page
 * body at once. Pass `boot` when you already hold the resolved business.
 */
declare function Root({ boot, ...rest }: LegalRootProps): import("react").JSX.Element;
declare namespace Root {
    var displayName: string;
}
type SellerOwn = {
    /** Show this seller instead of the business's. */
    seller?: Business["sellerIdentity"];
};
type DocsLinkOwn = {
    /** Appended to the documentation URL, e.g. `/index.mdx`. */
    path?: string;
    /** Name the business in the link text. */
    named?: boolean;
};
export interface LegalDocumentLinksProps {
    /** Render one document yourself. Defaults to `<Legal.DocumentLink>`. */
    children?: (document: LegalSiteDocument, index: number) => ReactNode;
}
/**
 * One link per published legal document, in the platform's order. Renders no
 * element of its own (put it inside your list or nav). Required: it tells the
 * development report the document links are on the page.
 */
declare function DocumentLinks({ children }: LegalDocumentLinksProps): import("react").JSX.Element;
declare namespace DocumentLinks {
    var displayName: string;
}
type KindOwn = {
    /** The document kind, such as `terms`. */
    kind: string;
};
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
export declare const Legal: {
    Root: typeof Root;
    Footer: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Copyright: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SellerDetails: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children" | "seller"> & SellerOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Routes: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DocsLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children" | keyof DocsLinkOwn> & DocsLinkOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DocsUnavailable: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DocumentLinks: typeof DocumentLinks;
    DocumentLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "kind" | "children"> & KindOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            kind: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    CookieNoticeLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    AccessibilityLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ReportLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    PoweredBy: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Document: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "kind" | "children"> & KindOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
            kind: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Index: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLUListElement>, HTMLUListElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    IndexItem: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LiHTMLAttributes<HTMLLIElement>, HTMLLIElement>, "ref">, "kind" | "children"> & KindOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            kind: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    IndexEmpty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export type { LegalCopy };
