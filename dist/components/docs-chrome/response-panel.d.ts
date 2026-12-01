import type { DocsResponse } from "./reference-model.js";
export type DocsResponsePanelProps = {
    responses: readonly DocsResponse[];
    /** The label before the tabs, which also names the tab list. */
    label?: string;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
};
/** The colour of a status's dot. */
export type DocsResponseTone = "ok" | "warn" | "error" | "muted";
/**
 * `2xx` → ok, `4xx` → warn, `5xx` → error; anything else (`1xx`, `3xx`,
 * `default`, an unreadable status) → muted. Range statuses (`4XX`) follow
 * their first digit.
 */
export declare function responseTone(status: string): DocsResponseTone;
/** The tab shown first: the first 2xx response, else the first. */
export declare function defaultResponseIndex(responses: readonly DocsResponse[]): number;
/** An endpoint's responses as status tabs. No responses render nothing. */
export declare function DocsResponsePanel({ responses, label, className, }: DocsResponsePanelProps): import("react").JSX.Element | null;
