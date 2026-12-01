// Checkout-return reconciliation (W8.4).
//
// After a subscriber returns from a Stripe Checkout, the webhook that activates
// the subscription lands asynchronously — so an immediate `me()` can still show
// the pre-checkout lifecycle (ONBOARDING / no subscriber). `reconcileAfterCheckout`
// invalidates the read cache and re-reads `me()` on an exponential backoff until
// the lifecycle settles (default: ACTIVE or TRIALING) or it runs out of attempts.
//
// Pure-ish: it depends only on the client's `invalidate()` + `me()` and a clock,
// so it is testable with fake timers and reusable from any host (the React hook
// `useReconcileAfterCheckout` wraps it).
/** A subscriber lifecycle is considered "settled" past webhook lag when it is
 *  ACTIVE or TRIALING (a paid/trial subscription is live). The billing-driven
 *  `subscriptionLifecycle` is the authoritative source for TRIALING (the coarse
 *  `status` enum is only ONBOARDING|ACTIVE|SUSPENDED and never carries TRIALING),
 *  so gate on it first and fall back to `status`. Override via
 *  {@link ReconcileOptions.isSettled}. */
function defaultIsSettled(sub) {
    const s = (sub?.subscriptionLifecycle ?? sub?.status ?? "").toUpperCase();
    return s === "ACTIVE" || s === "TRIALING";
}
const sleep = (ms, signal) => new Promise((resolve) => {
    if (ms <= 0)
        return resolve();
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
        clearTimeout(t);
        resolve();
    }, { once: true });
});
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
export async function reconcileAfterCheckout(client, options = {}) {
    const maxAttempts = Math.max(1, options.maxAttempts ?? 6);
    const baseDelayMs = options.baseDelayMs ?? 600;
    const maxDelayMs = options.maxDelayMs ?? 5000;
    const isSettled = options.isSettled ?? defaultIsSettled;
    const { signal } = options;
    let context = null;
    let subscriber = null;
    let attempts = 0;
    for (let i = 0; i < maxAttempts; i++) {
        if (signal?.aborted)
            break;
        // Bust the cached snapshot so each attempt is a genuine network re-read —
        // the whole point is to observe the webhook landing.
        client.invalidate();
        context = await client.me({ ...(signal ? { signal } : {}) });
        subscriber = context?.subscriber ?? null;
        attempts++;
        if (isSettled(subscriber)) {
            return { settled: true, subscriber, context, attempts };
        }
        // No more attempts left — don't sleep, just exit unsettled.
        if (i === maxAttempts - 1 || signal?.aborted)
            break;
        const delay = Math.min(baseDelayMs * 2 ** i, maxDelayMs);
        await sleep(delay, signal);
    }
    return { settled: false, subscriber, context, attempts };
}
