import type { FsAuthUser } from "./types.js";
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
export declare function normalizeAuthUser(raw: unknown): FsAuthUser | null;
