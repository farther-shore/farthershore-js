"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { planRequiresCheckoutActivation } from "../format/plan-transition.js";
import { useBootstrap, useSession } from "../react/index.js";
import { PendingViewCtx } from "../react/mounted-context.js";
import { FsSplash } from "./splash.js";
import { FsBootGate, composeShell, DefaultSplash } from "./root.js";
import { toPublicMessage } from "../errors/index.js";
import { PlansTable } from "./plans-table.js";
import { FsSignIn } from "./sign-in.js";
import { FsIcon, FsLogo, FsFooter } from "./chrome.js";
import { ApiKeysPanel } from "./keys.js";
import { AutoKeyBanner } from "./auto-key-banner.js";
import { UsageCard } from "./usage.js";
import { BillingSummary } from "./billing.js";
import { DocsLegal } from "./docs.js";
import { ArrowIcon } from "./_internal.js";
/* ── Composite ─────────────────────────────────────────────────── */
/**
 * The whole default portal in one tag: a landing page with pricing and
 * sign-in for signed-out visitors, and an account dashboard for signed-in
 * customers. Use the standalone components instead when you want your own
 * layout.
 *
 * It renders inside the same boot gate and shell as `FartherShoreRoot`, so
 * the favicon, splash screen, load-error view, crash boundary and the
 * preview/test environment badge are included. Mount it under a
 * `FartherShoreProvider`. Styling comes from your own CSS.
 *
 * `renderDashboard` replaces the built-in signed-in card stack with your own
 * view, still inside the resolved business and sign-in context.
 *
 * @param props - Optional sign-in connection and dashboard override.
 * @category Layout
 * @example Replace the signed-in dashboard with your own
 * ```tsx
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import {
 *   FartherShoreApp,
 *   UsageCard,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <FartherShoreApp
 *         renderDashboard={(boot) => (
 *           <main>
 *             <h1>{boot.branding.displayName}</h1>
 *             <UsageCard />
 *           </main>
 *         )}
 *       />
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 */
export function FartherShoreApp({ clerk, renderDashboard, }) {
    // The same crash/resolve-error fallback <FartherShoreRoot> uses — the
    // composite has never exposed renderError/renderCrash props, so this is
    // unconditionally the default view (byte-identical to the pre-Task-12
    // behavior).
    const crash = (error) => (_jsx(DefaultSplash, { label: toPublicMessage(error) }));
    // Same single pending view as <FartherShoreRoot>: the branded splash covers
    // resolve AND every managed gate, so the composite never flashes interim
    // copy between the splash and the first app paint.
    return (_jsx(PendingViewCtx.Provider, { value: _jsx(FsSplash, {}), children: _jsx(FsBootGate, { children: (boot) => composeShell(boot, {
                skipAuth: false,
                clerk,
                crash,
                body: _jsx(AppBody, { boot: boot, renderDashboard: renderDashboard }),
            }) }) }));
}
function AppBody({ boot, renderDashboard, }) {
    const session = useSession();
    const authenticated = Boolean(session.data?.authenticated);
    if (!authenticated) {
        return (_jsxs("main", { className: "fs-anim-in", children: [_jsx(FsHeader, {}), _jsx(FsHero, { boot: boot }), _jsx(FsPricing, {}), _jsx(FsSignIn, {}), _jsx(FsBottomCta, { boot: boot }), _jsx(FsFooter, { boot: boot })] }));
    }
    if (renderDashboard)
        return _jsx(_Fragment, { children: renderDashboard(boot) });
    return (_jsx(FsDefaultDashboard, { boot: boot, onSignOut: () => void session.signOut() }));
}
/** The built-in signed-in view: a centered stack of the standalone data
 *  components. Used when no `renderDashboard` is supplied. */
