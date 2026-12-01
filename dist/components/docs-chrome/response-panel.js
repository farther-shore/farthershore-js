"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The responses an endpoint documents, as status tabs: each tab shows the
// status with a tone dot (2xx ok, 4xx warn, 5xx error, others muted), and the
// panel shows the example body, or the description when there is none.
// Follows the ARIA tabs pattern (roving tabindex; arrows, Home and End move
// and select). Unstyled: each skin styles `.fs-docs-response*`.
import { useId, useRef, useState } from "react";
import { cx } from "../_internal.js";
import { focusCodeTab } from "./code-group.js";
import { codeTabKeyTarget } from "./language.js";
import { looksLikeJson } from "./code-language.js";
import { DocsHighlightedCode } from "./highlighted-code.js";
/**
 * `2xx` → ok, `4xx` → warn, `5xx` → error; anything else (`1xx`, `3xx`,
 * `default`, an unreadable status) → muted. Range statuses (`4XX`) follow
 * their first digit.
 */
export function responseTone(status) {
    switch (status.trim().charAt(0)) {
        case "2":
            return "ok";
        case "4":
            return "warn";
        case "5":
            return "error";
        default:
            return "muted";
    }
}
/** The tab shown first: the first 2xx response, else the first. */
export function defaultResponseIndex(responses) {
    const ok = responses.findIndex((response) => responseTone(response.status) === "ok");
    return ok === -1 ? 0 : ok;
}
/** An endpoint's responses as status tabs. No responses render nothing. */
export function DocsResponsePanel({ responses, label = "Response", className, }) {
    const idBase = useId();
    const tabRefs = useRef([]);
    // The reader's pick, by status, so it survives a re-render with new data
    // while that status is still there.
    const [picked, setPicked] = useState(null);
    const pickedIndex = picked === null
        ? -1
        : responses.findIndex((response) => response.status === picked);
    // The picked status is gone: forget it, so a later re-add of that status
    // starts from the default tab instead of reviving a stale pick.
    if (picked !== null && pickedIndex === -1)
        setPicked(null);
    if (responses.length === 0)
        return null;
    const active = pickedIndex === -1 ? defaultResponseIndex(responses) : pickedIndex;
    const response = responses[active];
    const labelId = `${idBase}-label`;
    const tabId = (index) => `${idBase}-tab-${index}`;
    const panelId = `${idBase}-panel`;
    const select = (index) => {
        const next = responses[index];
        if (next)
            setPicked(next.status);
    };
    return (_jsxs("div", { className: cx("fs-docs-response", className), "data-tone": responseTone(response.status), children: [_jsxs("div", { className: "fs-docs-response-head", children: [_jsx("span", { className: "fs-docs-response-label", id: labelId, children: label }), _jsx("div", { className: "fs-docs-response-tabs", role: "tablist", "aria-labelledby": labelId, children: responses.map((item, index) => (_jsxs("button", { ref: (element) => {
                                tabRefs.current[index] = element;
                            }, id: tabId(index), type: "button", role: "tab", className: "fs-docs-response-tab", "data-tone": responseTone(item.status), "aria-selected": index === active, "aria-controls": panelId, tabIndex: index === active ? 0 : -1, title: item.description || undefined, onClick: () => select(index), onKeyDown: (event) => {
                                const target = codeTabKeyTarget(event.key, index, responses.length);
                                if (target === null)
                                    return;
                                event.preventDefault();
                                focusCodeTab(tabRefs.current[target]);
                                select(target);
                            }, children: [_jsx("span", { className: "fs-docs-response-dot", "aria-hidden": "true" }), item.status] }, item.status))) })] }), response.example !== undefined ? (_jsx("pre", { id: panelId, className: "fs-docs-response-example", role: "tabpanel", "aria-labelledby": tabId(active), tabIndex: 0, children: _jsx(DocsHighlightedCode, { code: response.example, language: looksLikeJson(response.example) ? "json" : null }) }, active)) : (_jsx("div", { id: panelId, className: "fs-docs-response-description", role: "tabpanel", "aria-labelledby": tabId(active), tabIndex: 0, children: _jsx("p", { children: response.description || "No description." }) }, active))] }));
}
