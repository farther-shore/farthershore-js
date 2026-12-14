"use client";
import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { reconcileOrganizationIdentity } from "../organization.js";
// Managed auth — the SDK owns the whole sign-in story so a host app never
// writes auth glue. `<FartherShoreRoot>` mounts <FsAuthProvider> with the
// environment's strategy (from bootstrap):
//
//  - "hosted": lazily loads the hosted sign-in client (`@clerk/clerk-react`, a
//    regular dependency — the dynamic import keeps persona portals from paying
//    for it), mounts its provider in satellite mode (one shared instance serves
//    every product host; sign-in happens on the platform's primary domain),
//    and installs its `getToken` as the client's per-request token source.
//    Nothing else to wire. The cross-domain handshake is managed by the
//    satellite boot planner (satellite-boot.ts): public visits never redirect,
//    `#fs-sso`-hinted visits (platform "Open portal" links) handshake with the
//    primary before the client even loads.
//  - "test-personas": a server-owned HttpOnly browser session established by
//    `farthershore personas login` through the platform site shell.
//
// On a portal the platform serves (`isPlatformServedPortal`), login is always
// the platform's: the layer mounts whatever `skipAuth` says (root.tsx), takes
// its strategy from the platform's resolve data, uses only the injected
// sign-in connection, and never enters mock mode. FsAuthProvider also carries
// the sign-in layer's build stamp, which publishing requires in the built
// portal (apps/build-runner/frontend-sign-in-check.mjs).
//
// Consumers read ONE surface: `useFsAuth()` → { strategy, loaded, signedIn,
// signIn(), signOut(), user }. `<FsUserButton/>` renders the right control for
// the strategy (Clerk's avatar menu, or nothing in persona mode — persona
// chrome is host-specific).
import { createContext, useCallback, useContext, useDebugValue, useEffect, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { AuthCtx, BootCtx, useFsAuth, useOptionalFsAuth, } from "../react/mounted-context.js";
export { useFsAuth, useOptionalFsAuth };
import { isPlatformServedPortal, managedSignInConnection, readRuntimeConfig, } from "../config.js";
import { normalizeAuthUser } from "../auth-user.js";
import { canChoosePlan } from "../format/subscriber-lifecycle.js";
import { permissionSatisfies } from "../permissions.js";
import { useBootstrap, useFartherShore, useMe, useSession, } from "../react/index.js";
import { SIGN_IN_CONTROL_STAMP, SIGN_IN_LAYER_STAMP, } from "../generated/sign-in-layer.js";
import { useReactiveOrganizationId } from "../react/organization-context.js";
import { FS_SSO_FRAGMENT, readDisableSatelliteAutoSyncFlag, runSatelliteBoot, } from "./satellite-boot.js";
import { refocusAfterRemoval } from "./parts/confirm-focus.js";
/** `useLayoutEffect` in the browser, `useEffect` during server rendering
 *  (where layout effects never run and React warns about them). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** The pre-resolution authz slice every strategy provider starts from —
 *  `<FsAuthzBridge>` (mounted by {@link FsAuthProvider}) overlays the real
 *  server-resolved values once `GET /me` answers. */
const NO_AUTHZ = {
    roles: [],
    permissions: [],
    hasPermission: () => false,
    componentPolicies: [],
    authzLoaded: false,
};
/* ── Control components (the Clerk-style integration surface) ──── */
/**
 * Renders its children only when a customer is signed in. Nothing renders
 * while sign-in is still loading.
 *
 * @param props - The content to show to signed-in customers.
 * @category Auth
 * @example Header actions by sign-in state
 * ```tsx
 * import {
 *   FsSignInButton,
 *   FsUserButton,
 *   SignedIn,
 *   SignedOut,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function HeaderActions() {
 *   return (
 *     <nav>
 *       <SignedIn>
 *         <a href="/dashboard">Dashboard</a>
 *         <FsUserButton />
 *       </SignedIn>
 *       <SignedOut>
 *         <FsSignInButton />
 *       </SignedOut>
 *     </nav>
 *   );
 * }
 * ```
 */
export function SignedIn({ children, }) {
    const auth = useFsAuth();
    return auth.loaded && auth.signedIn ? _jsx(_Fragment, { children: children }) : null;
}
/**
 * Renders its children only when the visitor is signed out. Nothing renders
 * while sign-in is still loading, so signed-out content never flashes for a
 * signed-in customer.
 *
 * @param props - The content to show to signed-out visitors.
 * @category Auth
 * @example Sign-in call to action on the landing page
 * ```tsx
 * import {
 *   FsSignInButton,
 *   SignedOut,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function LandingCta() {
 *   return (
 *     <SignedOut>
 *       <p>Create an account to get an API key.</p>
 *       <FsSignInButton>Get started</FsSignInButton>
 *     </SignedOut>
 *   );
 * }
 * ```
 */
export function SignedOut({ children, }) {
    const auth = useFsAuth();
    return auth.loaded && !auth.signedIn ? _jsx(_Fragment, { children: children }) : null;
}
/**
 * Renders its children only while sign-in is still loading. Pair it with
 * `SignedIn` and `SignedOut` to show a placeholder in the meantime.
 *
 * @param props - The placeholder to show while sign-in loads.
 * @category Auth
 * @example Placeholder while sign-in loads
 * ```tsx
 * import {
 *   AuthLoading,
 *   FsSkeleton,
 *   FsUserButton,
 *   SignedIn,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AccountSlot() {
 *   return (
 *     <>
 *       <AuthLoading>
 *         <FsSkeleton />
 *       </AuthLoading>
 *       <SignedIn>
 *         <FsUserButton />
 *       </SignedIn>
 *     </>
 *   );
 * }
 * ```
 */
export function AuthLoading({ children, }) {
    const auth = useFsAuth();
    return auth.loaded ? null : _jsx(_Fragment, { children: children });
}
/**
 * The sign-in hook for your own "Log in" / "Sign up" buttons. Every sign-in
 * control goes through it (`<FsSignIn>` and `<FsSignInButton>` included), and
 * a portal must ship at least one to be published: a portal whose signed-out
 * visitors have no way to sign in is refused. Use it instead of calling
 * `useFsAuth().signIn()` from a button. Must be used under
 * `<FartherShoreRoot>` / `<FsAuthProvider>`.
 *
 * ```tsx
 * function LoginButton() {
 *   const { signIn } = useFsSignIn();
 *   return <button type="button" onClick={signIn}>Log in</button>;
 * }
 * ```
 */
export function useFsSignIn() {
    // Labels the hook in React DevTools — and carries the sign-in control
    // stamp, so the built portal shows it offers sign-in exactly when a control
    // using this hook ships. Never read.
    useDebugValue(SIGN_IN_CONTROL_STAMP);
    const auth = useFsAuth();
    // Called with no arguments, so a click event passed by `onClick` never
    // reaches the sign-in layer.
    const signIn = useCallback(() => auth.signIn(), [auth]);
    const signUp = useCallback(() => auth.signUp(), [auth]);
    return useMemo(() => ({ signIn, signUp }), [signIn, signUp]);
}
/**
 * A button that starts sign-in. With hosted sign-in it sends the visitor to
 * the hosted sign-in page and back to the current page afterwards; in a
 * test-persona environment it shows how to sign in from the CLI.
 *
 * A portal needs at least one sign-in control to be published.
 *
 * @param props - Optional class name and label.
 * @category Auth
 * @example Sign-in button in the header
 * ```tsx
 * import { FsSignInButton } from "@farthershore/farthershore-js/components";
 *
 * export function HeaderSignIn() {
 *   return <FsSignInButton className="header-button">Log in</FsSignInButton>;
 * }
 * ```
 */
export function FsSignInButton({ className = "fs-btn fs-btn--cta fs-btn--sm", children = "Sign in", }) {
    const { signIn } = useFsSignIn();
    return (_jsx("button", { type: "button", className: className, onClick: signIn, children: children }));
}
/**
 * A button that signs the customer out, whichever sign-in method the
 * environment uses.
 *
 * @param props - Optional class name and label.
 * @category Auth
 * @example Sign-out in the account menu
 * ```tsx
 * import {
 *   FsSignOutButton,
 *   SignedIn,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AccountMenu() {
 *   return (
 *     <SignedIn>
 *       <a href="/settings/profile">Profile</a>
 *       <FsSignOutButton>Log out</FsSignOutButton>
 *     </SignedIn>
 *   );
 * }
 * ```
 */
export function FsSignOutButton({ className = "fs-btn fs-btn--outline fs-btn--sm", children = "Sign out", }) {
    const auth = useFsAuth();
    return (_jsx("button", { type: "button", className: className, onClick: () => void auth.signOut(), children: children }));
}
let clerkModulePromise = null;
function loadClerk() {
    if (!clerkModulePromise) {
        clerkModulePromise = import(/* @vite-ignore */ "@clerk/clerk-react").then((m) => m, () => {
            console.warn("[farthershore] the hosted sign-in client failed to load — sign-in is unavailable until the page is reloaded.");
            return null;
        });
    }
    return clerkModulePromise;
}
function defaultSatelliteDomain() {
    if (typeof window === "undefined")
        return undefined;
    const parts = window.location.hostname.split(".");
    return parts.length > 2 ? parts.slice(1).join(".") : undefined;
}
/** One-shot latch for the session-cookie recovery below: set immediately BEFORE
 *  a recovery reload and cleared the moment a signed-in render is observed. It
 *  is what makes the recovery incapable of looping — a tab reloads at most once
 *  per signed-out-with-a-session-cookie situation, no matter which branch
 *  triggered it. */
const SESSION_COOKIE_RECOVERED_KEY = "fs-clerk-session-cookie-recovered";
/** How often a signed-out portal re-reads `__client_uat`. A cookie-string read,
 *  so the cost is negligible; it stops the moment a session is observed. */
const SESSION_COOKIE_WATCH_INTERVAL_MS = 250;
function sessionRead(key) {
    try {
        return window.sessionStorage.getItem(key);
    }
    catch {
        return null;
    }
}
function sessionDrop(key) {
    try {
        window.sessionStorage.removeItem(key);
    }
    catch {
        /* storage unavailable */
    }
}
function sessionWrite(key, value) {
    try {
        window.sessionStorage.setItem(key, value);
    }
    catch {
        /* storage unavailable */
    }
}
/** The force-redirect pair every hosted-auth bounce uses: BOTH legs return to
 *  the page the CTA was clicked on, whichever flow the visitor finishes in —
 *  carrying the `#fs-sso` hint the satellite boot planner already understands.
 *
 *  Without the hint, the return document is indistinguishable from a cold
 *  anonymous load: `satellite-boot.ts` falls back to `document.referrer` to
 *  decide whether to let clerk-js run its cross-domain handshake, and Clerk's
 *  own redirect back from the hosted page does NOT reliably carry one
 *  (measured on stage 2026-09-16: `document.referrer` empty, `__client_uat=0`,
 *  satellite auto-sync suppressed, portal signed-out with no session to
 *  recover — a state no reload fixes). We control this URL, so we state the
 *  fact rather than inferring it: this document IS an auth return, so do the
 *  primary handshake. Self-limiting — the planner short-circuits to "none"
 *  when the origin already has the session cookie, so the extra hop happens
 *  only in the case that was otherwise stuck, and `fs-sso-attempt-href` bounds
 *  a failing one to a single try. */
function authReturnUrl() {
    const here = new URL(window.location.href);
    here.hash = FS_SSO_FRAGMENT;
    return here.toString();
}
function authRedirectOptions() {
    const url = authReturnUrl();
    return { signInForceRedirectUrl: url, signUpForceRedirectUrl: url };
}
/** Finding L8 (a) — the query parameter carrying the BUSINESS identity to the
 *  hosted (platform-domain) auth page, so it can brand its card with the
 *  business instead of the platform. The value is the portal host: it is the
 *  canonical key of core's unauthenticated `GET /portal/public/resolve?host=`,
 *  which is the only thing the hosted page trusts for presentation metadata. */
export const BUSINESS_BRAND_PARAM = "fs_portal";
/** Append {@link BUSINESS_BRAND_PARAM} to a hosted-auth URL. A no-op for an
 *  empty host or an unparseable URL — branding is never worth breaking auth. */
export function withBusinessBrandParam(url, host) {
    if (!host)
        return url;
    try {
        const parsed = new URL(url);
        parsed.searchParams.set(BUSINESS_BRAND_PARAM, host);
        return parsed.toString();
    }
    catch {
        return url;
    }
}
/** The hosted sign-UP URL implied by a sign-IN URL: the last path segment
 *  swapped to `sign-up` (query + hash preserved). This is what makes
 *  `FS_CLERK_SIGN_UP_URL` OPTIONAL on the site-shell worker — already-deployed
 *  edges keep working. Returns undefined when there is nothing to derive from. */
export function deriveSignUpUrl(signInUrl) {
    if (!signInUrl)
        return undefined;
    try {
        const parsed = new URL(signInUrl);
        const segments = parsed.pathname.split("/");
        segments[segments.length - 1] = "sign-up";
        parsed.pathname = segments.join("/");
        return parsed.toString();
    }
    catch {
        return undefined;
    }
}
/** Any positive `__client_uat*` cookie means a Clerk session exists on THIS
 *  origin (Clerk suffixes the name per publishable key). Not HttpOnly, so it is
 *  readable from JS — the same signal satellite-boot.ts's hasClerkSession uses. */
function hasClerkSessionCookie() {
    if (typeof document === "undefined")
        return false;
    for (const part of document.cookie.split(";")) {
        const eq = part.indexOf("=");
        if (eq === -1)
            continue;
        const name = part.slice(0, eq).trim();
        if (!name.startsWith("__client_uat"))
            continue;
        const value = Number(part.slice(eq + 1).trim());
        if (Number.isFinite(value) && value > 0)
            return true;
    }
    return false;
}
/** Installs Clerk's getToken as the client's token source (synchronously on
 *  render, so data hooks mounted alongside resolve tokens on first fetch) and
 *  publishes the FsAuth surface. */
function ClerkAuthBridge({ clerk, signInUrl, signUpUrl, children, }) {
    const fs = useFartherShore();
    const { isLoaded, isSignedIn, userId: authUserId, getToken, } = clerk.useAuth();
    const { user } = clerk.useUser();
    const clerkApi = clerk.useClerk();
    // Installed synchronously in the render body (first render) so data hooks
    // mounted alongside resolve tokens on their very first fetch. The effect
    // depends on `[fs]` ONLY: with `getToken` in its deps, any change in
    // getToken's identity re-ran the cleanup/setup pair — provider→null→provider
    // — and BOTH are wake transitions, so a single re-render could fan out two
    // fleet-wide refetches (surfaced by the PR #364 review tests).
    //
    // ONE provider function for the bridge's lifetime, installed once. Every
    // install — even provider→provider — clears the client's read cache, so the
    // old per-render re-install dropped in-flight reads every time Clerk's state
    // moved (load, user resolution, token refresh). On boot that split the very
    // `/me` the readiness gate and onboarding were about to join into duplicate
    // round-trips (measured on stage: two `/me` fetched 2 ms apart). The ref
    // above keeps `getToken` fresh, so re-installing bought nothing.
    const getTokenRef = useRef(getToken);
    getTokenRef.current = getToken;
    const providerRef = useRef(null);
    if (providerRef.current === null) {
        providerRef.current = () => getTokenRef.current();
    }
    const installedRef = useRef(false);
    if (!installedRef.current) {
        installedRef.current = true;
        fs.setTokenProvider(providerRef.current);
    }
    useEffect(() => {
        // Re-assert on (re)mount — a StrictMode probe's cleanup uninstalled it.
        fs.setTokenProvider(providerRef.current);
        installedRef.current = true;
        return () => {
            installedRef.current = false;
            fs.setTokenProvider(null);
        };
    }, [fs]);
    // W6.3 — mid-session 401 recovery for Clerk. A 401 on an authed call means
    // the Clerk session lapsed; bounce to the hosted sign-in (returning here) so
    // Clerk re-establishes the session. AUTOMATIC — no host step. Guarded so a
    // burst of concurrent 401s triggers a single redirect.
    const redirectingRef = useRef(false);
    useEffect(() => {
        fs.setOnUnauthorized(() => {
            if (redirectingRef.current)
                return;
            redirectingRef.current = true;
            void clerkApi.redirectToSignIn({
                signInForceRedirectUrl: typeof window !== "undefined" ? window.location.href : undefined,
            });
        });
        return () => fs.setOnUnauthorized(null);
    }, [fs, clerkApi]);
    // Satellite session recovery — "log in, then have to refresh by hand".
    //
    // The satellite boot planner (satellite-boot.ts) deliberately DENIES clerk-js
    // satellite mode on any document load that arrives with no `__client_uat`
    // cookie, no `#fs-sso` hint and no primary referrer — otherwise every
    // anonymous visitor gets bounced through the primary sign-in page and back.
    // The cost of that trade is this: the session can become available on the
    // origin DURING such a document (the cross-domain handshake lands the cookie,
    // an auth return arrives without a usable referrer, clerk-js transfers a
    // dev-instance `__clerk_db_jwt`), and clerk-js — mounted without
    // `isSatellite` — never surfaces it. Observed on stage 2026-09-15:
    // `__client_uat` positive, `Clerk.loaded` true, `Clerk.isSatellite` false,
    // `Clerk.session` null, portal rendering signed-out indefinitely; the very
    // next load of the same URL came up signed in and the route guard redirected.
    //
    // So the recovery keys on the COOKIE, and on NOTHING else — not on how the
    // visitor got here, not on a latch armed before the redirect. A
    // loaded-but-signed-out Clerk layer on an origin that has a positive
    // `__client_uat` is a document that a reload fixes, whenever that cookie
    // shows up: on mount, or seconds later.
    //
    // FAR-1084 first shipped this as a mount-time check plus a 5-second poll
    // armed only by signIn()/signUp(). That covered SIGN-IN, whose cookie lands
    // on the first return document — and missed SIGN-UP (stage repro
    // 2026-09-16), which reaches the portal across SEVERAL documents (email-code
    // verification, an `sso-callback` hop, clerk-js's own dev-browser transfer).
    // The armed window was spent and dropped on an earlier hop, so the document
    // the cookie finally landed on had nothing watching: the portal sat on the
    // signed-out landing page until the user pressed refresh. Watching the cookie
    // for as long as the portal renders signed-out subsumes both flows and is
    // strictly less machinery than the armed latch it replaces.
    //
    // Loop-proof by construction: the reload goes through `recoverOnce`, which
    // latches in sessionStorage BEFORE navigating and only ever unlatches on an
    // actually-signed-in render. A genuinely signed-out tab never has a positive
    // cookie and is never reloaded.
    useEffect(() => {
        if (typeof window === "undefined" || !isLoaded)
            return;
        if (isSignedIn) {
            // A real session is on screen — clear the one-shot marker so a later
            // sign-out/sign-in in this tab can recover again.
            sessionDrop(SESSION_COOKIE_RECOVERED_KEY);
            return;
        }
        const recoverOnce = () => {
            if (sessionRead(SESSION_COOKIE_RECOVERED_KEY))
                return;
            sessionWrite(SESSION_COOKIE_RECOVERED_KEY, "1");
            _navigate.reload();
        };
        // The session is ALREADY on this origin and clerk-js rendered signed-out
        // against it — reload now rather than leaving the visitor to press refresh.
        if (hasClerkSessionCookie()) {
            recoverOnce();
            return;
        }
        // Otherwise keep watching: the cookie can land at any point during this
        // document, which is exactly what the sign-up completion does.
        const timer = window.setInterval(() => {
            if (!hasClerkSessionCookie())
                return;
            window.clearInterval(timer);
            recoverOnce();
        }, SESSION_COOKIE_WATCH_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, [isLoaded, isSignedIn]);
    // Identity-change wake (PR #364 review). The client deliberately treats a
    // provider re-assert as SILENT — this bridge used to re-install on every
    // render, and waking there was the 2026-07-29 storm. But a REAL identity
    // change with no sign-out in between (Clerk's fast account switch; a BYO
    // host swapping accounts under one provider) leaves every mounted read
    // showing the previous account's data, because reads don't carry the user
    // id in their deps. The bridge is the layer that can tell the two apart —
    // it OBSERVES the resolved user — so it wakes exactly when the observed
    // identity moves.
    //
    // That includes the FIRST signed-in identity. Anything read before Clerk
    // loaded went out without a token, and its 401 is cached as a signed-out
    // `null`; a reader joining it after sign-in would settle as signed out
    // (empty permissions, the plan picker for an entitled subscriber). Only a
    // signed-OUT first observation is silent — nothing can be stale for it —
    // and so is any re-observation of the same identity.
    //
    // A LAYOUT effect, so it runs before any child's passive effect: the readers
    // that start in the commit where the identity resolves (the authz overlay,
    // the legal-consent gate) then find an empty cache instead of joining the
    // stale entry first and being corrected a round-trip later.
    // Auth resolves identity before the optional profile finishes loading.
    // An unresolved profile must not look like sign-out and erase this user's choice.
    const clerkUserId = isSignedIn === false
        ? null
        : authUserId !== undefined
            ? authUserId
            : (user?.id ?? null);
    const prevUserIdRef = useRef(undefined);
    useIsomorphicLayoutEffect(() => {
        if (!isLoaded || (isSignedIn && clerkUserId === null))
            return;
        reconcileOrganizationIdentity(fs.context, clerkUserId);
        const prev = prevUserIdRef.current;
        prevUserIdRef.current = clerkUserId;
        if (prev === clerkUserId)
            return;
        if (prev === undefined && clerkUserId === null)
            return;
        // Entitlements move with the identity too — full invalidate, not a bare
        // read-cache bust.
        fs.invalidate();
    }, [fs, isLoaded, isSignedIn, clerkUserId]);
    const value = useMemo(() => ({
        strategy: "hosted",
        loaded: isLoaded,
        pendingSsoRedirect: false,
        signedIn: Boolean(isSignedIn),
        // ONE hosted-auth bounce for both the healthy and the degraded path.
        //
        // This used to delegate to clerk-js's redirectToSignIn/Up. Measured on
        // the live Recall portal (stage, 2026-09-16): with clerk-js loaded and
        // building the correct destination — `Clerk.buildSignUpUrl()` returned
        // `https://farthershore-stage.com/sign-up` — `await
        // Clerk.redirectToSignUp({...})` RESOLVED WITHOUT NAVIGATING, no console
        // error and no request, while a plain assignment to the same URL
        // navigated fine. Every public CTA is a call into that method, so all of
        // them read as dead buttons (build-agent finding 83).
        //
        // We already compute the destination ourselves for the clerk-js-never-
        // loaded path, and that path has always worked. So navigate there
        // directly whenever the hosted URL is configured, and keep the clerk-js
        // call only as the fallback for a host that supplied no URL to use.
        signIn: () => {
            if (signInUrl) {
                _navigate.to(hostedSignInUrl(signInUrl, authReturnUrl()));
                return;
            }
            void clerkApi.redirectToSignIn(authRedirectOptions());
        },
        // Finding L8 — a "Get started" CTA is a NEW customer: send them to the
        // hosted sign-UP, not sign-in. clerk-react has always shipped
        // redirectToSignUp; the optional call keeps an ancient peer from throwing
        // (it just lands on sign-in).
        signUp: () => {
            const hosted = signUpUrl ?? signInUrl;
            if (hosted) {
                _navigate.to(hostedSignUpUrl(hosted, authReturnUrl()));
                return;
            }
            const opts = authRedirectOptions();
            void (clerkApi.redirectToSignUp
                ? clerkApi.redirectToSignUp(opts)
                : clerkApi.redirectToSignIn(opts));
        },
        signOut: () => clerkApi.signOut(),
        // W6.1 — normalize Clerk's user object to the typed FsAuthUser.
        user: normalizeAuthUser(user),
        refresh: () => {
            /* Clerk session state is push-based. */
        },
        // Overlaid with server-resolved values by <FsAuthzBridge>.
        ...NO_AUTHZ,
    }), [isLoaded, isSignedIn, user, clerkApi, signInUrl, signUpUrl]);
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
/** How long clerk-js gets to reach `isLoaded` before the managed layer stops
 *  waiting and renders the portal signed-out. Generous — a slow network is
 *  fine — but finite: `clerk.load()` can REJECT (a dev-instance satellite
 *  handshake failure, an ad-blocker, a Clerk outage) and clerk-react surfaces
 *  that only as `isLoaded` staying false forever, which used to leave the
 *  whole portal on the splash for the rest of the session. */
const CLERK_LOAD_DEADLINE_MS = 8_000;
/** Mounted INSIDE the ClerkProvider (it needs the context): flips the managed
 *  layer to signed-out when clerk-js load has FAILED — observed either via
 *  clerk-react's status (immediate) or a deadline (any clerk-react version).
 *  A signed-out portal that renders beats a signed-in one that never paints;
 *  data reads work signed-out, and sign-in stays one click away via the
 *  hosted flow. */
function ClerkLoadWatchdog({ clerk, onDead, }) {
    const { isLoaded } = clerk.useAuth();
    const clerkApi = clerk.useClerk();
    // clerk-react ≥5.61 publishes a status through context ("error" when load
    // rejected). Not in our minimal module slice — read it defensively so older
    // versions simply rely on the deadline below.
    const status = clerkApi?.status;
    const onDeadRef = useRef(onDead);
    onDeadRef.current = onDead;
    useEffect(() => {
        if (!isLoaded && status === "error")
            onDeadRef.current();
    }, [isLoaded, status]);
    useEffect(() => {
        if (isLoaded)
            return;
        const t = setTimeout(() => onDeadRef.current(), CLERK_LOAD_DEADLINE_MS);
        return () => clearTimeout(t);
    }, [isLoaded]);
    return null;
}
function ClerkAuth({ config, children, }) {
    // Decide the satellite handshake BEFORE clerk-js loads (synchronously on
    // first render): `#fs-sso` visits navigate to the primary now; everything
    // else gets the auto-sync suppression marker. See satellite-boot.ts.
    const [boot] = useState(() => runSatelliteBoot({
        publishableKey: config.publishableKey,
        signInUrl: config.signInUrl,
        satelliteDomain: config.satelliteDomain ?? defaultSatelliteDomain(),
    }));
    const [mod, setMod] = useState(null);
    const [failed, setFailed] = useState(false);
    // clerk-js loaded as a MODULE but its runtime `load()` died (watchdog) —
    // degrade to signed-out instead of splashing forever.
    const [loadDead, setLoadDead] = useState(false);
    useEffect(() => {
        if (boot.pendingRedirect)
            return; // navigating away — skip the work
        let alive = true;
        void loadClerk().then((m) => {
            if (!alive)
                return;
            if (m)
                setMod(m);
            else
                setFailed(true);
        });
        return () => {
            alive = false;
        };
    }, [boot.pendingRedirect]);
    if (boot.pendingRedirect) {
        // The page is mid-navigation to the primary's sync URL — hold auth in
        // its loading state (with the pending flag) so hosts keep a splash up
        // instead of flashing the signed-out portal.
        return (_jsx(LoadingAuth, { strategy: "hosted", pendingSsoRedirect: true, children: children }));
    }
    if (failed || loadDead) {
        // The client chunk failed to load, or clerk-js runtime load died
        // (watchdog): portal renders signed-out, data still works. The
        // runtime-death path keeps a WORKING sign-in — the CTA navigates to the
        // hosted sign-in page (PR #364 review: a no-op signIn here left users
        // unable to recover without a manual reload). A client that never loaded
        // keeps the no-op: it could not pick the session up on the way back.
        const degradedSignIn = loadDead && config.signInUrl
            ? () => {
                _navigate.to(hostedSignInUrl(withBusinessBrandParam(config.signInUrl, window.location.host), window.location.href));
            }
            : undefined;
        const degradedSignUp = loadDead && config.signUpUrl
            ? () => {
                _navigate.to(hostedSignUpUrl(withBusinessBrandParam(config.signUpUrl, window.location.host), window.location.href));
            }
            : degradedSignIn;
        return (_jsx(SignedOutFallback, { strategy: "hosted", signIn: degradedSignIn, signUp: degradedSignUp, children: children }));
    }
    if (!mod) {
        // Clerk JS still loading — expose loaded:false so hosts show skeletons.
        return _jsx(LoadingAuth, { strategy: "hosted", children: children });
    }
    const domain = config.satelliteDomain ?? defaultSatelliteDomain();
    // Finding L8 (a) — Clerk builds every hosted-auth destination from these
    // provider-level URLs, so stamping the business identity here is what makes
    // it survive the handshake (redirectToSignIn/Up, the "Sign up instead" link
    // inside the card, and the degraded navigation below all inherit it).
    const brandHost = typeof window === "undefined" ? "" : window.location.host;
    const signInUrl = config.signInUrl
        ? withBusinessBrandParam(config.signInUrl, brandHost)
        : undefined;
    const signUpUrl = config.signUpUrl
        ? withBusinessBrandParam(config.signUpUrl, brandHost)
        : undefined;
    const satelliteProps = {
        ...(signInUrl && domain
            ? boot.disableSatelliteAutoSync
                ? { signInUrl }
                : { isSatellite: true, domain, signInUrl }
            : {}),
        ...(signUpUrl ? { signUpUrl } : {}),
    };
    const Provider = mod.ClerkProvider;
    return (_jsxs(Provider, { publishableKey: config.publishableKey, telemetry: false, ...satelliteProps, children: [_jsx(ClerkLoadWatchdog, { clerk: mod, onDead: () => setLoadDead(true) }), _jsx(ClerkAuthBridge, { clerk: mod, signInUrl: signInUrl, signUpUrl: signUpUrl, children: children })] }));
}
/* ── Persona (server-owned browser sessions) ───────────────────── */
function PersonaAuth({ children }) {
    const fs = useFartherShore();
    const session = useSession();
    // LATCH the auth facts across session RE-reads. `useSession` re-reads on
    // every cache wake and workspace switch; reporting `loaded: false` (and,
    // after a scope change, a masked `signedIn: false`) for each of those made
    // every managed gate re-hold and remount the app on every wake — and during
    // pending gateway access the remount restarted the reconcile loop, whose
    // own wake started the next cycle (hundreds of reads a second). Auth is
    // `loaded` once the first read settles; while a later read is in flight
    // the last settled sign-in state stands until that read lands.
    //
    // A LOGOUT is not an ordinary refresh. Once Core has revoked the session,
    // the visitor is signed out AT ONCE — identity included — and stays so
    // until a session read started after the revocation lands (a slow re-read
    // must not keep the previous persona's name and shell on screen, nor
    // bounce the sign-out page back into the app). `revokedFrom` holds the
    // session data that was current at revocation; the override ends when a
    // read replaces it.
    const [revokedFrom, setRevokedFrom] = useState(null);
    if (revokedFrom && !session.isLoading && session.data !== revokedFrom.data) {
        setRevokedFrom(null);
    }
    const revoked = revokedFrom !== null;
    const liveSignedIn = Boolean(session.data?.authenticated);
    const [settled, setSettled] = useState(false);
    if (!session.isLoading && !settled)
        setSettled(true);
    const [settledSignedIn, setSettledSignedIn] = useState(false);
    if (!session.isLoading && settledSignedIn !== liveSignedIn) {
        setSettledSignedIn(liveSignedIn);
    }
    const signedIn = revoked
        ? false
        : settled && session.isLoading
            ? settledSignedIn
            : liveSignedIn;
    // The identity latches with the sign-in state: a workspace switch masks the
    // session read for the new scope, and a live `user: null` beside a latched
    // `signedIn: true` both contradicts itself and re-keys anything scoped by
    // user id (the payment gate re-held the app on every switch).
    const liveAuthSession = session.data?.authSession ?? null;
    const [settledAuthSession, setSettledAuthSession] = useState(null);
    if (!session.isLoading && settledAuthSession !== liveAuthSession) {
        setSettledAuthSession(liveAuthSession);
    }
    const authSession = revoked
        ? null
        : settled && session.isLoading
            ? settledAuthSession
            : liveAuthSession;
    // Stable refs so the one-time effects below don't re-install on every render
    // (session is a fresh object each render).
    const sessionRef = useRef(session);
    sessionRef.current = session;
    // The ONE logout path — explicit sign-out, session expiry and mid-session
    // 401 recovery all go through it. Core revokes the HttpOnly credential
    // (a failed revocation throws and changes nothing: the browser still holds
    // a valid cookie); on success the signed-out override applies immediately
    // and the latched identity is dropped. The revocation itself wakes every
    // reader, so the session and the workspace list re-read (signed out).
    const logout = useCallback(async () => {
        const data = sessionRef.current.data;
        await fs.auth.signOut();
        setRevokedFrom({ data });
        setSettledSignedIn(false);
        setSettledAuthSession(null);
    }, [fs]);
    // Expiry and recovery have no caller to report a failed revocation to:
    // re-read the session instead, so the surface follows what Core says.
    const logoutQuietly = useCallback(() => {
        void logout().catch(() => sessionRef.current.refetch());
    }, [logout]);
    // Latch: at most ONE recovery per signed-in session. It trips on the first
    // mid-session 401 and only re-arms when a fresh sign-in is observed — this
    // both coalesces a burst of concurrent 401s AND prevents the recovery's own
    // sign-out re-read (whose /me 401s) from re-triggering recovery in a loop.
    const recoveredRef = useRef(false);
    if (signedIn)
        recoveredRef.current = false;
    // W6.3 — mid-session 401 recovery. The transport fires the managed
    // onUnauthorized on a 401 for an authed call; the persona strategy has no
    // silent renew (no refresh endpoint — the JWT is a fixed 24h), so the clean
    // reaction is a managed sign-out + a session re-read so the surface flips to
    // signed-out. AUTOMATIC — no host step.
    useEffect(() => {
        fs.setOnUnauthorized(() => {
            if (recoveredRef.current)
                return;
            recoveredRef.current = true;
            logoutQuietly();
        });
        return () => fs.setOnUnauthorized(null);
    }, [fs, logoutQuietly]);
    const [sessionEnded, setSessionEnded] = useState(false);
    // Persona-expiry timer. Core exposes only safe session metadata through
    // `/me`; the credential itself remains in an HttpOnly cookie.
    useEffect(() => {
        if (!signedIn)
            return;
        const expiresAt = authSession?.expiresAt;
        if (!expiresAt)
            return;
        const ms = Date.parse(expiresAt) - Date.now();
        if (!Number.isFinite(ms))
            return;
        const expire = () => {
            setSessionEnded(true);
            logoutQuietly();
        };
        if (ms <= 0) {
            // Already expired — sign out now.
            expire();
            return;
        }
        const t = setTimeout(expire, ms);
        return () => clearTimeout(t);
    }, [authSession?.expiresAt, signedIn, logoutQuietly]);
    const personaUser = useMemo(() => {
        if (!authSession)
            return null;
        return normalizeAuthUser({
            id: authSession.userId,
            fullName: authSession.displayName,
            personaId: authSession.personaId,
            organizationId: authSession.organizationId,
        });
    }, [authSession]);
    // Test-persona login starts in the CLI; FsSignIn explains the command.
    // Focus follows the scroll (WCAG 2.4.3), so the next Tab starts there.
    const personaSignIn = () => {
        const target = document.getElementById("signin");
        if (!target)
            return;
        target.scrollIntoView({
            behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
        });
        if (!target.hasAttribute("tabindex"))
            target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
    };
    const value = useMemo(() => ({
        strategy: "test-personas",
        loaded: settled,
        pendingSsoRedirect: false,
        signedIn,
        signIn: personaSignIn,
        // Persona environments have no separate sign-up: the same CLI guidance
        // is the only entry point.
        signUp: personaSignIn,
        signOut: logout,
        user: personaUser,
        refresh: session.refetch,
        // Overlaid with server-resolved values by <FsAuthzBridge>.
        ...NO_AUTHZ,
    }), [session, signedIn, settled, personaUser, logout]);
    return (_jsxs(AuthCtx.Provider, { value: value, children: [sessionEnded && (_jsxs("div", { className: "fs-notice", role: "status", "aria-live": "polite", children: [_jsx("p", { children: "Your session ended. Sign in again to continue." }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline", onClick: personaSignIn, children: "Sign in again" }), _jsx("button", { type: "button", className: "fs-btn fs-btn--ghost", onClick: (event) => {
                            refocusAfterRemoval(event.currentTarget);
                            setSessionEnded(false);
                        }, children: "Dismiss" })] })), children] }));
}
/* ── Shared fallbacks + the strategy switch ────────────────────── */
function staticAuth(strategy, loaded, pendingSsoRedirect = false, signIn = () => { }, signUp = signIn) {
    return {
        strategy,
        loaded,
        pendingSsoRedirect,
        signedIn: false,
        signIn,
        signUp,
        signOut: async () => { },
        user: null,
        refresh: () => { },
        ...NO_AUTHZ,
    };
}
/** The hosted sign-in URL for the DEGRADED path (clerk-js never loaded):
 *  the primary's sign-in page with a `redirect_url` back to the current page —
 *  the same query Clerk's own hosted pages use, so completing sign-in returns
 *  here and the next load gets a fresh shot at a working clerk-js. */
export function hostedSignInUrl(signInUrl, returnTo) {
    const url = new URL(signInUrl);
    url.searchParams.set("redirect_url", returnTo);
    return url.toString();
}
/** The sign-UP twin of {@link hostedSignInUrl} for the degraded path. */
export function hostedSignUpUrl(signUpUrl, returnTo) {
    const url = new URL(signUpUrl);
    url.searchParams.set("redirect_url", returnTo);
    return url.toString();
}
/** @internal Navigation seam so tests can observe the degraded sign-in without
 *  fighting jsdom's non-configurable `window.location`. */
export const _navigate = {
    to(url) {
        window.location.assign(url);
    },
    /** Same seam for the satellite session recovery's reload — jsdom's
     *  `window.location.reload` is non-configurable, so tests observe it here. */
    reload() {
        window.location.reload();
    },
};
function LoadingAuth({ strategy, pendingSsoRedirect = false, children, }) {
    const value = useMemo(() => staticAuth(strategy, false, pendingSsoRedirect), [strategy, pendingSsoRedirect]);
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
function SignedOutFallback({ strategy, signIn, signUp, children, }) {
    const value = useMemo(() => staticAuth(strategy, true, false, signIn, signUp ?? signIn), [strategy, signIn, signUp]);
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
/** Whether the mock visitor has signed out. Held in memory, never in browser
 *  storage: a published site's cookie notice lists every key the SDK writes,
 *  and a preview-only key has no place there. A reload signs back in. */
let mockSignedOut = false;
/** The mock visitor. Signing out and back in only flips which side of the
 *  site is shown (until the page reloads): the public pages
 *  are part of what a local preview is for. */
function MockAuth({ children }) {
    const [signedOut, setSignedOut] = useState(mockSignedOut);
    const value = useMemo(() => {
        const set = (next) => {
            mockSignedOut = next;
            setSignedOut(next);
        };
        if (signedOut) {
            return {
                // Not the persona strategy: that one sends every signed-out page to
                // its own sign-in instructions, and the public site would never show.
                strategy: "hosted",
                loaded: true,
                pendingSsoRedirect: false,
                signedIn: false,
                signIn: () => set(false),
                signUp: () => set(false),
                signOut: async () => { },
                user: null,
                refresh: () => { },
                roles: [],
                permissions: [],
                hasPermission: () => false,
                componentPolicies: [],
                authzLoaded: true,
            };
        }
        return {
            strategy: "test-personas",
            loaded: true,
            pendingSsoRedirect: false,
            signedIn: true,
            signIn: () => { },
            signUp: () => { },
            signOut: async () => set(true),
            user: {
                id: "user_acme_demo",
                firstName: "Avery",
                lastName: "Morgan",
                fullName: "Avery Morgan",
                email: "avery@acme.demo",
                imageUrl: null,
                raw: {
                    id: "user_acme_demo",
                    email: "avery@acme.demo",
                },
            },
            refresh: () => { },
            roles: ["OWNER"],
            permissions: ["*"],
            hasPermission: () => true,
            componentPolicies: [],
            authzLoaded: true,
        };
    }, [signedOut]);
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
/** Resolve the hosted sign-in connection. On a platform-served portal it is
 *  ONLY the platform-injected `window.__FS_CONFIG__.clerk`: a builder's key
 *  override would sign visitors in against an instance the platform does not
 *  accept. Elsewhere (local development, tests) an explicit config (host prop
 *  / VITE vars) wins over the injected one. Exported for tests — not part of
 *  the package surface. */
export function resolveClerkConfig(explicit) {
    let injected;
    if (isPlatformServedPortal()) {
        // The SDK's own snapshot of what the platform injected — never the live
        // page object, and never the builder's override.
        injected = managedSignInConnection();
    }
    else {
        if (explicit?.publishableKey)
            return withDerivedSignUpUrl(explicit);
        injected = readRuntimeConfig()?.clerk;
    }
    if (!injected?.publishableKey)
        return undefined;
    return withDerivedSignUpUrl({
        publishableKey: injected.publishableKey,
        signInUrl: injected.signInUrl,
        signUpUrl: injected.signUpUrl,
        // The hosted template's pre-paint primer marks a document whose
        // satellite sync it already settled; the layer then runs single-domain
        // for this load (the primer used to blank this field in the injected
        // config, which is now frozen).
        satelliteDomain: readDisableSatelliteAutoSyncFlag()
            ? ""
            : injected.satelliteDomain,
    });
}
/** Fill in `signUpUrl` from `signInUrl` when nothing supplied one. Keeps
 *  `FS_CLERK_SIGN_UP_URL` optional on every already-deployed site-shell. */
function withDerivedSignUpUrl(config) {
    if (config.signUpUrl)
        return config;
    const derived = deriveSignUpUrl(config.signInUrl);
    return derived ? { ...config, signUpUrl: derived } : config;
}
/* ── Managed-RBAC authz overlay (FAR-700) ──────────────────────── */
/**
 * Overlay the base FsAuth context with the signed-in user's server-resolved
 * Managed-RBAC claims (`roles`/`permissions` from `GET /me` — the same
 * row-backed source the gateway-token mint uses; the SDK never decodes tokens
 * client-side). Mounted INSIDE whichever strategy provider is active, so
 * every `useFsAuth()` consumer below gets the merged surface. Defaults ([]
 * and `hasPermission → false`) hold while auth/permissions load and when
 * signed out; the read joins the shared cached `/me` fetch (no extra
 * round-trip next to `useMe()`), and re-runs on sign-in/out + org switches.
 */
function FsAuthzBridge({ children }) {
    const base = useContext(AuthCtx);
    const fs = useFartherShore();
    // Reactive org id (null under a bare provider tree) — an org switch changes
    // what /me resolves, so it re-keys the read.
    const organizationId = useReactiveOrganizationId();
    const signedIn = Boolean(base?.loaded && base.signedIn);
    // Wave 5 — cache-wake epoch: `bustReadCacheAndWake` (identity change,
    // entitlement move, role edit refetch) bumps it, re-running the /me read so
    // permission + component-policy state is LIVE — every gate below re-renders
    // with the fresh claim instead of riding a stale one.
    const [wakeEpoch, setWakeEpoch] = useState(0);
    useEffect(() => fs.readCache.subscribe(() => setWakeEpoch((e) => e + 1)), [fs]);
    const authzScopeKey = JSON.stringify([
        signedIn,
        Boolean(base?.loaded),
        organizationId,
        wakeEpoch,
    ]);
    const [authz, setAuthz] = useState({
        scopeKey: null,
        roles: [],
        permissions: [],
        unassignedProductPermissions: [],
        componentPolicies: [],
        planChoiceAllowed: false,
        loaded: false,
    });
    // Scope changes must deny in the render that observes the new org/cache
    // epoch. Waiting for the effect below would commit one frame with the old
    // claim. A mismatched snapshot is therefore synchronously treated as empty
    // and unsettled (or settled signed-out once base auth has loaded).
    const currentAuthz = authz.scopeKey === authzScopeKey
        ? authz
        : {
            scopeKey: authzScopeKey,
            roles: [],
            permissions: [],
            unassignedProductPermissions: [],
            componentPolicies: [],
            planChoiceAllowed: false,
            loaded: !signedIn && Boolean(base?.loaded),
        };
    useEffect(() => {
        if (!signedIn) {
            // Signed out (or auth still loading): deny-defaults. They are SETTLED
            // (authzLoaded) only once the auth layer itself has loaded — before
            // that we genuinely don't know who the viewer is.
            setAuthz({
                scopeKey: authzScopeKey,
                roles: [],
                permissions: [],
                unassignedProductPermissions: [],
                componentPolicies: [],
                planChoiceAllowed: false,
                loaded: Boolean(base?.loaded),
            });
            return;
        }
        let alive = true;
        void fs
            .me()
            .then((me) => {
            if (!alive)
                return;
            setAuthz({
                scopeKey: authzScopeKey,
                roles: me?.roles ?? [],
                permissions: me?.permissions ?? [],
                unassignedProductPermissions: me?.unassignedProductPermissions ?? [],
                componentPolicies: me?.componentAccessPolicies ?? [],
                planChoiceAllowed: canChoosePlan(me?.subscriber),
                loaded: true,
            });
        })
            .catch(() => {
            // Best-effort: an unreadable /me locks in the deny-by-default slice.
            if (alive)
                setAuthz({
                    scopeKey: authzScopeKey,
                    roles: [],
                    permissions: [],
                    unassignedProductPermissions: [],
                    componentPolicies: [],
                    planChoiceAllowed: false,
                    loaded: true,
                });
        });
        return () => {
            alive = false;
        };
    }, [fs, signedIn, organizationId, base?.loaded, wakeEpoch, authzScopeKey]);
    const value = useMemo(() => base
        ? {
            ...base,
            roles: currentAuthz.roles,
            permissions: currentAuthz.permissions,
            // The unified grammar check (UA-1): `*` / `<subject>:*` / exact.
            hasPermission: (key) => permissionSatisfies(key, currentAuthz.permissions) ||
                permissionSatisfies(key, currentAuthz.unassignedProductPermissions),
            componentPolicies: currentAuthz.componentPolicies,
            planChoiceAllowed: currentAuthz.planChoiceAllowed,
            authzLoaded: currentAuthz.loaded,
        }
        : null, [base, currentAuthz]);
    if (!value)
        return _jsx(_Fragment, { children: children });
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
/**
 * Reads roles and permissions for one part of the page from a specific
 * organization, without changing the organization selected for the rest of
 * the portal. Use it for pages that always show the account's default
 * subscription, such as the audit log.
 *
 * Permissions count as unresolved until that organization's data loads, and
 * if it cannot be read every permission check inside is denied.
 *
 * @param props - The organization to read and the content to scope.
 * @category Access
 * @example Audit log scoped to the default subscription
 * ```tsx
 * import {
 *   AuditLogTable,
 *   PermissionGate,
 *   RequestScopedFsAuth,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AuditLogPage() {
 *   return (
 *     <RequestScopedFsAuth organizationId={null}>
 *       <PermissionGate component="audit_log">
 *         <AuditLogTable organizationId={null} />
 *       </PermissionGate>
 *     </RequestScopedFsAuth>
 *   );
 * }
 * ```
 */
export function RequestScopedFsAuth({ organizationId, children, }) {
    const base = useOptionalFsAuth();
    const me = useMe({ organizationId });
    const value = useMemo(() => {
        if (!base)
            return null;
        const permissions = me.data?.permissions ?? [];
        const unassignedProductPermissions = me.data?.unassignedProductPermissions ?? [];
        return {
            ...base,
            roles: me.data?.roles ?? [],
            permissions,
            hasPermission: (key) => permissionSatisfies(key, permissions) ||
                permissionSatisfies(key, unassignedProductPermissions),
            componentPolicies: me.data?.componentAccessPolicies ?? [],
            planChoiceAllowed: base.loaded &&
                base.signedIn &&
                !me.isLoading &&
                !me.error &&
                canChoosePlan(me.data?.subscriber),
            // An unreadable scoped `/me` is a settled deny-by-default result. Do not
            // inherit a claim from the selected workspace while this one is pending.
            authzLoaded: base.loaded && (!base.signedIn || !me.isLoading),
        };
    }, [base, me.data, me.isLoading]);
    return _jsx(AuthCtx.Provider, { value: value, children: children });
}
/** Carries the managed sign-in layer's build stamp. Provided ONLY by
 *  {@link FsAuthProvider}: publishing a portal requires the stamp in its built
 *  output, as proof that the portal mounts this layer — so nothing else may
 *  reference it. Never read; the provider exists to keep the stamp in the
 *  bundle exactly when this component ships. */
const SignInLayerCtx = createContext(null);
/**
 * Provides sign-in, sign-out and permission checks to everything inside it.
 * `FartherShoreRoot` already mounts it; mount it yourself only when you build
 * your own root. It picks the sign-in method from the environment.
 *
 * On a portal the platform serves, sign-in is always the platform's: the
 * environment decides the method and the `strategy` and `clerk` props are
 * ignored. In local development and tests the props apply. Leaving this
 * provider out (`skipAuth` on `FartherShoreRoot`) is an integration escape
 * hatch, not a way to turn authorization off: sensitive component gates stay
 * denied by default.
 *
 * @param props - Local-development overrides and the content to wrap.
 * @category Auth
 * @example Custom root without the managed shell
 * ```tsx
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import {
 *   FsAuthProvider,
 *   FsBootGate,
 *   SignedIn,
 *   UsageCard,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function CustomRoot() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <FsBootGate>
 *         {() => (
 *           <FsAuthProvider>
 *             <SignedIn>
 *               <UsageCard />
 *             </SignedIn>
 *           </FsAuthProvider>
 *         )}
 *       </FsBootGate>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 */
export function FsAuthProvider({ strategy, clerk, children, }) {
    // The authz overlay sits between the strategy provider and the app, so
    // `useFsAuth().hasPermission` is live under every strategy (and every
    // fallback branch below).
    const body = _jsx(FsAuthzBridge, { children: children });
    const fs = useFartherShore();
    const boot = useContext(BootCtx);
    let layer;
    if (isPlatformServedPortal()) {
        layer = boot ? (_jsx(StrategyAuth, { strategy: boot.environment?.authStrategy ?? "hosted", children: body })) : (_jsx(PlatformStrategyAuth, { children: body }));
    }
    else if (fs.context.mockMode) {
        layer = _jsx(MockAuth, { children: body });
    }
    else {
        layer = (_jsx(StrategyAuth, { strategy: strategy ?? boot?.environment?.authStrategy ?? "hosted", clerk: clerk, children: body }));
    }
    return (_jsx(SignInLayerCtx.Provider, { value: SIGN_IN_LAYER_STAMP, children: layer }));
}
/** One strategy's implementation. `clerk` is consulted only off-platform —
 *  {@link resolveClerkConfig} ignores it on a platform-served portal. */
function StrategyAuth({ strategy, clerk, onUnavailableSignIn, children, }) {
    if (strategy !== "test-personas") {
        // Anything but an explicit persona environment signs in on the hosted
        // page — the platform default, and the safe side for an unknown value.
        const config = resolveClerkConfig(clerk);
        if (!config) {
            console.warn("[farthershore] no hosted sign-in connection is configured — sign-in disabled. A platform-served portal receives it automatically; in local development pass FartherShoreRoot's `clerk` prop.");
            return (_jsx(SignedOutFallback, { strategy: "hosted", signIn: onUnavailableSignIn, children: children }));
        }
        return _jsx(ClerkAuth, { config: config, children: children });
    }
    return _jsx(PersonaAuth, { children: children });
}
/** How long a provisional strategy waits before each re-read of the platform's
 *  answer: capped backoff, then a hard stop (about a minute in all). */
export const PROVISIONAL_STRATEGY_RETRY_DELAYS_MS = Object.freeze([1_000, 2_000, 4_000, 8_000, 16_000, 30_000]);
/** A platform-served portal with no resolved boot above it (`skipBootGate`, or
 *  the layer mounted directly): read the strategy from the platform's own
 *  resolve (the client's cached read), never from a prop.
 *
 *  It never goes back to loading. Until the first answer it is loading; a
 *  failure before any answer settles on the platform default (`hosted`)
 *  PROVISIONALLY, and the first real answer replaces that exactly once. After
 *  a real answer it is final. So the layer changes at most twice in a page's
 *  life — a layer that swapped on every refetch would remount the sign-in
 *  client, which wakes every reader, which refetches the resolve: the
 *  2026-07-29 storm class.
 *
 *  While the guess is provisional it keeps asking — nothing else may (a page
 *  with no other resolve reader, e.g. the CLI's persona preview with a custom
 *  sign-in button): re-reads on {@link PROVISIONAL_STRATEGY_RETRY_DELAYS_MS},
 *  then stops; and a sign-in attempt with no hosted connection re-reads at
 *  once instead of doing nothing. Re-reads never touch the mounted layer
 *  until a real answer arrives. */
function PlatformStrategyAuth({ children }) {
    const boot = useBootstrap();
    const refetchRef = useRef(boot.refetch);
    useEffect(() => {
        refetchRef.current = boot.refetch;
    });
    const retriesRef = useRef(0);
    const settledRef = useRef(null);
    const settled = settledRef.current;
    if (boot.data && (settled === null || settled.provisional)) {
        settledRef.current = {
            strategy: boot.data.environment?.authStrategy ?? "hosted",
            provisional: false,
        };
    }
    else if (settled === null && !boot.isLoading) {
        settledRef.current = { strategy: "hosted", provisional: true };
    }
    const provisional = settledRef.current?.provisional === true;
    // One timer at a time: each failed re-read commits (loading → settled),
    // which re-arms this for the next delay; a real answer ends it.
    useEffect(() => {
        if (!provisional || boot.isLoading)
            return undefined;
        const delay = PROVISIONAL_STRATEGY_RETRY_DELAYS_MS[retriesRef.current];
        if (delay === undefined)
            return undefined;
        const timer = setTimeout(() => {
            retriesRef.current += 1;
            void refetchRef.current();
        }, delay);
        return () => clearTimeout(timer);
    }, [provisional, boot.isLoading, boot.error]);
    const reResolveNow = useCallback(() => {
        void refetchRef.current();
    }, []);
    if (settledRef.current === null) {
        return _jsx(LoadingAuth, { strategy: "hosted", children: children });
    }
    return (_jsx(StrategyAuth, { strategy: settledRef.current.strategy, onUnavailableSignIn: provisional ? reResolveNow : undefined, children: children }));
}
/* ── FsUserButton ──────────────────────────────────────────────── */
/**
 * The signed-in customer's account menu, with "Manage account" and sign-out.
 * It shows a placeholder while it loads. In a test-persona environment it
 * renders nothing, so render your own account control there.
 *
 * @category Auth
 * @example Account menu in the portal header
 * ```tsx
 * import {
 *   FsLogo,
 *   FsUserButton,
 *   SignedIn,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function PortalHeader() {
 *   return (
 *     <header className="portal-header">
 *       <FsLogo />
 *       <SignedIn>
 *         <FsUserButton />
 *       </SignedIn>
 *     </header>
 *   );
 * }
 * ```
 */
export function FsUserButton() {
    const auth = useFsAuth();
    const [mod, setMod] = useState(null);
    useEffect(() => {
        if (auth.strategy === "hosted") {
            void loadClerk().then((m) => setMod(m));
        }
    }, [auth.strategy]);
    if (auth.strategy !== "hosted")
        return null;
    if (!auth.loaded || !mod) {
        return _jsx("div", { "aria-hidden": true, className: "fs-avatar-skeleton" });
    }
    const UserButton = mod.UserButton;
    // Explicit post-signout landing: back to the portal root, where the app
    // renders its signed-out surface. Without this Clerk falls back to its
    // provider-level default, which is ambiguous on satellite domains.
    return _jsx(UserButton, { afterSignOutUrl: "/" });
}
