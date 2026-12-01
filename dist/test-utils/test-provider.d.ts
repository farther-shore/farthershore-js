import type { ReactNode } from "react";
import type { FartherShoreClient } from "../client.js";
export interface FartherShoreTestProviderProps {
    /** A mock or real client — typically {@link createMockFartherShoreClient}'s
     *  return value. */
    client: FartherShoreClient;
    /** The component tree under test. */
    children: ReactNode;
}
/**
 * Mounts a component tree under a Farther Shore client in your tests. Use it
 * as the `wrapper` when rendering components that only need the client from
 * React context, such as an API-key list.
 *
 * It mounts the client context only, not the managed auth layer. Auth-aware
 * components (`SignedIn`, `SignedOut`, `FsSignInButton`, `FsSignOutButton`
 * and the like) also read the auth context that `<FartherShoreRoot>` mounts
 * through `<FsAuthProvider>`, and throw a `FartherShoreConfigError` without it.
 *
 * Pair it with `createMockFartherShoreClient()` so every read returns empty
 * data unless you override it.
 *
 * @param props The client to provide and the tree under test.
 * @example
 * ```tsx
 * import type { ReactNode } from "react";
 * import { render } from "@testing-library/react";
 * import { ApiKeysPanel } from "@farthershore/farthershore-js/components";
 * import {
 *   createMockFartherShoreClient,
 *   FartherShoreTestProvider,
 * } from "@farthershore/farthershore-js/test-utils";
 *
 * const client = createMockFartherShoreClient();
 *
 * render(<ApiKeysPanel />, {
 *   wrapper: ({ children }: { children: ReactNode }) => (
 *     <FartherShoreTestProvider client={client}>{children}</FartherShoreTestProvider>
 *   ),
 * });
 * ```
 * @category Layout
 */
export declare function FartherShoreTestProvider({ client, children, }: FartherShoreTestProviderProps): import("react").JSX.Element;
