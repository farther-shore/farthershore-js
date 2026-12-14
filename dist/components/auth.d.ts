import { type ReactNode } from "react";
import type { AuthStrategy } from "../types.js";
import { useFsAuth, useOptionalFsAuth } from "../react/mounted-context.js";
import type { FsAuth } from "../react/mounted-types.js";
export type { FsAuth };
export { useFsAuth, useOptionalFsAuth };
/** Clerk connection config — public values, baked per environment (e.g. from
 *  VITE_CLERK_* vars). `satelliteDomain` defaults to the current host minus its
 *  first label (`aurora.farthershore.io` → `farthershore.io`). Satellite mode
 *  engages only when the full trio resolves; otherwise single-domain Clerk. */
export interface FsClerkConfig {
    publishableKey: string;
    signInUrl?: string;
    /** The hosted SIGN-UP page. Derived from {@link signInUrl} when the platform
     *  did not inject one (see {@link deriveSignUpUrl}), so a "Get started" CTA
     *  works on an already-deployed edge with no new secret. */
    signUpUrl?: string;
    satelliteDomain?: string;
}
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
export declare function SignedIn({ children, }: {
    /** Shown only to a signed-in customer. */
    children: ReactNode;
}): import("react").JSX.Element | null;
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
export declare function SignedOut({ children, }: {
    /** Shown only to a signed-out visitor, once sign-in has loaded. */
    children: ReactNode;
}): import("react").JSX.Element | null;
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
export declare function AuthLoading({ children, }: {
    /** Shown only while sign-in is initializing. */
    children: ReactNode;
}): import("react").JSX.Element | null;
/** What a sign-in control calls: the managed sign-in layer's sign-in and
 *  sign-up, safe to pass straight to `onClick`. */
export interface FsSignInControls {
    /** Start the platform's sign-in (hosted → the hosted sign-in page, returning
     *  here; test personas → the CLI guidance). */
    signIn(): void;
    /** Start the platform's sign-up — for "Get started" / "Sign up" CTAs. */
    signUp(): void;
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
export declare function useFsSignIn(): FsSignInControls;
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
export declare function FsSignInButton({ className, children, }: {
    /**
     * Replaces the button's class names.
     * @default "fs-btn fs-btn--cta fs-btn--sm"
     */
    className?: string;
    /**
     * The button label.
     * @default "Sign in"
     */
    children?: ReactNode;
}): import("react").JSX.Element;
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
export declare function FsSignOutButton({ className, children, }: {
    /**
     * Replaces the button's class names.
     * @default "fs-btn fs-btn--outline fs-btn--sm"
     */
    className?: string;
    /**
     * The button label.
     * @default "Sign out"
     */
    children?: ReactNode;
}): import("react").JSX.Element;
/** Finding L8 (a) — the query parameter carrying the BUSINESS identity to the
 *  hosted (platform-domain) auth page, so it can brand its card with the
 *  business instead of the platform. The value is the portal host: it is the
 *  canonical key of core's unauthenticated `GET /portal/public/resolve?host=`,
 *  which is the only thing the hosted page trusts for presentation metadata. */
export declare const BUSINESS_BRAND_PARAM = "fs_portal";
/** Append {@link BUSINESS_BRAND_PARAM} to a hosted-auth URL. A no-op for an
 *  empty host or an unparseable URL — branding is never worth breaking auth. */
export declare function withBusinessBrandParam(url: string, host: string): string;
/** The hosted sign-UP URL implied by a sign-IN URL: the last path segment
 *  swapped to `sign-up` (query + hash preserved). This is what makes
 *  `FS_CLERK_SIGN_UP_URL` OPTIONAL on the site-shell worker — already-deployed
 *  edges keep working. Returns undefined when there is nothing to derive from. */
export declare function deriveSignUpUrl(signInUrl: string | undefined): string | undefined;
/** The hosted sign-in URL for the DEGRADED path (clerk-js never loaded):
 *  the primary's sign-in page with a `redirect_url` back to the current page —
 *  the same query Clerk's own hosted pages use, so completing sign-in returns
 *  here and the next load gets a fresh shot at a working clerk-js. */
export declare function hostedSignInUrl(signInUrl: string, returnTo: string): string;
/** The sign-UP twin of {@link hostedSignInUrl} for the degraded path. */
export declare function hostedSignUpUrl(signUpUrl: string, returnTo: string): string;
/** @internal Navigation seam so tests can observe the degraded sign-in without
 *  fighting jsdom's non-configurable `window.location`. */
export declare const _navigate: {
    to(url: string): void;
    /** Same seam for the satellite session recovery's reload — jsdom's
     *  `window.location.reload` is non-configurable, so tests observe it here. */
    reload(): void;
};
/** Resolve the hosted sign-in connection. On a platform-served portal it is
 *  ONLY the platform-injected `window.__FS_CONFIG__.clerk`: a builder's key
 *  override would sign visitors in against an instance the platform does not
 *  accept. Elsewhere (local development, tests) an explicit config (host prop
 *  / VITE vars) wins over the injected one. Exported for tests — not part of
 *  the package surface. */
export declare function resolveClerkConfig(explicit: FsClerkConfig | undefined): FsClerkConfig | undefined;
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
export declare function RequestScopedFsAuth({ organizationId, children, }: {
    /** The organization whose roles and permissions apply inside. Pass `null`
     *  for the account's default subscription. */
    organizationId: string | null;
    /** The content that should use those roles and permissions. */
    children: ReactNode;
}): import("react").JSX.Element;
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
export declare function FsAuthProvider({ strategy, clerk, children, }: {
    /** Local development and tests only; defaults to the resolved
     *  environment's strategy (else `"hosted"`). */
    strategy?: AuthStrategy;
    /** Local development and tests only: the hosted sign-in connection. */
    clerk?: FsClerkConfig;
    /** Your app. Everything inside can read the sign-in state. */
    children: ReactNode;
}): import("react").JSX.Element;
/** How long a provisional strategy waits before each re-read of the platform's
 *  answer: capped backoff, then a hard stop (about a minute in all). */
export declare const PROVISIONAL_STRATEGY_RETRY_DELAYS_MS: readonly number[];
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
export declare function FsUserButton(): import("react").JSX.Element | null;
