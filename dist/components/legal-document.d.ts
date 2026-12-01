import type { LegalKind } from "./product-docs/fetch-product-legal.js";
export { useLegalDocument, useLegalDocuments, type PublishedLegalDocument, type UseLegalDocumentResult, } from "./use-legal-document.js";
export interface LegalDocumentProps {
    /** The document kind to show, such as `terms`, `privacy`, or any kind you
     *  published. */
    kind: LegalKind;
    /** Appended to the document root. */
    className?: string;
}
/**
 * Renders one published legal document: its title, effective date and
 * formatted body. If that kind is not published it says so, rather than
 * pointing to other terms.
 *
 * @param props - The document kind and an optional class name.
 * @category Docs
 * @example `/legal/<kind>` page
 * ```tsx
 * import { LegalDocument } from "@farthershore/farthershore-js/components";
 *
 * export function LegalPage({ kind }: { kind: string }) {
 *   return (
 *     <main className="legal-page">
 *       <LegalDocument kind={kind} />
 *     </main>
 *   );
 * }
 * ```
 */
export declare function LegalDocument({ kind, className }: LegalDocumentProps): import("react").JSX.Element;
/** A collection notice only when the business publishes a privacy policy. */
export declare function PrivacyPolicyNotice(): import("react").JSX.Element | null;
