import type { DocsVisual } from "./model.js";
/** Render a parsed visual as a flow, journey or chart. Use parseDocsVisual on Markdown code blocks first. */
export declare function DocsVisualView({ visual }: {
    visual: DocsVisual;
}): import("react").JSX.Element;
