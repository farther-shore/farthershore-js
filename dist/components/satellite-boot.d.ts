/** URL fragment trusted platform surfaces append to portal links to request
 *  an immediate silent SSO handshake with the primary domain. */
export declare const FS_SSO_FRAGMENT = "#fs-sso";
export interface SatelliteBootInput {
    /** Full current URL (window.location.href). */
    href: string;
    /** document.referrer ("" when absent). */
    referrer: string;
    /** document.cookie. */
    cookie: string;
    publishableKey: string;
    signInUrl?: string;
    /** Resolved satellite domain (config or host-derived). */
    satelliteDomain?: string;
    /** The URL this tab already tried to silently SSO into via `#fs-sso`. */
    ssoAttemptedHref?: string | null;
    /** The URL this tab already tried to complete via Clerk's dev-browser
     *  `__clerk_db_jwt` transfer. */
    dbJwtAttemptedHref?: string | null;
}
export type SatelliteBootPlan = {
    action: "none";
    clearSsoAttempt?: true;
    clearDbJwtAttempt?: true;
    rememberDbJwtAttemptHref?: string;
    disableSatelliteAutoSync?: true;
} | {
    /** Rewrite the URL before Clerk loads. */
    action: "suppress";
    url: string;
    /** Clear the one-shot `#fs-sso` retry marker after applying the plan. */
    clearSsoAttempt?: true;
    clearDbJwtAttempt?: true;
    disableSatelliteAutoSync?: true;
    /** No session and no sign-in in progress: signed out, no client needed. */
    coldAnonymous?: true;
} | {
    /** Navigate to the primary sync URL now (before clerk-js loads). */
    action: "redirect";
    url: string;
    /** Current URL with the `#fs-sso` hint stripped — what the primary
     *  should send the visitor back to (and what history should show). */
    cleanedHref: string;
};
/** Any `__client_uat` cookie (Clerk suffixes the name per publishable key)
 *  with a positive value means this origin already has a Clerk session. */
export declare function hasClerkSession(cookie: string): boolean;
/** Pure decision: exported for tests (not part of the package surface). */
export declare function planSatelliteBoot(input: SatelliteBootInput): SatelliteBootPlan;
interface SatelliteBootResult {
    pendingRedirect: boolean;
    disableSatelliteAutoSync?: boolean;
    /** This document has no session and no sign-in in progress. */
    coldAnonymous?: boolean;
}
/** Whether the page's pre-paint handshake primer (the hosted template's
 *  inline script) already settled satellite sync for this document. */
export declare function readDisableSatelliteAutoSyncFlag(): boolean;
/** Plan + execute, once per document load (StrictMode double-invoke safe).
 *  Returns whether a redirect to the primary is in flight — callers keep
 *  auth in its loading state so nothing flashes before navigation. */
export declare function runSatelliteBoot(config: {
    publishableKey: string;
    signInUrl?: string;
    satelliteDomain?: string;
}): SatelliteBootResult;
export {};
