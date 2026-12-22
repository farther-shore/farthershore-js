import type { DocsChartProps, DocsFlowProps, DocsJourneyProps } from "./model.js";
/** Show an ordered path. Select a stage to see its position and the next stop. */
export declare function DocsFlow({ title, summary, steps }: DocsFlowProps): import("react").JSX.Element;
/** Guide readers through a task with expandable instructions for each step. */
export declare function DocsJourney({ title, summary, steps }: DocsJourneyProps): import("react").JSX.Element;
/** Compare labeled values as horizontal bars. Readers can switch between input order and highest first. */
export declare function DocsChart({ title, summary, unit, data }: DocsChartProps): import("react").JSX.Element;
