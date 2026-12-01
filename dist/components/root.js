"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// <FartherShoreRoot> — the batteries-included mount point. One wrapper gives a
// host app everything self-managed:
//
//   const fs = createFartherShoreClient();
//   <FartherShoreRoot client={fs}>
//     <YourApp/>            // useFsAuth(), useBoot(), data components — all live
//   </FartherShoreRoot>
//
// It owns: the client provider, the bootstrap gate (one cached resolve round-
// trip, splash + error states), the plain `.fs-app` wrapper the host's CSS
// targets, and the auth layer (hosted sign-in or persona — picked from the
// environment's auth strategy automatically). No host glue. On a portal the
// platform serves, that auth layer always mounts: login is the platform's, so
// `skipAuth` and the `clerk` override are ignored there. Styling — theme
// switching included — is entirely the host's CSS concern; the SDK neither
// ships nor edits CSS.
import { useEffect, useRef } from "react";
// The boot context lives in /react so `useBoot` ships as a data binding rather
// than from the UI subpath; this module still PUBLISHES through it.
import { BootCtx, DeferWorkspaceReadCtx, PendingViewCtx, useBoot, } from "../react/mounted-context.js";
export { useBoot };
import { FartherShoreProvider, useBootstrap, useFartherShore, } from "../react/index.js";
import { FsAppShell } from "./app-shell.js";
import { FsAuthProvider } from "./auth.js";
import { FsSplash } from "./splash.js";
import { applyBusinessFavicon } from "./favicon.js";
import { FsEnvBadge } from "./env-badge.js";
import { PaymentRequiredGate } from "./payment-required-gate.js";
import { FsErrorBoundary } from "./error-boundary.js";
import { LegalConsentGate } from "./legal-consent-gate.js";
import { CustomerReadinessGate } from "./customer-readiness-gate.js";
import { toPublicMessage, FartherShorePortalAuthorityChangedError, } from "../errors/index.js";
import { FS_PUBLIC_ERROR_COPY } from "../errors/public-copy.js";
import { isPlatformServedPortal } from "../config.js";
// The resolved Bootstrap, provided by the Root's gate once resolve succeeds —
// a single source of truth (NOT a second async read, whose state would start
// null on a consumer's first render even with the client's promise memoized).
/** The resolved Bootstrap. Children of `<FartherShoreRoot>` render only after
 *  resolve succeeds, so this never suspends or returns null. */
/** The default crash/resolve-error view (INTERNAL — root.js-only; not part of
 *  the public package index). Exported so {@link FartherShoreApp} can
 *  replicate the exact same `crash` fallback {@link FartherShoreRoot} uses. */
export function DefaultSplash({ label }) {
    return _jsx("div", { className: "fs-app fs-splash", children: label });
}
/** Point the document favicon at the product's square mark. The edge already
 *  injects the link server-side for crawlers / pre-JS paint (site-shell
 *  inject-meta); this keeps the tab icon right on hosts without the edge
 *  injection and after client-side brand changes. The icon is
 *  platform-managed product data: products with no uploaded icon yet get a
 *  generated default (their initial, colored by the HOST CSS's
 *  --fs-color-brand — see favicon.ts) instead of the browser's blank
 *  default. */
function useBusinessFavicon(boot) {
    useEffect(() => {
        if (!boot || typeof document === "undefined")
            return;
        applyBusinessFavicon(document, {
            iconUrl: boot.branding.iconUrl,
            name: boot.branding.displayName,
        });
    }, [boot]);
}
/**
 * Loads your business once and renders its children only after it has
 * loaded, showing a splash meanwhile and an error view if loading fails. Use
 * it when you compose your own shell; {@link FartherShoreRoot} already
 * includes it, along with sign-in and the app wrapper.
 *
 * It also points the page favicon at your business icon. It does not mount
 * sign-in, error boundaries, or the test-mode badge, and it needs a
 * `<FartherShoreProvider>` above it.
 *
 * @param props The gate's options and children.
 * @example
 * ```tsx
 * import { FsBootGate } from "@farthershore/farthershore-js/components";
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function CustomShell() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <FsBootGate splash={<p>Loading…</p>}>
 *         {(boot) => <h1>{boot.branding.displayName}</h1>}
 *       </FsBootGate>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 * @category Layout
 */
