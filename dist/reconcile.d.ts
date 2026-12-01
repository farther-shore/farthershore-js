import type { FartherShoreClient } from "./client.js";
import type { SubscriberContext, SubscriberDetail } from "./types.js";
export interface ReconcileOptions {
    /** Max number of `me()` reads before giving up.
     *  @default 6 */
    maxAttempts?: number;
    /** Base backoff delay in ms (doubles each attempt, capped at `maxDelayMs`).
     *  @default 600 */
    baseDelayMs?: number;
    /** Backoff ceiling in ms.
     *  @default 5000 */
    maxDelayMs?: number;
    /** Decides whether the subscription has settled. Defaults to `ACTIVE` or
     *  `TRIALING` (read from `subscriptionLifecycle`, else `status`). */
    isSettled?: (subscriber: SubscriberDetail | null) => boolean;
    /** Stops waiting early (e.g. on component unmount). The result then reports
     *  `settled: false`. */
    signal?: AbortSignal;
}
export interface ReconcileResult {
    /** True when the lifecycle settled within the attempt budget. */
    settled: boolean;
    /** The last subscriber detail read (the freshest snapshot, settled or not). */
    subscriber: SubscriberDetail | null;
    /** The full last `me()` context (null when signed out / no subscriber). */
    context: SubscriberContext | null;
    /** How many `me()` reads were issued. */
    attempts: number;
}
/**
 * Waits for a subscription to become active after the customer returns from
 * checkout. Activation lands shortly after the redirect, so this re-reads the
 * subscriber with backoff until it settles.
 *
 * Each attempt clears the client's read cache and calls `client.me()`. By
 * default the subscription is settled when it is `ACTIVE` or `TRIALING`.
 * Running out of attempts does not reject; check `settled` on the result.
 *
 * @param client - The client (only `me` and `invalidate` are used).
 * @param options - Attempt count, backoff, settle check, and abort signal.
 * @returns The outcome: whether it settled, the latest subscriber and context,
 *   and how many reads were made.
 * @throws Whatever `client.me()` throws; read errors are not retried.
 * @category Billing
 */
export declare function reconcileAfterCheckout(client: Pick<FartherShoreClient, "me" | "invalidate">, options?: ReconcileOptions): Promise<ReconcileResult>;
