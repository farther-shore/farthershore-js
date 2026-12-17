"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// PaymentRequiredGate — the hard stop when a failed payment has cut access.
//
// Mounted by <FartherShoreRoot>, never by the host app. When a subscriber is
// `blocked` — Stripe exhausted its payment retries (`unpaid`) or the account
// was suspended — the edge is already refusing every call — so rendering the
// app would show a UI whose every action fails with no explanation. This
// replaces it with one thing: the way to pay.
//
// A CANCELLED subscription is deliberately NOT gated here (paymentHealth
// returns the distinct `cancelled` state). Nothing is owed — a free-plan
// cancel has no billing customer at all, so "update your payment method" is
// both the wrong remedy and a dead end ("No billing customer on file").
// Gating it also covered the plans route, stranding the subscriber with no
// way to resubscribe (stage incident, tidepool 2026-09-02). The app's own
// subscription-state handling owns that UX: customers can keep browsing and
// choose a replacement plan on the host's billing route.
//
// WHY A REDIRECT AND NOT A BANNER: a banner assumes the rest of the app still
// works. Here it does not. Blocking the app and sending them straight to
// Stripe's portal is both the honest state and the shortest path back.
//
// THE LOOP GUARD IS LOAD-BEARING. Auto-redirect plus "still unpaid on return"
// is an infinite bounce — a total lockout, strictly worse than the dead end
// this exists to prevent. A subscriber who reaches Stripe and backs out
// without paying comes back still blocked; auto-redirecting them again would
// trap them with no way to even read the page. So the auto-redirect fires at
// most ONCE per browser session (sessionStorage), and after that the gate
// stands still with a manual button. They can always leave, read, or retry on
// purpose.
//
// a11y: role="alert" — this is assertive; it gates everything.
import { useEffect, useRef, useState } from "react";
import { useReadScope } from "../react/index.js";
import { useOptionalFsAuth } from "../react/mounted-context.js";
import { useAsync } from "../react/use-async.js";
import { paymentHealth } from "../format/catalog-display.js";
import { toPublicMessage } from "../errors/index.js";
import { makeSafe } from "./safe.js";
import { ManagedPending } from "./skeleton.js";
/** One auto-redirect per tab. Survives the checkout round-trip; dies with the tab. */
const AUTO_REDIRECT_KEY = "fs.paymentGate.autoRedirected";
function alreadyAutoRedirected() {
    try {
        return sessionStorage.getItem(AUTO_REDIRECT_KEY) === "1";
    }
    catch {
        // Private mode / storage disabled — treat as "already redirected" so the
        // gate degrades to the manual button rather than risking a loop.
        return true;
    }
}
/**
 * Persist the once-per-tab marker. Returns whether it actually stuck.
 *
 * The caller must not redirect on `false`. `getItem` succeeding does not imply
 * `setItem` will — quota exhaustion and some private-mode implementations are
 * readable but not writable — and swallowing that failure was the loop this
 * guard exists to prevent: no marker is stored, the subscriber returns from
 * checkout, and the effect bounces them straight back with no way to reach the
 * manual button.
 */
