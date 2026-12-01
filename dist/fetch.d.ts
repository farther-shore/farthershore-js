import type { ClientContext } from "./config.js";
/** Options for {@link fsFetch}. */
export interface FsFetchOptions {
    /** HTTP method for the upstream call. Defaults to `GET`. */
    method?: string;
    /** Browser-controlled headers. The named integration allowlists them. */
    headers?: Record<string, string>;
    /** Browser-controlled query parameters. The named integration allowlists
     * each name; secret injection parameters remain server-owned. */
    query?: Record<string, string>;
    /** Optional, explicitly typed request body. The named integration's bounded
     * body declaration is enforced by the gateway. */
    body?: {
        kind: "json";
        value: unknown;
    } | {
        kind: "text";
        value: string;
    };
    /** Abort signal — cancels the in-flight secure fetch (and the token mint). */
    signal?: AbortSignal;
}
/** The validated request envelope sent by the Frontend SDK. */
export interface FsSecureFetchEnvelope {
    integrationId: string;
    path: string;
    method: string;
    headers?: Record<string, string>;
    query?: Record<string, string>;
    body?: {
        kind: "json";
        value: unknown;
    } | {
        kind: "text";
        value: string;
    };
}
/**
 * Validate + serialize the secure-fetch envelope to a JSON string, enforcing
 * the SAME invariants the gateway trusts (a hand-mirror of the contracts
 * `serializeSecureFetchEnvelope`, kept contracts-free for the published bundle):
 *   - integration ids and request paths are strict relative identifiers;
 *   - method is in the fixed safe allowlist;
 *   - headers and text bodies are bounded and CR/LF safe.
 * A violation throws HERE, client-side, BEFORE the request crosses the wire.
 */
export declare function serializeFsSecureFetchEnvelope(e: FsSecureFetchEnvelope): string;
/**
 * The named-integration secure-fetch primitive. Serializes the envelope, mints the
 * `fsc_` context token (reusing {@link getGatewayContextToken}), POSTs it
 * same-origin to `/_fs/secure/fetch`, and self-heals a stale token with ONE
 * 401 refresh-retry (copied from `gatewayFetch`). A non-2xx gateway response is
 * mapped to the typed {@link makeApiError} family (for example,
 * `api_key_cannot_use_secret_inject` or the staged-rollout
 * `frontend_integration_unavailable`), so a builder catches a meaningful
 * error, not a raw status.
 *
 * Once compiled integration artifacts are available, returns the gateway's
 * bounded policy-projected response. Until then the gateway fails closed.
 */
export declare function fsFetch(ctx: ClientContext, integrationId: string, path: string, opts?: FsFetchOptions): Promise<Response>;
