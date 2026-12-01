"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { EnvironmentBanner } from "./parts/environment-banner.js";
import { makeSafe } from "./safe.js";
/** The default arrangement of the `EnvironmentBanner` parts. */
function FsEnvironmentBannerImpl() {
    return _jsx(EnvironmentBanner.Root, {});
}
/**
 * A banner that names the preview or test environment the portal is running
 * in, plus its branch when there is one. It renders nothing in production,
 * and a dismissal lasts for the rest of the browser session.
 *
 * @category Layout
 * @example Banner above a public page
 * ```tsx
 * import type { ReactNode } from "react";
 * import { FsEnvironmentBanner } from "@farthershore/farthershore-js/components";
 *
 * export function PublicLayout({ children }: { children: ReactNode }) {
 *   return (
 *     <>
 *       <FsEnvironmentBanner />
 *       {children}
 *     </>
 *   );
 * }
 * ```
 */
export const FsEnvironmentBanner = makeSafe("Environment banner", FsEnvironmentBannerImpl);
