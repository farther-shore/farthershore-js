"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Legal } from "./parts/legal.js";
import { makeSafe } from "./safe.js";
/** @param props - Optional class name, item renderer, and empty state. */
function LegalIndexImpl({ className, renderItem, emptyState, } = {}) {
    return (_jsxs(Legal.Root, { children: [renderItem ? (_jsx(Legal.DocumentLinks, { children: renderItem })) : (_jsx(Legal.Index, { className: className })), _jsx(Legal.IndexEmpty, { className: "fs-legal-index__empty", render: emptyState !== undefined ? () => emptyState : undefined })] }));
}
/**
 * Lists every legal document your business published, each linking to its
 * `/legal/<kind>` page with its effective date. Mount it on your `/legal`
 * page.
 *
 * @category Docs
 * @example `/legal` page with custom items
 * ```tsx
 * import {
 *   LegalIndex,
 *   legalDocHref,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function LegalIndexPage() {
 *   return (
 *     <main>
 *       <h1>Legal</h1>
 *       <LegalIndex
 *         renderItem={(document) => (
 *           <a className="legal-card" href={legalDocHref(document.kind)}>
 *             {document.title}
 *           </a>
 *         )}
 *       />
 *     </main>
 *   );
 * }
 * ```
 */
export const LegalIndex = makeSafe("Legal documents", LegalIndexImpl);
