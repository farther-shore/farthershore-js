// Satellite boot planner — decides, BEFORE clerk-js is loaded, what a portal
// on a Clerk satellite domain should do about the cross-domain session
// handshake. clerk-js (v5) auto-redirects a satellite to the primary domain on
// EVERY document load where the origin has no positive `__client_uat` cookie
// (`isSignedOut()` treats an absent cookie as signed out) — which bounces
// every anonymous visitor through the primary sign-in page and back, flashing
// the screen up to three times. The planner replaces that default with:
//
//  - `#fs-sso` in the URL (appended by trusted platform surfaces — e.g. the
//    dashboard's "Open portal" links): the visitor very likely has a primary
//    session, so redirect to the primary sync URL IMMEDIATELY — before
//    clerk-js even loads — and land back signed in. One visible hop.
//  - no hint, no session: keep Clerk out of satellite auto-sync mode for this
//    document load. Public pages render instantly with zero redirects; an
//    explicit "Sign in" click still round-trips through the primary. When
//    nothing in the URL belongs to a sign-in either (`coldAnonymous`), the
//    visitor is signed out by definition — clerk-js itself reads a missing
//    `__client_uat` that way — so the auth layer does not load it at all.
//  - guards: a positive `__client_uat` cookie (local session) → let Clerk run
//    as a satellite. A repeated `#fs-sso` / `__clerk_db_jwt` / `__clerk_synced`
//    return without that cookie is treated as a terminal signed-out local load
//    instead of handing Clerk another chance to bounce.
//
// The sync URLs mirror clerk-js's own builders (core/clerk.ts):
//   development instance: `{signInUrl}?__clerk_satellite_url={here}`
//   production instance:  `https://clerk.{domain}/v1/client/sync?redirect_url={here}`
//
// The dev-portal template's index.html primer duplicates the `#fs-sso` fast
// path inline so platform-served portals redirect before first paint; this
// module is the tested source of truth and the fallback for custom builds.
/** URL fragment trusted platform surfaces append to portal links to request
 *  an immediate silent SSO handshake with the primary domain. */
export const FS_SSO_FRAGMENT = "#fs-sso";
const CLERK_SYNCED = "__clerk_synced";
const CLERK_DB_JWT = "__clerk_db_jwt";
const CLERK_SATELLITE_URL = "__clerk_satellite_url";
const FS_SSO_ATTEMPT_KEY = "fs-sso-attempt-href";
const FS_DB_JWT_ATTEMPT_KEY = "fs-clerk-db-jwt-attempt-href";
const FS_DISABLE_SATELLITE_AUTO_SYNC_FLAG = "__FS_DISABLE_CLERK_SATELLITE_AUTO_SYNC__";
/** Any `__client_uat` cookie (Clerk suffixes the name per publishable key)
 *  with a positive value means this origin already has a Clerk session. */