export function FsBootGate({ splash, renderError, children, }) {
    const client = useFartherShore();
    const boot = useBootstrap();
    // LAST-GOOD boot (the gate's load-bearing invariant): once resolve has
    // succeeded ONCE for the same client, a transient refetch never unmounts
    // the app. A background
    // refetch flips `isLoading` back on (and, if it fails — a transient 429 —
    // nulls `data`), and gating on the LIVE read made every refetch swap the
    // whole subtree for the splash and back: children unmount → ClerkProvider
    // tears down → remount re-runs the auth bridge → whose render re-installs
    // the token source → which used to wake the boot read again — the
    // 2026-07-29 stage portal storm (a blank portal churning ~1800 clerk-js
    // script tags while exhausting the per-IP rate budget). Resolve data is
    // catalog-shaped and changes rarely; rendering the previous snapshot for
    // the duration of a refetch is strictly better than unmounting the app.
    const lastGoodRef = useRef({
        client,
        boot: null,
    });
    // A replacement client has no retained catalog or authority from its
    // predecessor, even before the new bootstrap effect starts.
    if (lastGoodRef.current.client !== client) {
        lastGoodRef.current = { client, boot: null };
    }
    const authorityChanged = boot.error instanceof FartherShorePortalAuthorityChangedError;
    if (authorityChanged)
        lastGoodRef.current.boot = null;
    else if (boot.data)
        lastGoodRef.current.boot = boot.data;
    const effective = authorityChanged
        ? null
        : (boot.data ?? lastGoodRef.current.boot);
    useBusinessFavicon(effective);
    // Branded mark splash — FIRST resolve only (no last-good yet). Visually
    // identical to the template's inline pre-JS splash, so resolve-in-flight
    // looks like one continuous boot.
    if (!effective && boot.isLoading && !authorityChanged)
        return _jsx(_Fragment, { children: splash ?? _jsx(FsSplash, {}) });
    if (!effective) {
        const err = boot.error ?? new Error("Portal unavailable");
        const retry = authorityChanged
            ? () => window.location.reload()
            : boot.refetch;
        return (_jsx(_Fragment, { children: renderError ? (renderError(err, retry)) : (_jsxs(_Fragment, { children: [_jsx(DefaultSplash, { label: toPublicMessage(err, FS_PUBLIC_ERROR_COPY.portalUnavailable) }), authorityChanged && (_jsx("button", { type: "button", className: "fs-btn", onClick: retry, children: "Reload page" }))] })) }));
    }
    const data = effective;
    const body = typeof children === "function" ? children(data) : children;
    // The payment gate is NOT mounted here. It reads `/me/subscription`, which is
    // authenticated, so it has to sit BELOW `FsAuthProvider` — from here it wraps
    // the whole shell including auth, and while it withholds render the Clerk
    // bridge never mounts, never installs a token, and the gate's own read 401s
    // forever. `composeShell` mounts it inside the auth provider instead.
    return _jsx(BootCtx.Provider, { value: data, children: body });
}
/**
 * Composes the `.fs-app` shell + managed-auth + render-error boundary + env
 * badge layers around a body (INTERNAL — not part of the public package
 * index; {@link FartherShoreRoot} and {@link FartherShoreApp} both call it
 * directly from `root.js`). `boot` is the resolved {@link Bootstrap} (or
 * `null` for `skipBootGate`, where there is no resolve data yet).
 */
