import type { ReactNode } from "react";
import type { DocsAccess, DocsAccessFact } from "./reference-model.js";
export type DocsAccessPanelProps = {
    access: DocsAccess;
    /** Rendered at the bottom of the card, e.g. the reader's own usage. */
    footer?: ReactNode;
    /** The heading level of the title. Default 2. */
    headingLevel?: 2 | 3 | 4;
    /** The title's id. Default `access-and-pricing`. */
    id?: string;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
/** The label of the fact built from {@link DocsAccess.auth}. */
export declare const DOCS_CALLABLE_FROM_LABEL = "Callable from";
/** Facts with these labels come first, in this order; others follow. */
export declare const DOCS_ACCESS_FACT_ORDER: readonly string[];
/**
 * The facts the panel shows: `access.facts` without empty values, plus a
 * "Callable from" fact joined from `access.auth` (unless `facts` already has
 * one), with the known labels first in {@link DOCS_ACCESS_FACT_ORDER}.
 */
export declare function accessFacts(access: DocsAccess): DocsAccessFact[];
/**
 * The "Access and pricing" card. Renders nothing when there are no plans,
 * no facts and no footer.
 */
export declare function DocsAccessPanel({ access, footer, headingLevel, id, className, }: DocsAccessPanelProps): import("react").JSX.Element | null;
