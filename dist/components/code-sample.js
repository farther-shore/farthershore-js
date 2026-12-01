"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// FsCodeSample — a generic, opt-in code sample card: a title bar (three
// decorative dots + an optional label + an optional copy button) over a
// monospace <pre> block. Headless like every managed component: stable
// `.fs-code*` class hooks, zero styling, zero built-in copy — EVERYTHING
// shown (the label, the code) comes from the caller, so nothing here can
// assume what the product is. Meant for builder-authored surfaces (docs
// pages, custom landings); no default surface renders it.
import { useCallback, useEffect, useRef, useState } from "react";
const COPY_ANNOUNCEMENT = {
    copied: "Code copied",
    failed: "Couldn't copy the code. Select it and copy it instead.",
};
/**
 * A code sample card: a title bar with an optional label and copy button
 * above a `<pre>` block. Everything it shows comes from your props, so use it
 * on docs pages or a custom landing page.
 *
 * @param props - The code, an optional title, and copy-button control.
 * @category Docs
 * @example Quickstart snippet on a landing page
 * ```tsx
 * import { FsCodeSample } from "@farthershore/farthershore-js/components";
 *
 * export function Quickstart() {
 *   return (
 *     <FsCodeSample
 *       title="Install"
 *       code="npm install @acme/weather-sdk"
 *     />
 *   );
 * }
 * ```
 */
export function FsCodeSample({ code, title, copyable = true, className, }) {
    // `attempt` re-keys the announcement so a second copy is spoken again.
    const [copy, setCopy] = useState({
        state: "idle",
        attempt: 0,
    });
    const resetTimer = useRef(null);
    useEffect(() => {
        return () => {
            if (resetTimer.current)
                clearTimeout(resetTimer.current);
        };
    }, []);
    const onCopy = useCallback(async () => {
        const show = (state) => {
            // A new result replaces the last one, and so does its timer: an earlier
            // success's reset must not clear a failure before it is read.
            if (resetTimer.current)
                clearTimeout(resetTimer.current);
            resetTimer.current = null;
            setCopy((current) => ({ state, attempt: current.attempt + 1 }));
        };
        try {
            if (!navigator.clipboard?.writeText)
                throw new TypeError("no clipboard");
            await navigator.clipboard.writeText(code);
            show("copied");
            resetTimer.current = setTimeout(() => setCopy((current) => ({ ...current, state: "idle" })), 2000);
        }
        catch {
            // Clipboard unavailable (permissions/insecure context): say so.
            show("failed");
        }
    }, [code]);
    const copied = copy.state === "copied";
    return (_jsxs("figure", { className: "fs-code" + (className ? ` ${className}` : ""), children: [_jsxs("div", { className: "fs-code__bar", children: [_jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), _jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), _jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), title && _jsx("span", { className: "fs-code__name", children: title }), copyable && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "fs-code__copy" + (copied ? " fs-code__copy--copied" : ""), onClick: onCopy, "aria-label": copied ? "Copied" : "Copy code", children: copied ? "Copied" : "Copy" }), _jsx("span", { className: "fs-sr-only", role: "status", children: copy.state === "idle" ? null : (_jsx("span", { children: COPY_ANNOUNCEMENT[copy.state] }, copy.attempt)) })] }))] }), _jsx("pre", { className: "fs-code__body", children: _jsx("code", { children: code }) })] }));
}
