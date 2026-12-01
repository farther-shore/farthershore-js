import type { ReactNode } from "react";
import type { PublishedLegalDocument } from "./legal-document.js";
export interface LegalIndexProps {
    /** Appended to the default list root. */
    className?: string;
    /** Render each document yourself instead of the default list item. The
     *  SDK still decides which documents exist. */
    renderItem?: (document: PublishedLegalDocument, index: number) => ReactNode;
    /** Shown when no legal documents are published. Defaults to a plain
     *  message; pass `null` to render nothing. */
    emptyState?: ReactNode;
}
/** @param props - Optional class name, item renderer, and empty state. */
declare function LegalIndexImpl({ className, renderItem, emptyState, }?: LegalIndexProps): import("react").JSX.Element;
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
export declare const LegalIndex: typeof LegalIndexImpl;
export {};
