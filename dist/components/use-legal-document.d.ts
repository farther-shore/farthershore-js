import type { LegalDocumentReference } from "../types.js";
import { type LegalKind } from "./product-docs/fetch-product-legal.js";
export interface UseLegalDocumentResult {
    loading: boolean;
    url: string | null;
    effectiveDate: string | null;
    mdxSource: string | null;
    notPublished: boolean;
}
export declare function useLegalDocument(kind: LegalKind): UseLegalDocumentResult;
/** One published legal document: a standard one provided automatically, or the builder's own from the `legal/` index. */
export interface PublishedLegalDocument extends LegalDocumentReference {
    kind: string;
}
/**
 * Every legal document the business publishes, in the order the API returns them
 * (kind-ascending). A released business always has the four standard documents
 * (terms, privacy, refund, acceptable use); the builder's `legal/` folder
 * replaces or adds to them. Empty only before the first release, so surfaces
 * that list documents (the footer, the `/legal` index) render nothing then.
 */
export declare function useLegalDocuments(): PublishedLegalDocument[];
