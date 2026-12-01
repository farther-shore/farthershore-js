"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// DocsLegal — standalone docs + legal links card. Docs come from the resolve
// DTO's `docsBaseUrl` (the R2 origin core serves from); the legal links are
// DERIVED from the documents the builder actually published and point at the
// portal's `/legal/<kind>` pages, so every declared kind appears and nothing
// links a document that does not exist. There is no platform fallback: Farther
// Shore's own terms govern the BUILDER, not the builder's subscribers.
// Self-managed: with no props it reads everything from the resolved product;
// each prop is an optional override. Drop it under a theme root.
import { cx } from "./_internal.js";
import { Legal } from "./parts/legal.js";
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
export function DocsLegal({ docsBaseUrl, productName, className, } = {}) {
    // The docs origin is a product prefix; the published index lives at
    // `<docsBaseUrl>/index.mdx` (mirrors how the SSR portal concatenates the
    // filename onto docsBaseUrl).
    return (_jsx(Legal.Root, { docsBaseUrl: docsBaseUrl, displayName: productName, children: _jsxs("section", { className: cx("fs-card fs-docs", className), "data-testid": "docs-legal", children: [_jsx("div", { className: "fs-card__head", children: _jsx("h3", { className: "fs-card__title", children: "Documentation & legal" }) }), _jsxs("ul", { className: "fs-links", children: [_jsx(Legal.DocsLink, { path: "/index.mdx", named: true, className: "fs-links__link", target: "_blank", rel: "noreferrer", render: (props) => (_jsx("li", { className: "fs-links__item", children: _jsx("a", { ...props, children: props.children }) })) }), _jsx(Legal.DocsUnavailable, { render: _jsx("li", { className: "fs-links__item fs-muted", "data-testid": "docs-unavailable" }) }), _jsx(Legal.DocumentLinks, { children: (document) => (_jsx("li", { className: "fs-links__item", children: _jsx(Legal.DocumentLink, { kind: document.kind, className: "fs-links__link" }) })) }), _jsx(Legal.IndexEmpty, { render: _jsx("li", { className: "fs-links__item fs-muted", "data-testid": "legal-unavailable" }), children: "No legal documents are published for this product." })] })] }) }));
}
