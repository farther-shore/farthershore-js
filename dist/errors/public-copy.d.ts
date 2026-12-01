export declare const FS_PUBLIC_ERROR_COPY: {
    /** A failure with no product meaning the visitor can act on. */
    readonly generic: "Something went wrong. Please try again.";
    /** The request never reached the platform (offline, DNS, blocked). */
    readonly connection: "We couldn't connect. Check your internet connection and try again.";
    /** The portal itself cannot reach the platform (deployment config). */
    readonly portalUnavailable: "This portal is temporarily unavailable. Please try again later.";
    /** The visitor's session is no longer accepted. */
    readonly signInAgain: "Your session has ended. Please sign in again.";
};
/** The message the transport gives a non-2xx response that carried no server
 *  message. `toPublicMessage` treats it as "no message" and uses its fallback. */
export declare function statusOnlyErrorMessage(status: number): string;
