// Visitor-facing copy for failures the SDK cannot describe in product terms.
//
// A portal visitor reads these. They say what happened and what the visitor can
// do about it, and nothing about how the platform is built: no service names,
// no providers, no transport detail. The underlying failure stays on the error
// object (`cause`, `body`) for developers and is never rendered.
//
// Internal module: the package exposes `toPublicMessage`, not these strings.
export const FS_PUBLIC_ERROR_COPY = {
    /** A failure with no product meaning the visitor can act on. */
    generic: "Something went wrong. Please try again.",
    /** The request never reached the platform (offline, DNS, blocked). */
    connection: "We couldn't connect. Check your internet connection and try again.",
    /** The portal itself cannot reach the platform (deployment config). */
    portalUnavailable: "This portal is temporarily unavailable. Please try again later.",
    /** The visitor's session is no longer accepted. */
    signInAgain: "Your session has ended. Please sign in again.",
};
/** The message the transport gives a non-2xx response that carried no server
 *  message. `toPublicMessage` treats it as "no message" and uses its fallback. */
export function statusOnlyErrorMessage(status) {
    return `Request failed (${status})`;
}
