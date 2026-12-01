import { type ClientContext } from "./config.js";
import type { GatewayContextToken } from "./types.js";
export interface CoreRequest {
    method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    path: string;
    query?: Record<string, string | number | undefined | null>;
    body?: unknown;
    /** "session" attaches the consumer session bearer; "none" is for public
     *  endpoints (resolve/discover). Defaults to "session". */
    auth?: "session" | "none";
    /** When `false`, a tolerated `401` on this (authed) read does NOT trigger the
     *  managed auth-layer recovery (`onUnauthorizedManaged` — the hosted-sign-in
     *  redirect / persona sign-out). Use for best-effort `/me` reads that already
     *  swallow a 401 and render a signed-out/unsubscribed surface: re-authing an
     *  already signed-in user can't clear an authorization 401, so the redirect is
     *  futile and loops. `onUnauthorized` (config hook) + `onError` still fire.
     *  Defaults to `true` (a lapsed authed session still bounces to recovery). */
    recoverAuth?: boolean;
    /** Abort signal — when it fires (e.g. a React hook unmounts or its deps
     *  change), the in-flight read rejects with {@link FartherShoreAbortError}. */
    signal?: AbortSignal;
    /**
     * Per-request organization scope. `undefined` inherits the client selection;
     * `null` deliberately omits the organization header without changing that
     * shared selection. Use this for APIs whose documented default-subscription
     * read is intentionally independent of the workspace currently shown in the
     * rest of the portal.
     */
    organizationId?: string | null;
}
/** Issue a Core request, returning the parsed JSON body (typed by the caller).
 *  Adds the consumer session bearer + the host/env/org scoping headers Core
 *  needs, and maps non-2xx to {@link FartherShoreApiError}. */
export declare function coreFetch<T>(ctx: ClientContext, req: CoreRequest, resolvedBearer?: {
    token: string | null;
}): Promise<T>;
/**
 * Mint or reuse a short-lived `fsc_` token for Gateway feature calls made from
 * a signed-in browser session. API-key users never hit this path.
 *
 * SINGLE-FLIGHT (W6.3): concurrent callers for the same identity scope share
 * ONE mint — the first records an in-flight promise on the context that the
 * rest await — so a burst of feature calls doesn't stampede Core. A `refresh`
 * caller bypasses the read cache but still coalesces onto / starts a single
 * mint, so a 401 refresh-retry from many concurrent calls mints once.
 */
export declare function getGatewayContextToken(ctx: ClientContext, opts?: {
    signal?: AbortSignal;
    refresh?: boolean;
}): Promise<GatewayContextToken>;
/** Issue a Gateway (builder-feature) request. Auth is the consumer API key
 *  (`fsk_…`) when present; otherwise the SDK exchanges the signed-in customer
 *  session for a short-lived context token (`fsc_…`). Returns the raw
 *  `Response` so callers can consume any content type; throws
 *  {@link FartherShoreApiError} on non-2xx with the body already read. */
export declare function gatewayFetch(ctx: ClientContext, path: string, init?: RequestInit & {
    apiKey?: string;
}): Promise<Response>;
