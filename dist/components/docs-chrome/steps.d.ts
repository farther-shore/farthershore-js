import { type ReactNode } from "react";
export type DocsStepsProps = {
    /** `<DocsStep>`s, numbered in order. */
    children?: ReactNode;
    /** The heading level of each step's title. Default 2. */
    headingLevel?: 2 | 3 | 4;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
export type DocsStepProps = {
    title: ReactNode;
    /** The heading's id. Default: the step number and the title's text as a
     *  slug (step 2 `Sign in` → `step-2-sign-in`), or `step-<n>` when it has
     *  no text, so two steps with the same title never share an id. */
    id?: string;
    children?: ReactNode;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
/** The plain text of a React node (for a heading id). */
export declare function docsNodeText(node: ReactNode): string;
/** A numbered sequence of steps. Renders nothing without steps. */
export declare function DocsSteps({ children, headingLevel, className, }: DocsStepsProps): import("react").JSX.Element | null;
/** One step: the number on the timeline, a titled heading, the content. */
export declare function DocsStep({ title, id, children, className }: DocsStepProps): import("react").JSX.Element;
/** One fact about the page; `icon: "time"` adds a clock. */
export type DocsPageMetaItem = string | {
    label: string;
    icon?: "time";
};
export type DocsPageMetaProps = {
    items: readonly DocsPageMetaItem[];
    /** Names the list for screen readers. Default "About this page". */
    label?: string;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
/** Facts about the page as chips. Empty items are left out; none render
 *  nothing. */
export declare function DocsPageMeta({ items, label, className, }: DocsPageMetaProps): import("react").JSX.Element | null;
