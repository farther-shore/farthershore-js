import { type LegalCopy, type LegalSiteDocument, type LegalSiteRoute } from "../flows/legal-site.js";
import type { Bootstrap, Business } from "../types.js";
export interface UseLegalSiteOptions {
    /** Replace any of the default strings. */
    copy?: Partial<LegalCopy>;
    /** Override the documentation URL; `null` means "not published". */
    docsBaseUrl?: string | null;
    /** Override the business name the surfaces show. */
    displayName?: string;
}
/** What the legal surfaces read: everything the business publishes about
 *  itself, plus the strings. */
export interface LegalSiteState {
    /** `null` until the business has loaded. */
    business: Business | null;
    /** The business's public name, once known. */
    displayName: string | null;
    docsBaseUrl: string | null;
    /** Every published legal document. Empty before the first release. */
    documents: LegalSiteDocument[];
    /** Every legal page to link to: the documents, the cookie notice and the
     *  accessibility statement. */
    routes: LegalSiteRoute[];
    copy: LegalCopy;
}
/** The legal surfaces' state from an already-resolved business. */
export declare function useLegalSiteFrom(boot: {
    business?: Business | null;
    branding?: Bootstrap["branding"];
} | null, options?: UseLegalSiteOptions): LegalSiteState;
/**
 * The legal surfaces' state for the current business, with no markup: who
 * sells the product, every published legal document and every legal page a
 * site links to. Empty until the business has loaded.
 *
 * @param options - String overrides and value overrides.
 * @category Docs
 * @example Custom legal links
 * ```tsx
 * import { useLegalSite } from "@farthershore/farthershore-js/components";
 *
 * export function LegalLinks() {
 *   const legal = useLegalSite();
 *   return (
 *     <ul>
 *       {legal.routes.map((route) => (
 *         <li key={route.href}>
 *           <a href={route.href}>{route.label}</a>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useLegalSite(options?: UseLegalSiteOptions): LegalSiteState;