export function hasClerkSession(cookie) {
    for (const part of cookie.split(";")) {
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
/** Whether the URL carries anything for the sign-in client to act on
 *  (`__clerk_ticket`, `__clerk_handshake`, …), in the query or the fragment. */
function hasClerkUrlState(url) {
    return url.search.includes("__clerk") || url.hash.includes("__clerk");
}
function instanceTypeOf(publishableKey) {
    return publishableKey.startsWith("pk_live_") ? "production" : "development";
}
function cleanSsoHint(url) {
    const clean = new URL(url.toString());
    if (clean.hash === FS_SSO_FRAGMENT)
        clean.hash = "";
    return clean.toString();
}
function cleanDbJwtTransfer(url) {
    const clean = new URL(url.toString());
    clean.searchParams.delete(CLERK_DB_JWT);
    return clean.toString();
}
function cleanSyncedMarker(url) {
    const clean = new URL(url.toString());
    clean.searchParams.delete(CLERK_SYNCED);
    return clean.toString();
}
/** Mirrors clerk-js `#buildSyncUrlForDevelopmentInstances` /
 *  `#buildSyncUrlForProductionInstances` (incl. the `clerk.` prefix its
 *  `domain` getter adds on production instances). */
function buildSyncUrl(instanceType, cleanedHref, signInUrl, satelliteDomain) {
    try {
        if (instanceType === "development") {
            const url = new URL(signInUrl);
            url.searchParams.set(CLERK_SATELLITE_URL, cleanedHref);
            return url.toString();
        }
        const domain = satelliteDomain.startsWith("clerk.")
            ? satelliteDomain
            : `clerk.${satelliteDomain}`;
        const url = new URL("/v1/client/sync", `https://${domain}`);
        url.searchParams.set("redirect_url", cleanedHref);
        return url.toString();
    }
    catch {
        return null;
    }
}
/** Pure decision: exported for tests (not part of the package surface). */
export function planSatelliteBoot(input) {
    const { href, referrer, cookie, publishableKey, signInUrl, satelliteDomain, ssoAttemptedHref, dbJwtAttemptedHref, } = input;
    // Satellite mode engages only when the full trio resolves (the same
    // condition under which ClerkProvider gets the satellite props).
    if (!publishableKey || !signInUrl || !satelliteDomain) {
        return { action: "none" };
    }
    let url;
    try {
        url = new URL(href);
    }
    catch {
        return { action: "none" };
    }
    // A live session on this origin — clerk-js won't auto-sync, nothing to do.
    if (hasClerkSession(cookie)) {
        return ssoAttemptedHref || dbJwtAttemptedHref
            ? { action: "none", clearSsoAttempt: true, clearDbJwtAttempt: true }
            : { action: "none" };
    }
    // A sync marker without a local satellite session is not a success state.
    // Do not hand this to Clerk in satellite mode: Clerk can strip the marker and
    // immediately try another primary-domain transfer, producing the visible
    // portal → sign-in → portal loop. Load locally as signed-out instead.
    if (url.searchParams.has(CLERK_SYNCED)) {
        return {
            action: "suppress",
            url: cleanSyncedMarker(url),
            clearSsoAttempt: true,
            clearDbJwtAttempt: true,
            disableSatelliteAutoSync: true,
        };
    }
    // Clerk development instances can bounce back with `__clerk_db_jwt` while
    // transferring auth from the primary domain to the satellite. Let Clerk
    // consume the first transfer, but bound the failure mode: if the same tab
    // returns to the same clean URL with another transfer and still has no local
    // session, suppress auto-sync instead of looping sign-in forever.
    if (url.searchParams.has(CLERK_DB_JWT)) {
        const cleanedHref = cleanDbJwtTransfer(url);
        if (dbJwtAttemptedHref === cleanedHref) {
            return {
                action: "suppress",
                url: cleanedHref,
                clearDbJwtAttempt: true,
                disableSatelliteAutoSync: true,
            };
        }
        return { action: "none", rememberDbJwtAttemptHref: cleanedHref };
    }
    // Clerk strips `__clerk_db_jwt` after attempting the development-instance
    // transfer. If that clean return still has no local satellite session, the
    // transfer failed. Do not let the primary referrer rule below re-enable
    // satellite auto-sync, or the browser loops portal -> sign-in -> portal.
    if (dbJwtAttemptedHref && dbJwtAttemptedHref === cleanDbJwtTransfer(url)) {
        return {
            action: "suppress",
            url: url.toString(),
            clearDbJwtAttempt: true,
            disableSatelliteAutoSync: true,
        };
    }
    if (ssoAttemptedHref && ssoAttemptedHref === cleanSsoHint(url)) {
        url.hash = "";
        return {
            action: "suppress",
            url: url.toString(),
            clearSsoAttempt: true,
            disableSatelliteAutoSync: true,
        };
    }
    if (url.hash === FS_SSO_FRAGMENT) {
        url.hash = "";
        const cleanedHref = url.toString();
        const syncUrl = buildSyncUrl(instanceTypeOf(publishableKey), cleanedHref, signInUrl, satelliteDomain);
        // Unbuildable sync URL (malformed signInUrl): fall through to clerk-js's
        // own sync rather than navigating somewhere broken.
        if (syncUrl)
            return { action: "redirect", url: syncUrl, cleanedHref };
        return { action: "none" };
    }
    // Returning from the primary (sign-in / sync flows that didn't tag the URL):
    // let clerk-js complete its own handshake.
    try {
        if (referrer && new URL(referrer).origin === new URL(signInUrl).origin) {
            return { action: "none" };
        }
    }
    catch {
        /* unparseable referrer — ignore */
    }
    return {
        action: "suppress",
        url: url.toString(),
        disableSatelliteAutoSync: true,
        ...(hasClerkUrlState(url) ? {} : { coldAnonymous: true }),
    };
}
let executed = null;
function readSsoAttemptedHref() {
    try {
        return window.sessionStorage.getItem(FS_SSO_ATTEMPT_KEY);
    }
    catch {
        return null;
    }
}
function writeSsoAttemptedHref(href) {
    try {
        window.sessionStorage.setItem(FS_SSO_ATTEMPT_KEY, href);
    }
    catch {
        /* storage unavailable — the normal Clerk flow still runs */
    }
}
function clearSsoAttemptedHref() {
    try {
        window.sessionStorage.removeItem(FS_SSO_ATTEMPT_KEY);
    }
    catch {
        /* storage unavailable */
    }
}
function readDbJwtAttemptedHref() {
    try {
        return window.sessionStorage.getItem(FS_DB_JWT_ATTEMPT_KEY);
    }
    catch {
        return null;
    }
}
function writeDbJwtAttemptedHref(href) {
    try {
        window.sessionStorage.setItem(FS_DB_JWT_ATTEMPT_KEY, href);
    }
    catch {
        /* storage unavailable — the normal Clerk flow still runs */
    }
}
function clearDbJwtAttemptedHref() {
    try {
        window.sessionStorage.removeItem(FS_DB_JWT_ATTEMPT_KEY);
    }
    catch {
        /* storage unavailable */
    }
}
/** Whether the page's pre-paint handshake primer (the hosted template's
 *  inline script) already settled satellite sync for this document. */
export function readDisableSatelliteAutoSyncFlag() {
    try {
        return (window[FS_DISABLE_SATELLITE_AUTO_SYNC_FLAG] === true);
    }
    catch {
        return false;
    }
}
/** Plan + execute, once per document load (StrictMode double-invoke safe).
 *  Returns whether a redirect to the primary is in flight — callers keep
 *  auth in its loading state so nothing flashes before navigation. */
export function runSatelliteBoot(config) {
    if (typeof window === "undefined")
        return { pendingRedirect: false };
    if (executed)
        return executed;
    executed = { pendingRedirect: false };
    if (readDisableSatelliteAutoSyncFlag()) {
        executed.disableSatelliteAutoSync = true;
    }
    try {
        const plan = planSatelliteBoot({
            href: window.location.href,
            referrer: typeof document !== "undefined" ? document.referrer : "",
            cookie: typeof document !== "undefined" ? document.cookie : "",
            publishableKey: config.publishableKey,
            signInUrl: config.signInUrl,
            satelliteDomain: config.satelliteDomain,
            ssoAttemptedHref: readSsoAttemptedHref(),
            dbJwtAttemptedHref: readDbJwtAttemptedHref(),
        });
        if (plan.action === "suppress") {
            window.history.replaceState(window.history.state, "", plan.url);
            if (plan.clearSsoAttempt)
                clearSsoAttemptedHref();
            if (plan.clearDbJwtAttempt)
                clearDbJwtAttemptedHref();
            if (plan.disableSatelliteAutoSync) {
                executed.disableSatelliteAutoSync = true;
            }
            if (plan.coldAnonymous)
                executed.coldAnonymous = true;
        }
        else if (plan.action === "redirect") {
            // Strip the hint first so the URL the primary sends us back to (and
            // the one in history, should navigation be interrupted) is clean.
            window.history.replaceState(window.history.state, "", plan.cleanedHref);
            writeSsoAttemptedHref(plan.cleanedHref);
            window.location.replace(plan.url);
            executed = { pendingRedirect: true };
        }
        else {
            if (plan.clearSsoAttempt)
                clearSsoAttemptedHref();
            if (plan.clearDbJwtAttempt)
                clearDbJwtAttemptedHref();
            if (plan.disableSatelliteAutoSync) {
                executed.disableSatelliteAutoSync = true;
            }
            if (plan.rememberDbJwtAttemptHref) {
                writeDbJwtAttemptedHref(plan.rememberDbJwtAttemptHref);
            }
        }
    }
    catch {
        /* never let boot planning break rendering */
    }
    return executed;
}
