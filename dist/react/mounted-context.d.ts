import { type ReactNode } from "react";
import type { Bootstrap } from "../types.js";
import type { FsAuth } from "./mounted-types.js";
/**
 * The React context that holds your loaded business data. `<FartherShoreRoot>`
 * provides it for you; provide it yourself only when you render with
 * `skipBootGate` and load the business on your own, or in tests.
 *
 * @param props `value` is the loaded business data, or `null` before it has
 *   loaded; `children` is the tree that reads it.
 * @example
 * ```tsx
 * import type { ReactNode } from "react";
 * import { BootCtx } from "@farthershore/farthershore-js/react";
 * import type { Bootstrap } from "@farthershore/farthershore-js";
 *
 * declare const boot: Bootstrap;
 *
 * export function WithBusiness({ children }: { children: ReactNode }) {
 *   return <BootCtx.Provider value={boot}>{children}</BootCtx.Provider>;
 * }
 * ```
 * @category Layout
 */
export declare const BootCtx: import("react").Context<Bootstrap | null>;
/**
 * The React context that holds the signed-in member's auth state.
 * `<FartherShoreRoot>` provides it for you; provide it yourself only to supply
 * a fixed auth state, for example in tests.
 *
 * @param props `value` is the auth state, or `null` outside sign-in;
 *   `children` is the tree that reads it.
 * @example
 * ```tsx
 * import type { ReactNode } from "react";
 * import { AuthCtx, type FsAuth } from "@farthershore/farthershore-js/react";
 *
 * declare const signedInMember: FsAuth;
 *
 * export function AsMember({ children }: { children: ReactNode }) {
 *   return <AuthCtx.Provider value={signedInMember}>{children}</AuthCtx.Provider>;
 * }
 * ```
 * @category Auth
 */
export declare const AuthCtx: import("react").Context<FsAuth | null>;
/**
 * The ONE view every managed pre-app hold renders (INTERNAL — not exported
 * from the package index). `<FartherShoreRoot>` publishes its `splash` here,
 * so the resolve gate, the organization reconcile, the payment gate, the
 * readiness gate and onboarding's first read all show the same node instead
 * of each painting its own interim copy. Undefined outside a Root: a gate
 * mounted standalone falls back to its own inline skeleton.
 */
export declare const PendingViewCtx: import("react").Context<ReactNode>;
/**
 * INTERNAL: true when a managed readiness gate below will issue the FIRST
 * workspace-list read once a signed-in identity is known. Published by
 * `<FartherShoreRoot>` (with managed auth). The organization provider then
 * defers its own initial read instead of sending one before auth is known —
 * an uncredentialed read that can only fail and that the gate repeats anyway.
 * False (the default) everywhere else: a bare provider reads on mount.
 */
export declare const DeferWorkspaceReadCtx: import("react").Context<boolean>;
/** The Root's pending view, or undefined when no Root published one. */
export declare function usePendingView(): ReactNode | undefined;
/** The resolved Bootstrap. Children of `<FartherShoreRoot>` render only after
 *  resolve succeeds, so this never suspends or returns null. */
export declare function useBoot(): Bootstrap;
export declare function useFsAuth(): FsAuth;
/** Like {@link useFsAuth} but null outside the managed auth layer — lets
 *  components degrade instead of throwing when mounted without a Root. */
export declare function useOptionalFsAuth(): FsAuth | null;
