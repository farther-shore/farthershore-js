"use client";
import { useMemo } from "react";
import { legalSiteDocuments, legalSiteRoutes, resolveLegalCopy, } from "../flows/legal-site.js";
import { useBootstrap } from "../react/index.js";
/** The legal surfaces' state from an already-resolved business. */
export function useLegalSiteFrom(boot, options = {}) {
    const business = boot?.business ?? null;
    const branding = boot?.branding;
    const { copy: overrides, docsBaseUrl, displayName } = options;
    return useMemo(() => {
        const copy = resolveLegalCopy(overrides);
        const documents = legalSiteDocuments(business);
        return {
            business,
            displayName: displayName ??
                branding?.displayName ??
                business?.branding?.displayName ??
                business?.name ??
                null,
            docsBaseUrl: docsBaseUrl !== undefined
                ? docsBaseUrl
                : (business?.docsBaseUrl ?? null),
            documents,
            routes: legalSiteRoutes(documents, copy),
            copy,
        };
    }, [business, branding, overrides, docsBaseUrl, displayName]);
}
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
export function useLegalSite(options = {}) {
    const boot = useBootstrap();
    return useLegalSiteFrom(boot.data ?? null, options);
}
