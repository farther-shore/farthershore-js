"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// A list of request parameters (path, query, header or body fields): each row
// shows the name, type, whether it is required and its description, with an
// object's fields nested in an inset list. Long lists collapse behind a
// "Show all N" button. Unstyled: each skin styles `.fs-docs-param*`.
import { useEffect, useId, useMemo, useRef, useState, } from "react";
import { cx } from "../_internal.js";
/** `Path parameters` → `path-parameters`. */
export function docsSectionSlug(title) {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}
/** The anchor id of a parameter row: `body` + `options`, `kind` →
 *  `body-options-kind`. Characters an id can't carry become `-`. */
export function docsParamId(sectionId, path) {
    return [sectionId, ...path]
        .map((part) => part.replace(/[^A-Za-z0-9_-]+/g, "-"))
        .join("-");
}
/**
 * A titled list of parameters. An empty list renders nothing (no heading for
 * a section with nothing in it).
 */
export function DocsParamList({ title, items, collapseAfter, id, headingLevel = 2, className, }) {
    if (items.length === 0)
        return null;
    const sectionId = id ?? docsSectionSlug(title);
    const Heading = `h${headingLevel}`;
    return (_jsxs("section", { className: cx("fs-docs-params", className), "aria-labelledby": sectionId, children: [_jsx(Heading, { id: sectionId, className: "fs-docs-params-title", children: title }), _jsx(ParamRows, { items: items, collapseAfter: collapseAfter, idPrefix: sectionId, nested: false })] }));
}
/** One parameter row (an `<li>`: render it in a `<ul>`), with its nested
 *  fields. */
export function DocsParamField({ param, id, collapseAfter, }) {
    const children = param.children ?? [];
    return (_jsxs("li", { className: "fs-docs-param", id: id, "data-required": param.required ? "true" : "false", children: [_jsxs("div", { className: "fs-docs-param-head", children: [_jsx("code", { className: "fs-docs-param-name", children: param.name }), param.type ? (_jsx("code", { className: "fs-docs-param-type", children: param.type })) : null, param.required ? (_jsx("span", { className: "fs-docs-param-required", children: "required" })) : (_jsx("span", { className: "fs-docs-param-optional", children: "optional" }))] }), param.description ? (_jsx("p", { className: "fs-docs-param-description", children: param.description })) : null, children.length > 0 ? (_jsx(ParamRows, { items: children, collapseAfter: collapseAfter, idPrefix: id, nested: true })) : null] }));
}
function ParamRows({ items, collapseAfter, idPrefix, nested, }) {
    const listId = useId();
    const limit = collapseAfter !== undefined && collapseAfter >= 0
        ? Math.floor(collapseAfter)
        : Infinity;
    const collapsible = items.length > limit;
    const [expanded, setExpanded] = useState(false);
    // Keyed on the names, not the array: a parent that passes a fresh array
    // each render (e.g. a `.filter()`) must not reset anything.
    const namesKey = JSON.stringify(items.map((param) => param.name));
    const ids = useMemo(() => JSON.parse(namesKey).map((name) => idPrefix === undefined ? undefined : docsParamId(idPrefix, [name])), [namesKey, idPrefix]);
    // A link to a row hidden behind "Show all" opens the list, so the anchor
    // lands: once on mount (the page loaded at that hash) and whenever the
    // hash changes, never on a re-render (that would undo "Show fewer").
    const hiddenIds = collapsible
        ? ids.slice(limit).filter((id) => Boolean(id))
        : [];
    const hiddenRef = useRef(hiddenIds);
    hiddenRef.current = hiddenIds;
    useEffect(() => {
        if (typeof window === "undefined")
            return;
        const openForHash = () => {
            const hidden = hiddenRef.current;
            if (hidden.length === 0)
                return;
            const hash = decodeHash(window.location.hash);
            if (hash &&
                hidden.some((id) => hash === id || hash.startsWith(`${id}-`))) {
                setExpanded(true);
            }
        };
        openForHash();
        window.addEventListener("hashchange", openForHash);
        return () => window.removeEventListener("hashchange", openForHash);
    }, []);
    const showing = collapsible && !expanded ? limit : items.length;
    return (_jsxs("div", { className: nested
            ? "fs-docs-param-group fs-docs-param-children"
            : "fs-docs-param-group", "data-expanded": collapsible ? (expanded ? "true" : "false") : undefined, children: [_jsx("ul", { className: "fs-docs-param-list", id: listId, children: items.map((param, index) => index < showing ? (_jsx(DocsParamField, { param: param, id: ids[index], collapseAfter: collapseAfter }, `${param.name}:${index}`)) : null) }), collapsible ? (_jsx("button", { type: "button", className: "fs-docs-param-toggle", "aria-expanded": expanded, "aria-controls": listId, onClick: () => setExpanded((open) => !open), children: expanded ? "Show fewer" : `Show all ${items.length}` })) : null] }));
}
function decodeHash(hash) {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    try {
        return decodeURIComponent(raw);
    }
    catch {
        return raw;
    }
}
