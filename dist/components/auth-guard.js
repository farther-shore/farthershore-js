"use client";
import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
// W6.2 — managed auth-gated routing. The most-copied glue from
// apps/dev-portal-template/src/app.tsx, lifted into the SDK so a host app never
// re-writes "signed-out → bounce to sign-in, signed-in → render". Router-
// agnostic by design: the decision is PURE (`planAuthGuard` / `useAuthGuard`)
// and the HOST performs the navigation — the SDK never imports a router.
//
// SDK-only: no platform/contracts dependency.
import { useEffect } from "react";
import { useFsAuth } from "./auth.js";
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
export function planAuthGuard(input) {
    if (!input.loaded)
        return { status: "loading" };
    if (!input.requireAuth)
        return { status: "allowed" };
    if (!input.signedIn) {
        return { status: "redirecting", redirectTo: input.redirectTo ?? "/" };
    }
    if (input.requirePermission !== undefined &&
        !(input.hasPermission?.(input.requirePermission) ?? false)) {
        return { status: "denied" };
    }
    return { status: "allowed" };
}
const DEFAULT_RETURN_TO_KEY = "fs-return-to";
/**
 * React binding over {@link planAuthGuard}: reads the managed auth state
 * (`useFsAuth`) and returns the decision. PURE — it does NOT navigate (the host
 * owns routing); it only (optionally, as a side effect) stashes the return-to
 * deep link in sessionStorage on a redirecting decision so the host can restore
 * it after sign-in. Must be used under `<FartherShoreRoot>` / `<FsAuthProvider>`.
 */
export function useAuthGuard(opts) {
    const auth = useFsAuth();
    const decision = planAuthGuard({
        loaded: auth.loaded,
        signedIn: auth.signedIn,
        requireAuth: opts.requireAuth,
        redirectTo: opts.redirectTo,
        requirePermission: opts.requirePermission,
        hasPermission: auth.hasPermission,
    });
    const returnToKey = opts.returnToKey === undefined ? DEFAULT_RETURN_TO_KEY : opts.returnToKey;
    useEffect(() => {
        if (decision.status !== "redirecting")
            return;
        if (!returnToKey)
            return;
        if (typeof window === "undefined")
            return;
        try {
            window.sessionStorage.setItem(returnToKey, window.location.pathname + window.location.search);
        }
        catch {
            /* storage unavailable — best-effort deep-link restore */
        }
    }, [decision.status, returnToKey]);
    return decision;
}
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
export function resolveSignInDestination(strategy) {
    void strategy;
    return null;
}
/** A pending placeholder — visually empty (no layout box) but aria-busy so
 *  screen readers announce the pending auth state instead of a content pop-in. */
function AuthPending() {
    return (_jsx("span", { "aria-busy": "true", "aria-live": "polite", style: { display: "contents" } }));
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
export function RequireAuth({ children, fallback, requirePermission, redirectTo, onRedirect, }) {
    const decision = useAuthGuard({
        requireAuth: true,
        redirectTo,
        requirePermission,
    });
    useEffect(() => {
        if (decision.status === "redirecting" && decision.redirectTo) {
            onRedirect?.(decision.redirectTo);
        }
    }, [decision.status, decision.redirectTo, onRedirect]);
    if (decision.status === "allowed")
        return _jsx(_Fragment, { children: children });
    // loading, redirecting, OR permission-denied → the fallback (default:
    // aria-busy placeholder).
    return _jsx(_Fragment, { children: fallback ?? _jsx(AuthPending, {}) });
}
