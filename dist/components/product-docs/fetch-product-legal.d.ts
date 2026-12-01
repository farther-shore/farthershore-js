export type LegalKind = "terms" | "privacy" | (string & {});
/** Test seam — clear the session-scoped legal-doc memo between cases. */
export declare function _resetProductLegalCache(): void;
export declare function fetchProductLegalMdx(url: string | null | undefined): Promise<string | null>;
