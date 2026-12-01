"use client";
// The client React context, split out as a LEAF module.
//
// `provider.tsx` sits inside an import cycle (provider → organization-context →
// hooks → provider). Anything that needs only the context — not the provider
// component — imports it from here instead, so a low-level primitive like
// `useAsync` can read the client without being pulled into that cycle.
//
// Keep this module dependency-free beyond React and the client TYPE.
import { createContext, useContext } from "react";
export const FartherShoreContext = createContext(null);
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
export function useOptionalFartherShore() {
    return useContext(FartherShoreContext);
}
