"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// <FsSplash/> — the branded boot splash. Shown while the portal resolves /
// auth initializes, and visually IDENTICAL to the inline pre-JS splash the
// dev-portal template paints from index.html (same mark size and pulse
// timing), so the handoff from static HTML to React is seamless.
//
// It can render BEFORE bootstrap providers exist, so it reads its context
// straight from the document:
//   - product mark: the favicon link (edge-injected per host; `data:` URIs —
//     the template's neutral placeholder — are skipped)
//   - product name: document.title (edge-injected)
// All styling — including the canvas color — comes from the host's
// stylesheet via the .fs-boot-splash* class hooks.
import { useState } from "react";
import { LoadingText } from "./loading-text.js";
function readSplashContext() {
    if (typeof document === "undefined") {
        return { iconUrl: null, name: null };
    }
    const link = document.querySelector('link[rel="icon"]');
    const href = link?.getAttribute("href") ?? "";
    const iconUrl = href && !href.startsWith("data:") ? href : null;
    const name = document.title || null;
    return { iconUrl, name };
}
/**
 * A full-screen branded loading splash: your business icon (or its initial)
 * and name with a gentle pulse. It is the default `splash` of
 * {@link FartherShoreRoot}.
 *
 * It reads the icon from the page's favicon link and the name from the page
 * title, so it works before your business has loaded. Style it through the
 * `.fs-boot-splash*` class names.
 *
 * @example
 * ```tsx
 * import {
 *   FartherShoreRoot,
 *   FsSplash,
 * } from "@farthershore/farthershore-js/components";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreRoot client={client} splash={<FsSplash />}>
 *       <main>Your portal pages</main>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 * @category Layout
 */
export function FsSplash() {
    const [{ iconUrl, name }] = useState(readSplashContext);
    return (_jsxs("div", { className: "fs-boot-splash", role: "status", "aria-label": "Loading", children: [_jsx(LoadingText, { children: "Loading" }), _jsxs("div", { className: "fs-boot-splash__pulse", children: [iconUrl ? (_jsx("img", { className: "fs-boot-splash__mark", src: iconUrl, alt: "" })) : name ? (_jsx("div", { className: "fs-boot-splash__monogram", "aria-hidden": true, children: Array.from(name.trim())[0]?.toUpperCase() ?? "" })) : (_jsx("div", { className: "fs-boot-splash__dot", "aria-hidden": true })), name ? _jsx("div", { className: "fs-boot-splash__name", children: name }) : null] })] }));
}
