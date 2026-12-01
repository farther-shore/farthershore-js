import { jsx as _jsx } from "react/jsx-runtime";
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
export function FsAppShell({ children, }) {
    return _jsx("div", { className: "fs-app", children: children });
}
