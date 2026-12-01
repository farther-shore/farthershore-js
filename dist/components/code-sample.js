"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsCodeSample — a generic, opt-in code sample card: a title bar (three
// decorative dots + an optional label + an optional copy button) over a
// monospace <pre> block. Headless like every managed component: stable
// `.fs-code*` class hooks, zero styling, zero built-in copy — EVERYTHING
// shown (the label, the code) comes from the caller, so nothing here can
// assume what the product is. Meant for builder-authored surfaces (docs
// pages, custom landings); no default surface renders it.
import { useCallback, useEffect, useRef, useState } from "react";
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
    const [copied, setCopied] = useState(false);
    const resetTimer = useRef(null);
    useEffect(() => {
        return () => {
            if (resetTimer.current)
                clearTimeout(resetTimer.current);
        };
    }, []);
    const onCopy = useCallback(async () => {
        try {
            if (!navigator.clipboard?.writeText)
                return;
            await navigator.clipboard.writeText(code);
            setCopied(true);
            if (resetTimer.current)
                clearTimeout(resetTimer.current);
            resetTimer.current = setTimeout(() => setCopied(false), 2000);
        }
        catch {
            // Clipboard unavailable (permissions/insecure context) — quietly no-op.
        }
    }, [code]);
    return (_jsxs("figure", { className: "fs-code" + (className ? ` ${className}` : ""), children: [_jsxs("div", { className: "fs-code__bar", children: [_jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), _jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), _jsx("span", { "aria-hidden": true, className: "fs-code__dot" }), title && _jsx("span", { className: "fs-code__name", children: title }), copyable && (_jsx("button", { type: "button", className: "fs-code__copy" + (copied ? " fs-code__copy--copied" : ""), onClick: onCopy, "aria-label": "Copy code", children: copied ? "Copied" : "Copy" }))] }), _jsx("pre", { className: "fs-code__body", children: _jsx("code", { children: code }) })] }));
}
