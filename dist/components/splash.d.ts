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
export declare function FsSplash(): import("react").JSX.Element;
