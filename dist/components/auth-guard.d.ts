import { type ReactNode } from "react";
import type { AuthStrategy } from "../types.js";
/** The guard's resolved decision. `redirecting` carries the target the host
 *  should navigate to; `allowed` reveals the protected subtree; `loading`
 *  holds (no flash) until the auth layer settles; `denied` means the user is
 *  signed in but lacks a required Managed-RBAC permission — render
 *  the fallback, don't redirect. */
export type AuthGuardStatus = "loading" | "allowed" | "redirecting" | "denied";
export interface AuthGuardDecision {
    status: AuthGuardStatus;
    /** Present only when `status === "redirecting"` — where the host should go. */
    redirectTo?: string;
}
export interface AuthGuardInput {
    /** Whether the auth layer has finished initializing. */
    loaded: boolean;
    /** Whether a user is currently signed in. */
    signedIn: boolean;
    /** Whether the gated surface requires authentication. */
    requireAuth: boolean;
    /**
     * Where to send a signed-out user off an auth-required surface (usually
     * your public landing page).
     * @default "/"
     */
    redirectTo?: string;
    /** A permission the surface also requires, such as `reports:read`.
     *  Checked with `hasPermission` after the sign-in check; a signed-in user
     *  without it gets `denied`.
     *
     *  This only hides UI. The gateway enforces permissions on every request,
     *  so a call the user isn't permitted to make is denied regardless of what
     *  the page renders. */
    requirePermission?: string;
    /** The permission check (normally the managed auth layer's
     *  `hasPermission`). Required
     *  for `requirePermission` to have any effect; returns false while the
     *  server-resolved permissions are still loading, so the guard denies
     *  first and reveals once they arrive. */
    hasPermission?: (key: string) => boolean;
}
/**
 * Decides whether a page should render, wait, redirect, or show a denied
 * state, from the sign-in state you pass in. It is a plain function with no
 * React or router dependency, so you can use it in your own router or tests.
 * `RequireAuth` uses the same decision.
 *
 * While sign-in is still loading the result is `loading`. A public surface
 * (`requireAuth: false`) is always `allowed`. An auth-required surface is
 * `allowed` for a signed-in user and `redirecting` for a signed-out one. A
 * signed-in user without `requirePermission` gets `denied`, with no
 * redirect.
 *
 * @param input - The current sign-in state and what the surface requires.
 * @returns The decision. `redirectTo` is set only when `status` is
 *   `redirecting` (defaults to `"/"`).
 * @category Auth
 * @example Decide in a custom router
 * ```tsx
 * import { planAuthGuard } from "@farthershore/farthershore-js/components";
 *
 * declare const session: { loaded: boolean; signedIn: boolean };
 * declare function navigate(to: string): void;
 *
 * const decision = planAuthGuard({
 *   loaded: session.loaded,
 *   signedIn: session.signedIn,
 *   requireAuth: true,
 *   redirectTo: "/",
 * });
 * if (decision.status === "redirecting" && decision.redirectTo) {
 *   navigate(decision.redirectTo);
 * }
 * ```
 */
export declare function planAuthGuard(input: AuthGuardInput): AuthGuardDecision;
export interface UseAuthGuardOptions {
    /** Whether the current surface requires authentication. */
    requireAuth: boolean;
    /** Where to send a signed-out user. Defaults to "/". */
    redirectTo?: string;
    /** A Managed-RBAC permission the surface additionally requires.
     *  Checked via the managed auth layer's `hasPermission` — a signed-in user
     *  lacking it resolves `denied` (fallback, no redirect). UX only; the gateway
     *  `permission` constraint is the security boundary. */
    requirePermission?: string;
    /** sessionStorage key under which the current location is stashed before a
     *  redirect, so the host can restore the deep link after sign-in. When set
     *  (and in a browser), the guard writes `location.pathname + search` on a
     *  `redirecting` decision. Defaults to "fs-return-to"; pass null to disable. */
    returnToKey?: string | null;
}
/**
 * React binding over {@link planAuthGuard}: reads the managed auth state
 * (`useFsAuth`) and returns the decision. PURE — it does NOT navigate (the host
 * owns routing); it only (optionally, as a side effect) stashes the return-to
 * deep link in sessionStorage on a redirecting decision so the host can restore
 * it after sign-in. Must be used under `<FartherShoreRoot>` / `<FsAuthProvider>`.
 */
export declare function useAuthGuard(opts: UseAuthGuardOptions): AuthGuardDecision;
/**
 * Returns the app route to send a visitor to for sign-in. Sign-in is never an
 * app route: hosted sign-in handles its own redirect, and test-persona
 * sessions are opened from the CLI. Render `FsSignIn` or `FsSignInButton`
 * instead of navigating.
 *
 * @param strategy - The environment's sign-in strategy.
 * @returns Always `null`.
 * @category Auth
 */
export declare function resolveSignInDestination(strategy: AuthStrategy): string | null;
export interface RequireAuthProps {
    /** The protected content, rendered only once the user is allowed in. */
    children?: ReactNode;
    /** Rendered while loading, while redirecting (signed-out), or when a
     *  `requirePermission` check denies. Defaults to an empty `aria-busy`
     *  placeholder, so screen readers announce the pending state and protected
     *  content never flashes. */
    fallback?: ReactNode;
    /** A permission the content also requires, such as `reports:read`. A
     *  signed-in user without it gets the `fallback` (no redirect). The sign-in
     *  check still runs first. This only hides UI; the gateway enforces
     *  permissions on every request. */
    requirePermission?: string;
    /**
     * Where a signed-out user should go. Passed to `onRedirect`;
     * `RequireAuth` itself never navigates.
     * @default "/"
     */
    redirectTo?: string;
    /** Fired with the redirect target when the guard decides to redirect — the
     *  host's navigation function (router push). Optional: when omitted the
     *  component just renders the fallback. */
    onRedirect?: (redirectTo: string) => void;
}
/**
 * Renders its children only for a signed-in user (who also holds
 * `requirePermission`, when set). Otherwise it renders `fallback`, and for a
 * signed-out user it calls `onRedirect` so your router can navigate.
 *
 * While sign-in loads it shows the fallback, so protected content never
 * flashes. A signed-in user without the permission sees the fallback with no
 * redirect. On a redirect it also saves the current path and query in
 * session storage under `fs-return-to`, so you can return the user there
 * after sign-in. Mount it under `FartherShoreRoot`.
 *
 * @param props - The protected content, fallback, permission and redirect
 *   handling.
 * @category Auth
 * @example Protect the dashboard routes
 * ```tsx
 * import type { ReactNode } from "react";
 * import { RequireAuth } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 *
 * export function DashboardGuard({ children }: { children: ReactNode }) {
 *   return (
 *     <RequireAuth redirectTo="/" onRedirect={navigate}>
 *       {children}
 *     </RequireAuth>
 *   );
 * }
 * ```
 */
export declare function RequireAuth({ children, fallback, requirePermission, redirectTo, onRedirect, }: RequireAuthProps): import("react").JSX.Element;
