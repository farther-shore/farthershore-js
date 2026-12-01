"use client";
// The legal-document reads, shared by `<LegalDocument>`, the `Legal.*` parts
// and the consent dialog. Re-exported from ./legal-document.js.
import { useEffect, useMemo, useState } from "react";
import { useBusiness } from "../react/index.js";
import { fetchProductLegalMdx, } from "./product-docs/fetch-product-legal.js";
export function useLegalDocument(kind) {
    const business = useBusiness();
    const doc = business.data?.legal?.documents[kind] ?? null;
    const url = doc?.url ?? null;
    const key = `${kind}|${url ?? ""}`;
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!url) {
            setState({ key, mdxSource: null });
            return;
        }
        let cancelled = false;
        void fetchProductLegalMdx(url).then((mdxSource) => {
            if (!cancelled)
                setState({ key, mdxSource });
        });
        return () => {
            cancelled = true;
        };
    }, [url, key]);
    const ready = state !== null && state.key === key && !business.isLoading;
    return {
        loading: !ready,
        url,
        effectiveDate: doc?.effectiveDate ?? null,
        mdxSource: ready ? state.mdxSource : null,
        notPublished: ready && state.mdxSource == null,
    };
}
/**
 * Every legal document the business publishes, in the order the API returns them
 * (kind-ascending). A released business always has the four standard documents
 * (terms, privacy, refund, acceptable use); the builder's `legal/` folder
 * replaces or adds to them. Empty only before the first release, so surfaces
 * that list documents (the footer, the `/legal` index) render nothing then.
 */
export function useLegalDocuments() {
    const business = useBusiness();
    const documents = business.data?.legal?.documents;
    return useMemo(() => Object.entries(documents ?? {}).map(([kind, reference]) => ({
        kind,
        ...reference,
    })), [documents]);
}
