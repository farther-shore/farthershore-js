interface Caption {
    title: string;
    summary?: string;
}
export interface DocsFlowProps extends Caption {
    steps: readonly string[];
}
export interface DocsJourneyProps extends Caption {
    steps: readonly {
        title: string;
        detail: string;
    }[];
}
export interface DocsChartProps extends Caption {
    unit?: string;
    data: readonly {
        label: string;
        value: number;
    }[];
}
/** Structured content shared by the Markdown reader and custom frontends. */
export type DocsVisual = ({
    kind: "flow";
} & DocsFlowProps) | ({
    kind: "journey";
} & DocsJourneyProps) | ({
    kind: "chart";
} & DocsChartProps);
/** Parse a fenced code block's language and body. Invalid examples stay code. */
export declare function parseDocsVisual(language: string, source: string): DocsVisual | null;
export {};
