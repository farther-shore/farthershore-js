"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useContext, useMemo } from "react";
import { createFartherShoreClient, FartherShoreConfigError, } from "../index.js";
import { FartherShoreContext } from "./client-context.js";
import { OrganizationProvider } from "./organization-context.js";
import { RequiredSurfaceRegistry } from "./required-surfaces.js";
export { useOptionalFartherShore } from "./client-context.js";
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
export function FartherShoreProvider({ client, config, children, }) {
    const value = useMemo(() => {
        if (client)
            return client;
        if (!config) {
            throw new FartherShoreConfigError("FartherShoreProvider requires a `client` or `config`.");
        }
        return createFartherShoreClient(config);
    }, [client, config]);
    return (_jsx(FartherShoreContext.Provider, { value: value, children: _jsx(OrganizationProvider, { children: _jsx(RequiredSurfaceRegistry, { children: children }) }) }));
}
/** The client from context. Throws if used outside a provider. */
export function useFartherShore() {
    const client = useContext(FartherShoreContext);
    if (!client) {
        throw new FartherShoreConfigError("useFartherShore must be used within <FartherShoreProvider>.");
    }
    return client;
}
