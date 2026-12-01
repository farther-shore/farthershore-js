import type { Bootstrap } from "../types.js";
export interface FsIconProps {
    /** Appended to the icon root. */
    className?: string;
    /**
     * Accessible name for icon-only placements (a collapsed sidebar, an avatar
     * spot). Leave empty when the icon sits next to a visible product name.
     * @default ""
     */
    alt?: string;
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
export declare function FsIcon({ className, alt }?: FsIconProps): import("react").JSX.Element | null;
export interface FsLogoProps {
    /** Appended to the logo root. */
    className?: string;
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
export declare function FsLogo({ className }?: FsLogoProps): import("react").JSX.Element | null;
export interface FsFooterProps {
    /** Use this resolved business instead of the one the SDK loaded. */
    boot?: Bootstrap;
    /** Appended to the footer root. */
    className?: string;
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
export declare function FsFooter({ boot: bootOverride, className, }?: FsFooterProps): import("react").JSX.Element;
