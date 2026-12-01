import type { DocsParam } from "./reference-model.js";
export type DocsParamListProps = {
    /** The section heading, e.g. `Path parameters` or `Body`. */
    title: string;
    items: readonly DocsParam[];
    /**
     * Show only the first `collapseAfter` rows of a longer list (and of each
     * nested list), with a "Show all N" button that expands it in place.
     * Unset: every row shows.
     */
    collapseAfter?: number;
    /**
     * The heading's id; rows get `<id>-<name>` (nested: `<id>-<parent>-<name>`)
     * so each can be linked to. Defaults to the title as a slug (`Path
     * parameters` → `path-parameters`).
     */
    id?: string;
    /** The heading level of the title. Default 2. */
    headingLevel?: 2 | 3 | 4;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
export type DocsParamFieldProps = {
    param: DocsParam;
    /** The row's id, for links to it. */
    id?: string;
    /** Applied to the nested fields' list. */
    collapseAfter?: number;
};
/** `Path parameters` → `path-parameters`. */
export declare function docsSectionSlug(title: string): string;
/** The anchor id of a parameter row: `body` + `options`, `kind` →
 *  `body-options-kind`. Characters an id can't carry become `-`. */
export declare function docsParamId(sectionId: string, path: readonly string[]): string;
/**
 * A titled list of parameters. An empty list renders nothing (no heading for
 * a section with nothing in it).
 */
export declare function DocsParamList({ title, items, collapseAfter, id, headingLevel, className, }: DocsParamListProps): import("react").JSX.Element | null;
/** One parameter row (an `<li>`: render it in a `<ul>`), with its nested
 *  fields. */
export declare function DocsParamField({ param, id, collapseAfter, }: DocsParamFieldProps): import("react").JSX.Element;
