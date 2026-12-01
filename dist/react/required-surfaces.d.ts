import { type ReactNode } from "react";
import { type RequiredSurfaceContext, type RequiredSurfaceReport, type RequiredSurfaceSnapshot, type RequiredSurfaceState } from "../flows/required-surfaces.js";
export type { RequiredSurfaceContext, RequiredSurfaceReport, RequiredSurfaceSnapshot, RequiredSurfaceState, } from "../flows/required-surfaces.js";
/** What applies to the viewer: reported by a component that already knows
 *  (the legal consent gate reads the signed-in customer). */
export interface RequiredSurfaceFacts {
    signedIn: boolean;
    hasSubscription: boolean;
}
/** The development warning for one report, or `null` when there is no gap. */
export declare function formatRequiredSurfaceWarning(report: RequiredSurfaceReport): string | null;
/** How long a page must be stable before its gaps are reported, so a page
 *  that is still mounting its parts is not reported half-built. */
export declare const REQUIRED_SURFACE_WARNING_DELAY_MS = 1000;
export interface RequiredSurfaceRegistryProps {
    children: ReactNode;
    /** Log gaps in a development build. @default true */
    warn?: boolean;
}
/** Collects the required surfaces mounted beneath it. `FartherShoreProvider`
 *  already mounts one; a nested registry is ignored. */
export declare function RequiredSurfaceRegistry({ children, warn, }: RequiredSurfaceRegistryProps): import("react").JSX.Element;
/** Declare that a required surface is mounted (or explicitly opted out).
 *  Pass `null` as the state to register nothing. */
export declare function useRequiredSurface(id: string, state?: RequiredSurfaceState | null): void;
/** Report what applies to the viewer while mounted. Pass `null` while it is
 *  not known yet. */
export declare function useRequiredSurfaceFacts(facts: RequiredSurfaceFacts | null): void;
export interface RequiredSurfaceOptOutProps {
    /** The surfaces you present your own way, such as `cookie-notice-link`. */
    surfaces: readonly string[];
}
/**
 * Say that you show a required surface your own way, so the development
 * report lists it as opted out instead of missing. Renders nothing.
 *
 * @category Docs
 * @example A footer that links the cookie notice from a custom menu
 * ```tsx
 * import { RequiredSurfaceOptOut } from "@farthershore/farthershore-js/react";
 *
 * export function CustomFooter() {
 *   return <RequiredSurfaceOptOut surfaces={["cookie-notice-link"]} />;
 * }
 * ```
 */
export declare function RequiredSurfaceOptOut({ surfaces, }: RequiredSurfaceOptOutProps): import("react").JSX.Element;
/** The surfaces currently registered under the nearest registry. */
export declare function useRequiredSurfaces(): RequiredSurfaceSnapshot;
/** What {@link useRequiredSurfaceReport} returns. */
export interface RequiredSurfaceReports {
    /** This page: a group of surfaces applies once one of them is on it. */
    page: RequiredSurfaceReport;
    /** Everything rendered since the app mounted, against the whole set. */
    site: RequiredSurfaceReport;
}
/**
 * Which required surfaces are missing or opted out, on this page and across
 * everything rendered so far. Whether the account entries apply comes from
 * the signed-in customer when the managed root knows it; pass `context` to
 * decide it yourself.
 *
 * @param context - Overrides for what applies, and extra expected surfaces.
 * @category Docs
 */
export declare function useRequiredSurfaceReport(context?: Omit<RequiredSurfaceContext, "scope">): RequiredSurfaceReports;
/** @internal For /test-utils: every surface seen by the registries mounted
 *  now, and the latest facts any of them was told. */
export declare function _readMountedRequiredSurfaces(): {
    seen: RequiredSurfaceSnapshot;
    current: RequiredSurfaceSnapshot;
    facts: RequiredSurfaceFacts | null;
};
/** @internal Forget which warnings were already logged (tests). */
export declare function _resetRequiredSurfaceWarnings(): void;
