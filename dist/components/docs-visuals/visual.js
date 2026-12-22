"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { DocsChart, DocsFlow, DocsJourney } from "./components.js";
/** Render a parsed visual as a flow, journey or chart. Use parseDocsVisual on Markdown code blocks first. */
export function DocsVisualView({ visual }) {
    switch (visual.kind) {
        case "flow":
            return _jsx(DocsFlow, { ...visual });
        case "chart":
            return _jsx(DocsChart, { ...visual });
        case "journey":
            return _jsx(DocsJourney, { ...visual });
    }
}
