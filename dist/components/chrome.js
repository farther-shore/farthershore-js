"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// Small managed chrome pieces — branding, footer. Self-managed (product data
// from the resolved bootstrap); `className` appends to the root.
import { useContext } from "react";
import { useBootstrap } from "../react/index.js";
import { BootCtx } from "../react/mounted-context.js";
import { cx } from "./_internal.js";
import { Legal } from "./parts/legal.js";
/** The resolved branding, synchronously when a Root already published the
 *  bootstrap (so the brand paints in the SAME frame as the shell around it,
 *  instead of popping in one async tick later), else from the cached read. */
function useBranding() {
    const mounted = useContext(BootCtx);
    const read = useBootstrap();
    return (mounted ?? read.data)?.branding;
}
/**
 * Your business's square icon, from the icon you uploaded to the platform.
 * Until you upload one it renders a brand dot (`.fs-icon--dot`) that your CSS
 * colors. Size either shape by targeting `.fs-icon` / `.fs-icon--dot`.
 *
 * @param props - Optional class name and accessible name.
 * @category Layout
 * @example Brand mark in a portal header
 * ```tsx
 * import { FsIcon, FsLogo } from "@farthershore/farthershore-js/components";
 *
 * export function PortalHeader() {
 *   return (
 *     <header className="portal-header">
 *       <a href="/" className="portal-brand">
 *         <FsIcon />
 *         <FsLogo />
 *       </a>
 *     </header>
 *   );
 * }
 * ```
 */
export function FsIcon({ className, alt = "" } = {}) {
    const brand = useBranding();
    if (!brand)
        return null;
    if (brand.iconUrl) {
        return (_jsx("img", { className: cx("fs-icon", className), src: brand.iconUrl, alt: alt }));
    }
    return (_jsx("span", { className: cx("fs-icon", "fs-icon--dot", className), role: alt ? "img" : undefined, "aria-label": alt || undefined, "aria-hidden": alt ? undefined : true }));
}
/**
 * Your business's wordmark, from the logo you uploaded to the platform.
 * Until you upload one it renders your display name as text
 * (`.fs-logo--text`). Style it by targeting `.fs-logo` / `.fs-logo--text`.
 *
 * @param props - An optional class name.
 * @category Layout
 * @example Wordmark in a sidebar
 * ```tsx
 * import { FsLogo } from "@farthershore/farthershore-js/components";
 *
 * export function SidebarBrand() {
 *   return (
 *     <a href="/dashboard" className="sidebar-brand">
 *       <FsLogo className="sidebar-brand__logo" />
 *     </a>
 *   );
 * }
 * ```
 */
export function FsLogo({ className } = {}) {
    const brand = useBranding();
    if (!brand)
        return null;
    if (brand.logoUrl) {
        return (_jsx("img", { className: cx("fs-logo", className), src: brand.logoUrl, alt: brand.displayName }));
    }
    return (_jsx("span", { className: cx("fs-logo", "fs-logo--text", className), children: brand.displayName }));
}
/**
 * A portal footer with your business name, a docs link, a link to every legal
 * document you published, and a "Powered by Farther Shore" note. Renders
 * nothing until the business has loaded.
 *
 * @param props - Optional business override and class name.
 * @category Layout
 * @example Footer under every portal page
 * ```tsx
 * import type { ReactNode } from "react";
 * import { FsFooter } from "@farthershore/farthershore-js/components";
 *
 * export function PortalLayout({ children }: { children: ReactNode }) {
 *   return (
 *     <>
 *       <main>{children}</main>
 *       <FsFooter />
 *     </>
 *   );
 * }
 * ```
 */
export function FsFooter({ boot: bootOverride, className, } = {}) {
    // Every published legal document gets a link, derived from what the
    // business actually published — a subscriber must always be able to
    // revisit what they agreed to. `<Legal.Footer>` renders nothing until the
    // business has loaded.
    return (_jsx(Legal.Root, { boot: bootOverride, children: _jsx(Legal.Footer, { className: className }) }));
}
