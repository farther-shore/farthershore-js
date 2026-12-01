"use client";
import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
// FsSignIn — the managed login surface. Strategy-aware and self-managed:
//  - test-personas envs: CLI guidance. The platform site shell establishes the
//    HttpOnly browser session before the application loads.
//  - hosted envs: hosted sign-in CTAs (portals authenticate on the platform's
//    primary domain; the session propagates back here automatically).
// Drop it anywhere under <FartherShoreRoot>.
import { useEffect } from "react";
import { useBootstrap } from "../react/index.js";
import { FsSignInButton, useOptionalFsAuth } from "./auth.js";
import { cx } from "./_internal.js";
import { FsSkeletonGroup } from "./skeleton.js";
/**
 * The sign-in section for your portal, titled with your business name. On a
 * standard environment it shows a "Sign in / Create account" button that
 * opens the hosted sign-in page; on a test-persona environment it explains
 * how to open a persona session from the CLI.
 *
 * Once the visitor is signed in it says so. Render it under
 * {@link FartherShoreRoot}; elsewhere it tells the visitor sign-in is
 * unavailable on that page.
 *
 * @param props Optional class name.
 * @example
 * ```tsx
 * import { FsSignIn } from "@farthershore/farthershore-js/components";
 *
 * export function SignInPage() {
 *   return <FsSignIn className="signin-page" />;
 * }
 * ```
 * @category Auth
 */
export function FsSignIn({ className } = {}) {
    const boot = useBootstrap();
    // The mounted sign-in layer decides the strategy (on a served portal, from
    // the platform); the resolve read is only the fallback outside it.
    const auth = useOptionalFsAuth();
    const authStrategy = auth?.strategy ?? boot.data?.environment?.authStrategy ?? "hosted";
    return (_jsx("section", { id: "signin", className: cx("fs-section", className), children: _jsxs("div", { className: "fs-signin", children: [_jsxs("h2", { className: "fs-signin__title", children: ["Sign in to ", boot.data?.branding.displayName ?? "your account"] }), authStrategy === "hosted" ? (_jsx(HostedSignInBody, {})) : (_jsxs("p", { className: "fs-muted fs-form-hint", children: ["Test-persona browser sessions are opened from an authenticated terminal. Run", " ", _jsx("code", { className: "fs-code-inline", children: "farthershore personas login <business> <persona-id> --env <environment>" }), ". The CLI opens this portal with a secure server-owned session."] }))] }) }));
}
/** The hosted-mode body: a hosted-sign-in CTA. Outside the managed auth layer
 *  (no `<FartherShoreRoot>` above it) a visitor is told plainly that sign-in
 *  is unavailable here; the developer hint goes to the console. */
function HostedSignInBody() {
    const auth = useOptionalFsAuth();
    useEffect(() => {
        if (!auth) {
            console.warn("[farthershore] <FsSignIn> rendered outside the managed sign-in layer — render it under <FartherShoreRoot>.");
        }
    }, [auth]);
    if (!auth) {
        return (_jsx("p", { className: "fs-muted fs-form-hint", children: "Sign-in isn't available on this page." }));
    }
    if (!auth.loaded) {
        return _jsx(FsSkeletonGroup, { lines: 2 });
    }
    if (auth.signedIn) {
        return _jsx("p", { className: "fs-muted fs-form-note", children: "You're signed in." });
    }
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: "fs-muted fs-form-hint", children: "Sign in or create an account to get your API key and start building." }), _jsx("div", { className: "fs-signin__form", children: _jsx(FsSignInButton, { className: "fs-btn fs-btn--cta fs-btn--block", children: "Sign in / Create account" }) })] }));
}