function markAutoRedirected() {
    try {
        sessionStorage.setItem(AUTO_REDIRECT_KEY, "1");
        return true;
    }
    catch {
        return false;
    }
}
function PaymentRequiredGateImpl({ children }) {
    // Under managed auth the subscription read waits for a SIGNED-IN identity.
    // Read before auth settles and it is a guaranteed signed-out miss (no token
    // yet) that holds first paint for a round-trip, then holds AGAIN when the
    // token lands and the read re-runs: two holds and one wasted request on
    // every boot. A signed-out visitor has no subscription to gate, so there is
    // nothing to wait for. Without managed auth (`skipAuth`, a bare provider)
    // there is no auth signal and the read runs as before.
    //
    // "Auth has settled" LATCHES for the life of the gate (state adjusted
    // during render — React's sanctioned pattern): once the first auth decision
    // is in, a strategy re-reading its session never re-holds the app. (The
    // managed strategies keep `loaded`/`signedIn` stable across re-reads
    // themselves; this keeps the gate correct for any auth layer that doesn't.)
    // Whether to read follows the LIVE sign-in: a sign-out stops the reads (no
    // credential to send), and the identity is part of the decision scope, so
    // the next person to sign in gets their own first decision.
    const auth = useOptionalFsAuth();
    const [authSettledOnce, setAuthSettledOnce] = useState(false);
    if (auth?.loaded && !authSettledOnce)
        setAuthSettledOnce(true);
    const authSettled = auth === null || authSettledOnce;
    const readEnabled = auth === null || (authSettledOnce && auth.signedIn);
    const { fs, businessId, organizationId } = useReadScope();
    // The identity is part of the read scope: a different person signing in
    // must never be gated on the previous person's subscription.
    const userId = auth?.user?.id ?? null;
    const { data, isLoading, error: loadError, } = useAsync((signal) => readEnabled ? fs.billing.subscription({ signal }) : Promise.resolve(null), [fs, businessId, organizationId, readEnabled, userId], ["billing", businessId, organizationId, readEnabled, userId]);
    const openBillingPortal = (input) => fs.billing.openBillingPortal(input);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    // Guards against a double-fire in React StrictMode's double-effect.
    const kicked = useRef(false);
    const health = data ? paymentHealth(data) : { state: "ok", cta: null };
    const blocked = health.state === "blocked";
    // Nothing is known yet. Rendering children here commits one frame of a fully
    // interactive app to a subscriber the edge is already refusing — child
    // effects fire, controls are clickable, every request 403s. That flash is
    // precisely what this gate exists to prevent, so hold until the first
    // resolve.
    //
    // Only the FIRST decision per scope holds. Once a read for this workspace
    // has settled — even to "no subscription" — a background refetch (a wake
    // after a plan change, checkout reconciliation polling) keeps rendering what
    // we last knew. Holding on it unmounted the whole app, and everything in
    // it, for a round-trip; during checkout reconciliation that remount
    // restarted the reconcile loop below, which woke this read again.
    const scopeKey = `${fs.context.identityVersion}|${businessId ?? ""}|${organizationId ?? ""}|${userId ?? ""}`;
    const [decidedScope, setDecidedScope] = useState(null);
    if (readEnabled && !isLoading && decidedScope !== scopeKey) {
        setDecidedScope(scopeKey);
    }
    // A sign-out forgets the decision: whoever signs in next — even the same
    // person in the same workspace — gets a fresh first decision, never one
    // frame of the app on a read that was cleared by the sign-out.
    if (!readEnabled && decidedScope !== null)
        setDecidedScope(null);
    const undecided = isLoading && decidedScope !== scopeKey && !data && !loadError;
    async function toBilling() {
        setBusy(true);
        setError(null);
        try {
            const { url } = await openBillingPortal({
                returnUrl: typeof window !== "undefined" ? window.location.href : undefined,
            });
            if (typeof window !== "undefined")
                window.location.href = url;
        }
        catch (err) {
            setError(toPublicMessage(err, "Could not open billing. Please try again."));
            setBusy(false);
        }
    }
    useEffect(() => {
        if (!blocked || kicked.current)
            return;
        if (alreadyAutoRedirected())
            return;
        kicked.current = true;
        // Redirect ONLY if the once-per-tab marker actually persisted. If storage
        // refused the write we cannot guarantee the return trip won't bounce them
        // again, so degrade to the manual button instead.
        if (!markAutoRedirected())
            return;
        void toBilling();
        // Depends on `blocked` ONLY, by design: re-running when `toBilling`'s
        // identity changes is exactly the bounce this guards against. The
        // `kicked` ref + sessionStorage make a second fire a no-op regardless.
    }, [blocked, toBilling]);
    // Hold the first paint rather than flash a dead app (see `undecided`). The
    // hold is the Root's single pending view, never a blank frame.
    if (!authSettled)
        return _jsx(ManagedPending, {});
    if (!readEnabled)
        return _jsx(_Fragment, { children: children });
    if (undecided)
        return _jsx(ManagedPending, {});
    // A FAILED read renders children on purpose. Failing closed here would lock
    // every paying subscriber out of the product whenever core has a blip —
    // strictly worse than the narrow case this gate covers.
    if (!blocked)
        return _jsx(_Fragment, { children: children });
    return (_jsxs("section", { className: "fs-card fs-payment-gate", role: "alert", children: [_jsx("div", { className: "fs-card__head", children: _jsx("h2", { className: "fs-card__title", children: "Payment required" }) }), _jsx("p", { className: "fs-card__note", children: health.cta }), _jsx("button", { type: "button", className: "fs-btn fs-btn--primary", disabled: busy, onClick: () => void toBilling(), children: busy ? "Opening billing…" : "Update payment method" }), error && (_jsx("p", { className: "fs-error", "aria-live": "polite", children: error }))] }));
}
/**
 * Error-boundaried: if this gate itself throws, the host sees a contained box.
 * A throw here must never be able to blank the page — that would strand a
 * subscriber who is already unable to pay.
 */
export const PaymentRequiredGate = makeSafe("Payment required", PaymentRequiredGateImpl);
