/** The default arrangement of the `EnvironmentBanner` parts. */
declare function FsEnvironmentBannerImpl(): import("react").JSX.Element;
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
export declare const FsEnvironmentBanner: typeof FsEnvironmentBannerImpl;
export {};
