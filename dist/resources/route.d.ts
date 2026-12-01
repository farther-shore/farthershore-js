import type { ClientContext } from "../config.js";
export type RouteRequestInit = RequestInit & {
    apiKey?: string;
};
/** A `GET` response plus the throttle snapshot read off its `X-RateLimit-*`
 *  headers (W8.5). `remaining`/`resetAt` are null when the gateway didn't send
 *  them. The same snapshot also updates the client's `rateLimit` store. */
export interface RouteResponseMeta<T> {
    data: T;
    rateLimit: {
        remaining: number | null;
        resetAt: Date | null;
    };
}
export interface RouteResource {
    /** Raw gateway call — returns the `Response` for any content type. */
    fetch(path: string, init?: RouteRequestInit): Promise<Response>;
    /** `GET path` → parsed JSON. */
    get<T = unknown>(path: string, init?: RouteRequestInit): Promise<T>;
    /** `GET path` → parsed JSON PLUS the `X-RateLimit-*` snapshot read off the
     *  live response before it's discarded (W8.5). Also publishes the snapshot to
     *  the client's `rateLimit` store. */
    getWithMeta<T = unknown>(path: string, init?: RouteRequestInit): Promise<RouteResponseMeta<T>>;
    /** `POST path` with a JSON body → parsed JSON. */
    post<T = unknown>(path: string, body?: unknown, init?: RouteRequestInit): Promise<T>;
    /** `PUT path` with a JSON body → parsed JSON. */
    put<T = unknown>(path: string, body?: unknown, init?: RouteRequestInit): Promise<T>;
    /** `PATCH path` with a JSON body → parsed JSON. */
    patch<T = unknown>(path: string, body?: unknown, init?: RouteRequestInit): Promise<T>;
    /** `DELETE path` → parsed JSON (or undefined on 204). */
    delete<T = void>(path: string, init?: RouteRequestInit): Promise<T>;
}
/** Record the gateway response's rate-limit snapshot on the context and notify
 *  the `useRouteRateLimit` subscribers, if a change occurred. A response with no
 *  `X-RateLimit-*` headers leaves the last snapshot untouched (the most recent
 *  KNOWN budget stays useful). Pure side-effect; SSR-safe. */
export declare function publishRateLimit(ctx: ClientContext, headers: Headers): void;
export declare function createRouteResource(ctx: ClientContext): RouteResource;
