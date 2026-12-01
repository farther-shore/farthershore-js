export interface DocsLegalProps {
    /** Override the docs base URL. Pass `null` to show "not yet published".
     *  Defaults to your business's published docs. */
    docsBaseUrl?: string | null;
    /** Override the product name used in the docs link. Defaults to your
     *  business's display name. */
    productName?: string;
    /** Appended to the root card. */
    className?: string;
}
/**
 * A card linking to your published documentation and every legal document
 * you published. With no props it reads everything from your business; each
 * prop overrides one value.
 *
 * @param props - Optional docs URL, product name, and class name overrides.
 * @category Docs
 * @example Docs and legal links on the account page
 * ```tsx
 * import {
 *   BillingSummary,
 *   DocsLegal,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AccountPage() {
 *   return (
 *     <>
 *       <BillingSummary />
 *       <DocsLegal />
 *     </>
 *   );
 * }
 * ```
 */
export declare function DocsLegal({ docsBaseUrl, productName, className, }?: DocsLegalProps): import("react").JSX.Element;