export function composeShell(boot, { skipAppShell, skipAuth, clerk, envBadge, crash, body, }) {
    // Login is always the platform's on a portal the platform serves: the
    // managed sign-in layer mounts there whatever `skipAuth` says. Off-platform
    // (local development, tests) `skipAuth` still omits it.
    const authSkipped = skipAuth === true && !isPlatformServedPortal();
    // `environment` is null on hosts with no env record (defensive: the hosted
    // strategy, the platform default). With no boot at all (`skipBootGate`)
    // FsAuthProvider resolves the strategy itself.
    const strategy = boot
        ? (boot.environment?.authStrategy ?? "hosted")
        : undefined;
    // Auto-mount the preview/test badge unless explicitly opted out. FsEnvBadge
    // itself returns null on a production env, so this is a no-op there.
    const showEnvBadge = envBadge !== false && boot != null;
    // The payment gate wraps the app, not a corner of it: when a failed payment
    // has cut access the edge is already refusing every call, so rendering the
    // app would show a UI whose every action fails silently. Mounted here so a
    // host never has to know it exists — and, critically, INSIDE
    // `FsAuthProvider` below, because its `/me/subscription` read is
    // authenticated. Above the provider it would starve the very token it needs.
    // Only with boot data, same condition as `LegalConsentGate` below. Under
    // `skipBootGate` the host has explicitly asked to render with no gating
    // round-trip, and a gate that withholds paint until an authenticated read
    // settles is exactly the gating that flag opts out of.
    // The Root's pending view is for ITS holds only (above). Inside the app, a
    // managed component a host mounts in a page (an <OnboardingView/>, a payment
    // gate around a panel) must hold with its own inline skeleton, not paint
    // the whole-app splash inside a page.
    const appBody = (_jsx(PendingViewCtx.Provider, { value: undefined, children: body }));
    const ready = boot && !authSkipped ? (_jsx(CustomerReadinessGate, { signedOut: appBody, children: appBody })) : (appBody);
    // Payment recovery must be outside customer readiness. A suspended
    // subscriber is intentionally not gateway-entitled, but it still needs the
    // billing-portal recovery surface; putting readiness outside this gate
    // misclassified suspension as onboarding and stranded the customer on the
    // plan picker.
    const gated = boot ? (_jsx(PaymentRequiredGate, { children: ready })) : (ready);
    let tree = (_jsxs(_Fragment, { children: [_jsx(FsErrorBoundary, { renderError: crash, children: gated }), showEnvBadge && boot ? _jsx(FsEnvBadge, { env: boot.environment }) : null] }));
    if (!authSkipped) {
        tree = (_jsxs(FsAuthProvider, { strategy: strategy, clerk: clerk, children: [tree, boot ? _jsx(LegalConsentGate, {}) : null] }));
    }
    if (!skipAppShell) {
        tree = _jsx(FsAppShell, { children: tree });
    }
    return tree;
}
/**
 * The one wrapper your portal needs: it loads your business, mounts sign-in,
 * and renders your app once both are ready. Every component and data binding
 * in the SDK works anywhere below it with no further setup.
 *
 * While loading it shows `splash`; if loading fails it shows `renderError`. It
 * also finishes account setup for a signed-in customer, catches render
 * crashes, shows the payment-recovery screen when a failed payment has cut
 * access, asks the customer to accept any required legal documents, and shows
 * a "Test mode" badge on test environments. On a portal the platform serves,
 * sign-in always mounts and always uses the platform's connection, so
 * `skipAuth` and `clerk` are ignored there. The SDK ships no CSS: style the
 * `.fs-*` class names it renders.
 *
 * @param props The root's options and your app.
 * @example
 * ```tsx
 * import { FartherShoreRoot } from "@farthershore/farthershore-js/components";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreRoot client={client} splash={<div className="app-boot" />}>
 *       <main>Your portal pages</main>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 * @category Layout
 */
export function FartherShoreRoot({ client, clerk, splash, renderError, renderCrash, envBadge, skipAppShell, skipAuth, skipBootGate, children, }) {
    const body = children;
    // A render throw anywhere in the gated subtree is caught here and shown as a
    // crash view instead of a blank page; `renderCrash` falls back to the same
    // message view `renderError` uses for a resolve failure.
    const crash = (error, reset) => renderCrash ? (renderCrash(error, reset)) : renderError ? (renderError(error, reset)) : (_jsx(DefaultSplash, { label: toPublicMessage(error) }));
    // One pending view for every pre-app hold (see the `splash` prop). It is
    // published ABOVE the provider so the organization reconcile — which holds
    // the whole tree for one render — shows it too instead of a blank frame.
    const pendingView = splash ?? _jsx(FsSplash, {});
    // With managed auth and the boot gate, the readiness gate issues the first
    // workspace-list read once a signed-in identity is known; the organization
    // provider must not send one before auth is known.
    // Hosted portals keep managed auth even when a builder asks to skip it;
    // their workspace read must still wait for that auth layer to settle.
    const authSkipped = skipAuth === true && !isPlatformServedPortal();
    const deferWorkspaceRead = !authSkipped && !skipBootGate;
    return (_jsx(PendingViewCtx.Provider, { value: pendingView, children: _jsx(DeferWorkspaceReadCtx.Provider, { value: deferWorkspaceRead, children: _jsx(FartherShoreProvider, { client: client, children: skipBootGate ? (composeShell(null, {
                    skipAppShell,
                    skipAuth,
                    clerk,
                    envBadge,
                    crash,
                    body,
                })) : (_jsx(FsBootGate, { splash: pendingView, renderError: renderError, children: (boot) => composeShell(boot, {
                        skipAppShell,
                        skipAuth,
                        clerk,
                        envBadge,
                        crash,
                        body,
                    }) })) }) }) }));
}
