// W6.1 — the FsAuthUser normalizer. One typed identity (`FsAuthUser`) over the
// identity shapes the SDK sees. Clerk supplies a rich user object; Core's safe
// persona session view supplies only non-secret identity metadata. SDK-only:
// no platform/contracts dependency.
function str(v) {
    return typeof v === "string" && v.length > 0 ? v : null;
}
/** Read the primary email from either the Clerk-style nested
 *  `primaryEmailAddress.emailAddress` path OR a flat top-level `email`. */
function readEmail(o) {
    const nested = o.primaryEmailAddress;
    if (nested && typeof nested === "object") {
        const email = nested.emailAddress;
        const s = str(email);
        if (s)
            return s;
    }
    return str(o.email);
}
/**
 * Converts a signed-in user object from the sign-in provider, or a test
 * persona's identity, into the SDK's {@link FsAuthUser}.
 *
 * Every named field that is missing or empty becomes `null`. `fullName` falls
 * back to `"<firstName> <lastName>"` when none is supplied. The email is read
 * from `primaryEmailAddress.emailAddress` or a top-level `email`. The original
 * object stays on `raw`.
 *
 * @param raw - The user object to normalize.
 * @returns The normalized user, or `null` when `raw` is not an object (for
 *   example when signed out).
 * @category Auth
 */
export function normalizeAuthUser(raw) {
    if (!raw || typeof raw !== "object")
        return null;
    const o = raw;
    const firstName = str(o.firstName);
    const lastName = str(o.lastName);
    const explicitFull = str(o.fullName);
    const synthesizedFull = [firstName, lastName].filter(Boolean).join(" ") || null;
    return {
        id: str(o.id),
        firstName,
        lastName,
        fullName: explicitFull ?? synthesizedFull,
        email: readEmail(o),
        imageUrl: str(o.imageUrl),
        raw,
    };
}
