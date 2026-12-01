import { type ReconcileOptions } from "../reconcile.js";
import type { SubscriberDetail } from "../types.js";
export interface UseReconcileAfterCheckoutResult {
    /** True while the poll loop is running. */
    reconciling: boolean;
    /** True once the lifecycle settled; false until then (and if it timed out). */
    settled: boolean;
    /** True once the current reconciliation attempt has finished, whether it
     * settled, timed out, or failed. False before its effect starts and while it
     * is running. */
    finished: boolean;
    /** The freshest subscriber detail read, or null. */
    subscriber: SubscriberDetail | null;
    /** A `me()` throw during the loop, or null. */
    error: Error | null;
    /** Re-run the reconciliation (e.g. a manual "still pending? retry" button). */
    retry: () => void;
}
/**
 * Reconcile the subscriber lifecycle after returning from checkout.
 * Polls `me()` (cache-busted, backed off) until ACTIVE/TRIALING or a timeout.
 *
 * `enabled` (default true) lets a page mount the hook unconditionally but only
 * start the loop when it knows it just returned from checkout (e.g. a
 * `?checkout=success` query flag).
 */
export declare function useReconcileAfterCheckout(options?: ReconcileOptions & {
    enabled?: boolean;
}): UseReconcileAfterCheckoutResult;
