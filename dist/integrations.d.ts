import type { ClientContext } from "./config.js";
import { type FsFetchOptions } from "./fetch.js";
export type ManagedIntegrationRequestInit = FsFetchOptions;
/** A frontend-safe handle to one product-declared integration. It never exposes
 * its upstream origin, secret reference, or injection configuration. */
export type ManagedIntegration = {
    fetch(path: string, init?: ManagedIntegrationRequestInit): Promise<Response>;
    /**
     * Fetch-compatible adapter for native SDKs that accept a custom transport.
     * Pair it with {@link url}; it converts the SDK's ordinary Request into the
     * bounded named-integration envelope without exposing the injected secret.
     */
    transport(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
    /** Same-origin reserved base URL for native SDKs. It must be paired with this
     * handle's `transport`; a raw browser fetch to the URL is not authorized. */
    url(path?: string): string;
};
/**
 * Returns the same-origin base URL for one of your business's named
 * integrations. Pair it with the integration's `transport`; a plain browser
 * fetch to this URL is not authorized.
 *
 * @param id - The integration id: lowercase, starting with a letter, using only
 *   letters, digits, `_`, and `-`.
 * @returns The absolute base URL on the current origin.
 * @throws {FartherShoreNetworkError} If `id` is not a valid integration id, or
 *   when called outside the browser (no current origin).
 * @category Client
 */
export declare function integrationUrl(id: string): string;
export declare function createManagedIntegration(ctx: ClientContext, id: string): ManagedIntegration;
