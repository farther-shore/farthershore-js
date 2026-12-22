"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
function Frame({ title, summary, children, }) {
    return (_jsxs("figure", { className: "fs-docs-visual", children: [_jsxs("figcaption", { className: "fs-docs-visual-caption", children: [_jsx("strong", { className: "fs-docs-visual-title", children: title }), summary && _jsx("div", { className: "fs-docs-visual-summary", children: summary })] }), children] }));
}
/** Show an ordered path. Select a stage to see its position and the next stop. */
export function DocsFlow({ title, summary, steps }) {
    const [index, select] = useState(0);
    const active = Math.min(index, steps.length - 1);
    return (_jsxs(Frame, { title: title, summary: summary, children: [_jsx("div", { className: "fs-docs-visual-flow", children: steps.map((step, i) => (_jsxs("div", { className: "fs-docs-visual-stage", children: [_jsx("button", { type: "button", "aria-pressed": i === active, onClick: () => select(i), className: "fs-docs-visual-step", children: step }), i < steps.length - 1 && (_jsx("span", { "aria-hidden": "true", className: "fs-docs-visual-arrow", children: "\u2192" }))] }, i))) }), active >= 0 && (_jsxs("div", { "aria-live": "polite", className: "fs-docs-visual-status", children: ["Step ", active + 1, " of ", steps.length, " \u00B7 ", _jsx("strong", { children: steps[active] }), active + 1 < steps.length && _jsxs(_Fragment, { children: [" \u00B7 Next: ", steps[active + 1]] })] }))] }));
}
/** Guide readers through a task with expandable instructions for each step. */
export function DocsJourney({ title, summary, steps }) {
    const [index, select] = useState(0);
    const active = Math.min(index, steps.length - 1);
    return (_jsx(Frame, { title: title, summary: summary, children: steps.map((step, i) => (_jsxs("div", { className: "fs-docs-visual-item", children: [_jsxs("button", { type: "button", "aria-expanded": active === i, onClick: () => select(i === active ? -1 : i), className: "fs-docs-visual-toggle", children: [_jsx("span", { className: "fs-docs-visual-number", children: i + 1 }), step.title, _jsx("span", { "aria-hidden": "true", className: "fs-docs-visual-sign", children: i === active ? "−" : "+" })] }), _jsx("div", { hidden: i !== active, className: "fs-docs-visual-detail", children: step.detail })] }, i))) }));
}
/** Compare labeled values as horizontal bars. Readers can switch between input order and highest first. */
export function DocsChart({ title, summary, unit, data }) {
    const [ranked, setRanked] = useState(false);
    const rows = ranked ? [...data].sort((a, b) => b.value - a.value) : data;
    // Normalize before computing the span so even opposite finite extremes fit.
    const scale = data.reduce((n, d) => Math.max(n, Math.abs(d.value)), 0) || 1;
    const low = data.reduce((n, d) => Math.min(n, d.value / scale), 0);
    const high = data.reduce((n, d) => Math.max(n, d.value / scale), 0);
    const span = high - low || 1;
    return (_jsxs(Frame, { title: title, summary: summary, children: [_jsx("div", { className: "fs-docs-visual-rows", children: rows.map(({ label, value }, i) => (_jsxs("div", { children: [_jsxs("div", { className: "fs-docs-visual-label", children: [_jsx("span", { children: label }), _jsxs("strong", { children: [value, unit && " " + unit] })] }), _jsxs("div", { "aria-hidden": "true", className: "fs-docs-visual-track", children: [_jsx("div", { className: "fs-docs-visual-fill", style: {
                                        left: ((Math.min(0, value / scale) - low) / span) * 100 + "%",
                                        width: (Math.abs(value / scale) / span) * 100 + "%",
                                    } }), low < 0 && high > 0 && (_jsx("div", { className: "fs-docs-visual-zero", style: { left: (-low / span) * 100 + "%" } }))] })] }, i))) }), data.length > 1 && (_jsx("button", { type: "button", "aria-pressed": ranked, onClick: () => setRanked(!ranked), className: "fs-docs-visual-sort", children: "Highest first" }))] }));
}
