import type { FartherShoreClient } from "../client.js";
export declare const FartherShoreContext: import("react").Context<FartherShoreClient | null>;
/**
 * The client from context, or null outside a provider — the non-throwing
 * variant.
 *
 * For infrastructure that ENHANCES a hook when a client happens to be in scope
 * but must not impose a provider on it. `useAsync` uses this to subscribe to
 * read-cache invalidation: it is a general-purpose primitive that also runs in
 * bare-hook unit tests and provider-less trees, so throwing there would turn an
 * opt-in refetch into a hard requirement. Prefer `useFartherShore` anywhere the
 * client is genuinely required — a thrown config error beats a silent null.
 */
export declare function useOptionalFartherShore(): FartherShoreClient | null;
