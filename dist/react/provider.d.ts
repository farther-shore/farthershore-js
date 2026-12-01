import { type ReactNode } from "react";
import { type FartherShoreClient, type FartherShoreConfig } from "../index.js";
export { useOptionalFartherShore } from "./client-context.js";
export interface FartherShoreProviderProps {
    /** A pre-built client (preferred — you own its config + lifetime). */
    client?: FartherShoreClient;
    /** Or a config to build one internally. Pass a STABLE object (module-level /
     *  memoized) so the client isn't recreated every render. */
    config?: FartherShoreConfig;
    /** The tree that uses the client. */
    children: ReactNode;
}
/**
 * Provides one Farther Shore client to your React tree. Mount it once at the
 * app root; it also keeps the active workspace in sync, so data refreshes
 * when the customer switches workspace.
 *
 * `<FartherShoreRoot>` already includes it. Use it directly when you only need
 * the data bindings, without managed sign-in or the loading gate. Pass either
 * `client` or `config`; with neither it throws `FartherShoreConfigError`.
 *
 * @param props A client or a config to build one, and your app.
 * @example
 * ```tsx
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function App() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <main>Your app</main>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 * @category Layout
 */
export declare function FartherShoreProvider({ client, config, children, }: FartherShoreProviderProps): import("react").JSX.Element;
/** The client from context. Throws if used outside a provider. */
export declare function useFartherShore(): FartherShoreClient;
