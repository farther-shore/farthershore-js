import type { ReactNode } from "react";
/**
 * A plain `.fs-app` wrapper for your portal content. It adds no state, styles
 * or attributes; it only gives your stylesheet a root class to target.
 * `FartherShoreRoot` already renders one unless you pass `skipAppShell`.
 *
 * @param props - The content to wrap.
 * @category Layout
 * @example Wrap your own layout when the root skips its shell
 * ```tsx
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import {
 *   FartherShoreRoot,
 *   FsAppShell,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreRoot client={client} skipAppShell>
 *       <FsAppShell>
 *         <main>Your pages</main>
 *       </FsAppShell>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 */
export declare function FsAppShell({ children, }: {
    /** The portal content to render inside the `.fs-app` wrapper. */
    children: ReactNode;
}): import("react").JSX.Element;
