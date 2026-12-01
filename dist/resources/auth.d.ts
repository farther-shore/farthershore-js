import { type ClientContext } from "../config.js";
import type { GatewayContextToken, Session } from "../types.js";
export interface AuthResource {
    /** The current session (authenticated identity + a light subscriber slice).
     * Bearer subjects confirm remembered workspace ownership before subscriber
     * reads. Cookie-backed persona identity discovery remains unscoped until
     * ownership is confirmed. Same-person sessions restore their saved choice.
     * A different, signed-out, or unidentifiable session discards the saved choice.
     * Subsequent reads use the confirmed or explicitly selected workspace.
     * Resolves to `{ authenticated: false }` on 401, or cookie-session 403.
     * Bearer access denials throw without discarding workspace ownership.
     * Test-persona identity comes from the verified HttpOnly cookie; no
     * persona bearer is exposed to browser JavaScript. */
    getSession(opts?: {
        signal?: AbortSignal;
    }): Promise<Session>;
    /** Revoke the server-owned persona browser session and clear local auth
     * caches. Hosted-sign-in environments sign out through the managed sign-in
     * layer (`<FsSignOutButton>`). */
    signOut(): Promise<void>;
    /** Set a session bearer directly — for a standalone client (tests,
     *  scripts). A portal the platform serves gets its session from the managed
     *  sign-in layer. */
    setToken(token: string | null): void;
    /** Mint a short-lived Gateway bearer from the current authenticated browser
     * session. In persona environments Core authenticates this with the
     * same-origin HttpOnly cookie. */
    gatewayContextToken(opts?: {
        signal?: AbortSignal;
        refresh?: boolean;
    }): Promise<GatewayContextToken>;
}
export declare function createAuthResource(ctx: ClientContext): AuthResource;
