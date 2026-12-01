"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Guide building blocks: <DocsSteps> / <DocsStep>, a numbered timeline
// (an ordered list; each step's heading has an id a table of contents can
// link to), and <DocsPageMeta>, a row of facts about the page ("About 10
// min", "Requires the CLI"). Unstyled: each skin styles `.fs-docs-step*`
// and `.fs-docs-page-meta*`.
import { Children, createContext, Fragment, isValidElement, useContext, } from "react";
import { cx } from "../_internal.js";
import { docsSectionSlug } from "./param-list.js";
const DocsStepCtx = createContext(null);
/** The default heading id: `step-<n>-<slug>`, or `step-<n>` without text. */
function numberedStepId(number, text) {
    const slug = docsSectionSlug(text);
    return slug ? `step-${number}-${slug}` : `step-${number}`;
}
/** The plain text of a React node (for a heading id). */
export function docsNodeText(node) {
    if (node === null || node === undefined || typeof node === "boolean") {
        return "";
    }
    if (typeof node === "string" || typeof node === "number") {
        return String(node);
    }
    if (Array.isArray(node))
        return node.map(docsNodeText).join("");
    if (isValidElement(node)) {
        return docsNodeText(node.props.children);
    }
    return "";
}
/** The step elements in `children`, with fragments (e.g. a conditional
 *  `<>…</>` group of steps) flattened, so each step gets its own number. */
function flattenSteps(children) {
    const out = [];
    for (const child of Children.toArray(children)) {
        if (!isValidElement(child))
            continue;
        if (child.type === Fragment)
            out.push(...flattenSteps(child.props.children));
        else
            out.push(child);
    }
    return out;
}
/** A numbered sequence of steps. Renders nothing without steps. */
export function DocsSteps({ children, headingLevel = 2, className, }) {
    const steps = flattenSteps(children);
    if (steps.length === 0)
        return null;
    return (_jsx("ol", { className: cx("fs-docs-steps", className), children: steps.map((step, index) => (_jsx(DocsStepCtx.Provider, { value: {
                number: index + 1,
                last: index === steps.length - 1,
                headingLevel,
            }, children: step }, `${index}:${String(step.key)}`))) }));
}
/** One step: the number on the timeline, a titled heading, the content. */
export function DocsStep({ title, id, children, className }) {
    const context = useContext(DocsStepCtx) ?? {
        number: 1,
        last: true,
        headingLevel: 2,
    };
    const Heading = `h${context.headingLevel}`;
    const headingId = id ?? numberedStepId(context.number, docsNodeText(title));
    return (_jsxs("li", { className: cx("fs-docs-step", className), "data-step": context.number, "data-last": context.last ? "true" : undefined, children: [_jsxs("div", { className: "fs-docs-step-rail", "aria-hidden": "true", children: [_jsx("span", { className: "fs-docs-step-marker", children: context.number }), _jsx("span", { className: "fs-docs-step-line" })] }), _jsxs("div", { className: "fs-docs-step-body", children: [_jsxs(Heading, { id: headingId, className: "fs-docs-step-title", children: [_jsxs("span", { className: "fs-sr-only", children: ["Step ", context.number, ": "] }), title] }), children] })] }));
}
/** Facts about the page as chips. Empty items are left out; none render
 *  nothing. */
export function DocsPageMeta({ items, label = "About this page", className, }) {
    const chips = items
        .map((item) => (typeof item === "string" ? { label: item } : item))
        .filter((item) => item.label.trim().length > 0);
    if (chips.length === 0)
        return null;
    return (_jsx("ul", { className: cx("fs-docs-page-meta", className), "aria-label": label, children: chips.map((item, index) => (_jsxs("li", { className: "fs-docs-page-meta-item", "data-icon": "icon" in item && item.icon ? item.icon : undefined, children: ["icon" in item && item.icon === "time" ? _jsx(ClockGlyph, {}) : null, item.label] }, `${item.label}:${index}`))) }));
}
function ClockGlyph() {
    return (_jsxs("svg", { className: "fs-docs-page-meta-icon", width: "13", height: "13", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true", focusable: "false", children: [_jsx("circle", { cx: "12", cy: "12", r: "9" }), _jsx("path", { d: "M12 7v5l3 2" })] }));
}
