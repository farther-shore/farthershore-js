"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The endpoint header bar: the method, the request path (with its {param}
// placeholders marked), a copy-URL button and a slot for the page's own
// actions (e.g. "Try it"). Unstyled: each skin lays it out through
// `.fs-docs-endpoint-*` classes and the `data-state` of the copy button.
import { useEffect, useRef, useState } from "react";
import { cx } from "../_internal.js";
import { CheckIcon, CopyIcon, XIcon } from "../product-docs/icons.js";
import { copyToClipboard } from "./copy.js";
import { DocsMethodBadge } from "./method-badge.js";
import { pathSegments } from "./reference-model.js";
/** How long the copy button shows its copied (or failed) state. */
export const DOCS_COPY_FEEDBACK_MS = 2000;
/**
 * The full URL for an endpoint: `baseUrl` (without a trailing slash) plus the
 * path with `:id` segments written as `{id}`.
 *
 * @param baseUrl The origin, if any. A trailing slash is dropped.
 * @param path The path template.
 * @returns The URL the endpoint bar copies.
 * @example
 * ```ts
 * import { docsEndpointUrl } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * docsEndpointUrl("https://api.quillby.dev/", "/v1/items/:id");
 * // "https://api.quillby.dev/v1/items/{id}"
 * ```
 * @category Docs
 */
export function docsEndpointUrl(baseUrl, path) {
    const base = trimBase(baseUrl);
    return (base +
        pathSegments(joinablePath(base, path))
            .map((segment) => segment.text)
            .join(""));
}
function trimBase(baseUrl) {
    return trimTrailingSlashes((baseUrl ?? "").trim());
}
/** The path as shown after `base`: with a leading slash when there is one. */
function joinablePath(base, path) {
    return base && path && !path.startsWith("/") ? `/${path}` : path;
}
const COPY_ANNOUNCEMENT = {
    idle: "",
    copied: "URL copied",
    failed: "Couldn't copy the URL. Select it and copy it instead.",
};
// The button's name stays "Copy URL" while the copy worked (the live region
// says so), but a failure is named by its text, so it is never conveyed by
// colour alone (WCAG 1.4.1): a distinct glyph, title and name.
const COPY_LABEL = {
    idle: "Copy URL",
    copied: "Copy URL",
    failed: COPY_ANNOUNCEMENT.failed,
};
const COPY_TITLE = {
    idle: "Copy URL",
    copied: "Copied",
    failed: COPY_ANNOUNCEMENT.failed,
};
/**
 * The endpoint header line: the method badge, the path (with the base URL and
 * each `{param}` marked), a "Copy URL" button, and an optional actions slot,
 * on one wrapping line. It is unstyled; style it through
 * `.fs-docs-endpoint-bar` and its child classes.
 *
 * @param props The endpoint bar props.
 * @example
 * ```tsx
 * import { DocsEndpointBar } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * export function EndpointHeader() {
 *   return (
 *     <DocsEndpointBar
 *       method="GET"
 *       path="/v1/items/{id}"
 *       baseUrl="https://api.example.com"
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function DocsEndpointBar({ method, path, baseUrl, actions, className, }) {
    const [state, setState] = useState("idle");
    // Bumped on every copy attempt. It keys the live-region message, so a
    // repeated copy (or failure) remounts the text and is announced again even
    // though the message itself is unchanged.
    const [attempt, setAttempt] = useState(0);
    const timer = useRef(null);
    useEffect(() => () => {
        if (timer.current)
            clearTimeout(timer.current);
    }, []);
    const url = docsEndpointUrl(baseUrl, path);
    const base = trimBase(baseUrl);
    const shownPath = joinablePath(base, path);
    const copy = async () => {
        const copied = await copyToClipboard(url);
        if (timer.current)
            clearTimeout(timer.current);
        setState(copied ? "copied" : "failed");
        setAttempt((n) => n + 1);
        timer.current = setTimeout(() => setState("idle"), DOCS_COPY_FEEDBACK_MS);
    };
    return (_jsxs("div", { className: cx("fs-docs-endpoint-bar", className), children: [_jsx(DocsMethodBadge, { method: method }), _jsxs("code", { className: "fs-docs-endpoint-path", children: [base ? _jsx("span", { className: "fs-docs-endpoint-base", children: base }) : null, pathSegments(shownPath).map((segment, index) => segment.kind === "param" ? (_jsx("span", { className: "fs-docs-endpoint-param", "data-param": segment.name, children: segment.text }, index)) : (_jsx("span", { children: withSlashBreaks(segment.text) }, index)))] }), _jsx("button", { type: "button", className: "fs-docs-endpoint-copy", "aria-label": COPY_LABEL[state], title: COPY_TITLE[state], "data-state": state, onClick: () => void copy(), children: state === "copied" ? (_jsx(CheckIcon, {})) : state === "failed" ? (_jsx(XIcon, {})) : (_jsx(CopyIcon, {})) }), _jsx("span", { className: "fs-sr-only", role: "status", children: state === "idle" ? null : (_jsx("span", { children: COPY_ANNOUNCEMENT[state] }, attempt)) }), actions ? (_jsx("div", { className: "fs-docs-endpoint-actions", children: actions })) : null] }));
}
/**
 * Literal path text with a `<wbr>` after each `/`, so a long path wraps at
 * its separators instead of mid-word. Only literal runs get them: a
 * `{param}` is its own span and is never broken up.
 */
function withSlashBreaks(text) {
    const parts = [];
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        if (text[i] !== "/")
            continue;
        parts.push(text.slice(start, i + 1), _jsx("wbr", {}, i));
        start = i + 1;
    }
    if (start < text.length)
        parts.push(text.slice(start));
    return parts;
}
/** Remove the suffix in one reverse pass, including long untrusted runs. */
function trimTrailingSlashes(value) {
    let end = value.length;
    while (end > 0 && value[end - 1] === "/")
        end -= 1;
    return value.slice(0, end);
}