function FsDefaultDashboard({ boot, onSignOut, }) {
    return (_jsxs("main", { className: "fs-anim-in", children: [_jsx(FsHeader, { authenticated: true, onSignOut: onSignOut }), _jsxs("div", { className: "fs-container fs-dashboard", children: [_jsxs("div", { children: [_jsx("h1", { className: "fs-dashboard__title", children: boot.branding.displayName }), _jsx("p", { className: "fs-muted fs-dashboard__sub", children: "Your account" })] }), _jsx(AutoKeyBanner, {}), _jsx(ApiKeysPanel, {}), _jsx(UsageCard, {}), _jsx(BillingSummary, {}), _jsx(DocsLegal, {})] }), _jsx(FsFooter, { boot: boot })] }));
}
/* ── Composite-private sections ────────────────────────────────── */
function FsHeader({ authenticated, onSignOut, }) {
    return (_jsx("header", { className: "fs-header", children: _jsxs("div", { className: "fs-header__inner", children: [_jsxs("span", { className: "fs-brand", children: [_jsx(FsIcon, {}), _jsx(FsLogo, {})] }), _jsxs("nav", { className: "fs-header__nav", children: [!authenticated && (_jsx("a", { href: "#pricing", className: "fs-btn fs-btn--ghost fs-btn--sm", children: "Pricing" })), authenticated ? (_jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", onClick: onSignOut, children: "Sign out" })) : (_jsx("a", { href: "#signin", className: "fs-btn fs-btn--cta fs-btn--sm", children: "Sign in" }))] })] }) }));
}
// White-label hero: a centered single column. Everything business-specific
// comes from the resolved product (displayName / description); there is no
// quickstart artifact because the component cannot assume what the product
// is (an API, a service, anything else).
function FsHero({ boot }) {
    const brand = boot.branding;
    return (_jsxs("section", { className: "fs-hero", children: [_jsx("div", { className: "fs-hero__glow" }), _jsx("div", { className: "fs-hero__grid", children: _jsxs("div", { className: "fs-hero__col", children: [_jsxs("span", { className: "fs-hero__pill", children: [_jsx("span", { className: "fs-dot fs-dot--pulse" }), "Now available"] }), _jsx("h1", { className: "fs-hero__title", children: brand.displayName }), _jsx("p", { className: "fs-hero__sub", children: brand.description || "Create your account to get started." }), _jsxs("div", { className: "fs-hero__actions", children: [_jsxs("a", { href: "#pricing", className: "fs-btn fs-btn--cta", children: ["Get started", _jsx(ArrowIcon, {})] }), _jsx("a", { href: "#pricing", className: "fs-btn fs-btn--outline", children: "View pricing" })] })] }) })] }));
}
/**
 * A ready-made pricing section: a "Pricing" heading and intro above
 * `PlansTable`. The section has `id="pricing"` so `#pricing` links scroll to
 * it.
 *
 * @param props - An optional class name.
 * @category Billing
 * @example Pricing section on a custom landing page
 * ```tsx
 * import { FsPricing } from "@farthershore/farthershore-js/components";
 *
 * export function LandingPage() {
 *   return (
 *     <main>
 *       <h1>Acme Weather API</h1>
 *       <FsPricing className="landing-pricing" />
 *     </main>
 *   );
 * }
 * ```
 */
export function FsPricing({ className, } = {}) {
    const { data: boot } = useBootstrap();
    const hasFreePlan = boot?.plans.some((plan) => !planRequiresCheckoutActivation(plan));
    return (_jsxs("section", { id: "pricing", className: "fs-section fs-section--surface" + (className ? ` ${className}` : ""), children: [_jsxs("div", { className: "fs-section__head", children: [_jsx("p", { className: "fs-eyebrow", children: "Pricing" }), _jsx("h2", { className: "fs-section__title", children: "Choose your plan" }), _jsx("p", { className: "fs-section__sub", children: hasFreePlan
                            ? "Start with a free plan."
                            : "Explore the available plans." })] }), _jsx(PlansTable, {})] }));
}
function FsBottomCta({ boot }) {
    const hasFreePlan = boot.plans.some((plan) => !planRequiresCheckoutActivation(plan));
    return (_jsx("section", { className: "fs-section", children: _jsxs("div", { className: "fs-cta", children: [_jsx("h2", { className: "fs-section__title", children: "Ready to get started?" }), _jsx("p", { className: "fs-section__sub fs-cta__lead", children: hasFreePlan
                        ? "Start with a free plan."
                        : "Choose a plan to get started." }), _jsx("div", { className: "fs-cta__actions", children: _jsxs("a", { href: "#signin", className: "fs-btn fs-btn--cta fs-btn--wide", children: ["Create account", _jsx(ArrowIcon, {})] }) })] }) }));
}
