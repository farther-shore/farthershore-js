"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// LegalDocument — the default arrangement of `Legal.Document`, plus the
// legal-document reads (re-exported from ./use-legal-document.js) and the
// privacy collection notice.
import { Legal } from "./parts/legal.js";
import { legalDocHref } from "./legal-route.js";
import { useLegalDocuments } from "./use-legal-document.js";
export { useLegalDocument, useLegalDocuments, } from "./use-legal-document.js";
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
export function LegalDocument({ kind, className }) {
    return (_jsx(Legal.Root, { children: _jsx(Legal.Document, { kind: kind, className: className }) }));
}
/** A collection notice only when the business publishes a privacy policy. */
export function PrivacyPolicyNotice() {
    const documents = useLegalDocuments();
    if (!documents.some((document) => document.kind === "privacy"))
        return null;
    return (_jsxs("p", { className: "fs-muted fs-notice", children: ["See our ", _jsx("a", { href: legalDocHref("privacy"), children: "privacy policy" }), " for how personal data is used."] }));
}
