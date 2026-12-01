"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// OnboardingView — handles the transient onboarding "billing is still being set
// up, retry" state (W10.5). When the subscriber context read returns a
// BILLING_NOT_CONFIGURED deny (a plan's Stripe billing is mid-provisioning right
// after signup), this surfaces a friendly "setting up" panel with a Retry that
// re-reads /me — instead of leaking a raw error or a permanent dead end. Once
// the read succeeds (subscriber present), it renders its `children` (the actual
// dashboard); while the user is signed out / has no subscriber it renders the
// `signedOut` fallback (or nothing). Self-managed under <FartherShoreRoot>.
//
// a11y: the transient panel is role="status" + aria-live="polite" so the
// "setting up / retrying" state is announced; Retry carries an accessible name +
// busy state.
import { useEffect, useRef, useState } from "react";
import { useMe, useReadScope, useReconcileAfterCheckout, } from "../react/index.js";
import { isBillingNotConfigured, toPublicMessage } from "../errors/index.js";
import { hasPortalAccess } from "../format/subscriber-lifecycle.js";
import { cx } from "./_internal.js";
import { ManagedPending } from "./skeleton.js";
/**
 * Holds your app until the customer's account is ready, and covers the
 * short-lived states after sign-up or checkout. While billing is still being
 * set up it shows a "Setting up your account" card with a Retry button; after
 * a plan becomes active it shows "Confirming your access" until requests
 * will succeed. Other load errors show a message with Retry.
 *
 * `FartherShoreRoot` already wraps your app in it. Mount it yourself only
 * when you build your own root or want the same handling inside one page.
 *
 * @param props - Your app, the signed-out fallback, and checkout-return
 *   handling.
 * @category Billing
 * @example Gate a custom root's content
 * ```tsx
 * import type { ReactNode } from "react";
 * import {
 *   FsSignInButton,
 *   OnboardingView,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AccountGate({ children }: { children: ReactNode }) {
 *   return (
 *     <OnboardingView signedOut={<FsSignInButton />}>{children}</OnboardingView>
 *   );
 * }
 * ```
 */
export function OnboardingView({ children = null, signedOut = null, className, title = "Setting up your account", reconcileCheckout = false, onCheckoutReturnConsumed, } = {}) {
    const { businessId, organizationId } = useReadScope();
    const { data, isLoading, error, refetch } = useMe();
    // Only the FIRST read per workspace holds. A background refetch of a scope
    // already decided — a wake after a plan change, checkout reconciliation
    // polling `/me` — keeps rendering the last decision while there is one to
    // show. Holding on it unmounted the whole app for a round-trip, and during
    // reconciliation it also flipped `pendingCheckout` off mid-poll, aborting
    // and restarting the reconcile loop on every attempt. A retry after an
    // error keeps that error's panel up (its button shows the retry in
    // flight); only a data-less refetch with nothing settled to show holds.
    const scopeKey = `${businessId ?? ""}|${organizationId ?? ""}`;
    const [decidedScope, setDecidedScope] = useState(null);
    if (!isLoading && decidedScope !== scopeKey)
        setDecidedScope(scopeKey);
    const [settledError, setSettledError] = useState(null);
    if (!isLoading && settledError !== error)
        setSettledError(error);
    const sameScope = decidedScope === scopeKey;
    const shownError = isLoading && sameScope ? settledError : error;
    const reading = isLoading && (!sameScope || (data === null && shownError === null));
    const [checkoutReturnConsumed, setCheckoutReturnConsumed] = useState(false);
    const pendingCheckout = reconcileCheckout &&
        !checkoutReturnConsumed &&
        !reading &&
        !shownError &&
        !hasGatewayEntitlement(data?.subscriber);
    // A committed ACTIVE Subscription is not yet a usable customer session. The
    // edge projection can still be queued or propagating, so stay in a managed
    // confirmation state rather than rendering an app whose first protected
    // request is guaranteed to fail.
    const pendingGatewayAccess = !reading &&
        !shownError &&
        hasPortalAccess(data?.subscriber) &&
        !hasGatewayEntitlement(data?.subscriber);
    const reconciliation = useReconcileAfterCheckout({
        enabled: Boolean(pendingCheckout || pendingGatewayAccess),
        // `ACTIVE` only means Core committed the subscription. The managed app may
        // resume protected plan surfaces after `/me` proves gateway readiness.
        isSettled: hasGatewayEntitlement,
    });
    const checkoutConsumptionStarted = useRef(false);
    useEffect(() => {
        if (!reconcileCheckout) {
            checkoutConsumptionStarted.current = false;
            setCheckoutReturnConsumed(false);
            return;
        }
        if (isLoading || error || checkoutConsumptionStarted.current)
            return;
        // A checkout marker describes one reconciliation attempt, not a durable
        // assertion that payment succeeded. Consume it when that attempt finishes
        // even if it timed out or failed; otherwise a later workspace selection
        // can replay the stale success state against an unrelated organization.
        if (pendingCheckout && !reconciliation.finished)
            return;
        checkoutConsumptionStarted.current = true;
        const consume = () => {
            try {
                const url = new URL(window.location.href);
                url.searchParams.delete("fs-checkout");
                window.history.replaceState(window.history.state, "", url.toString());
            }
            catch {
                // URL/history access can be unavailable in embedded/private contexts;
                // entitlement reconciliation still completes without cosmetic cleanup.
            }
            // The prop may remain true until a router-level callback rerenders its
            // owner. Stop treating the one-shot marker as pending immediately so an
            // unsuccessful reconciliation returns to the portal instead of
            // showing gateway propagation copy for a customer with no entitlement.
            setCheckoutReturnConsumed(true);
            onCheckoutReturnConsumed?.();
        };
        if (pendingCheckout) {
            void refetch().then(consume, consume);
        }
        else {
            consume();
        }
    }, [
        error,
        isLoading,
        onCheckoutReturnConsumed,
        pendingCheckout,
        reconcileCheckout,
        reconciliation.finished,
        refetch,
    ]);
    // The transient onboarding state: billing is still being provisioned. Offer a
    // retry that re-reads /me — the panel clears itself once provisioning lands.
    if (isBillingNotConfigured(shownError)) {
        return (_jsxs("section", { className: cx("fs-card", className), role: "status", "aria-live": "polite", children: [_jsx("div", { className: "fs-card__head", children: _jsx("h3", { className: "fs-card__title", children: title }) }), _jsx("p", { className: "fs-card__note fs-muted", children: "We\u2019re finishing your billing setup \u2014 this usually takes a few seconds." }), _jsx("button", { type: "button", className: "fs-btn fs-btn--primary fs-btn--sm", disabled: isLoading, onClick: () => refetch(), children: isLoading ? "Checking…" : "Retry" })] }));
    }
    // Any other error (not the transient setup state) — surface it honestly.
    if (shownError) {
        return (_jsxs("section", { className: cx("fs-card", className), role: "alert", children: [_jsx("p", { className: "fs-error", children: toPublicMessage(shownError, "We couldn't load your account. Please try again.") }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", disabled: isLoading, "aria-busy": isLoading, onClick: () => refetch(), children: "Retry" })] }));
    }
    // First read in flight: as one of the Root's managed gates this is the
    // Root's single pending view (so the hand-off from the readiness check to
    // here is invisible); mounted anywhere else it is an inline skeleton card.
    if (reading)
        return _jsx(ManagedPending, { className: className });
    if (pendingCheckout || pendingGatewayAccess) {
        const confirming = !reconciliation.finished ||
            reconciliation.reconciling ||
            reconciliation.settled;
        return (_jsxs("section", { className: cx("fs-card", className), role: "status", "aria-live": "polite", "aria-busy": reconciliation.reconciling, children: [_jsx("div", { className: "fs-card__head", children: _jsx("h3", { className: "fs-card__title", children: "Confirming your access" }) }), _jsx("p", { className: "fs-card__note fs-muted", children: confirming
                        ? "We’re waiting for your access to finish activating. This usually takes a few seconds."
                        : "Your plan is active, and access is still being set up. Keep this page open or retry." }), !reconciliation.reconciling ? (_jsx("button", { type: "button", className: "fs-btn fs-btn--primary fs-btn--sm", onClick: reconciliation.retry, children: "Retry access" })) : null, reconciliation.error ? (_jsx("p", { className: "fs-error", children: toPublicMessage(reconciliation.error, "We couldn't confirm your access yet. Please try again.") })) : null] }));
    }
    // A resolved account may browse without a plan, including after an
    // abandoned checkout or an ended subscription. Only committed active plans
    // wait for gateway propagation above. Plan selection belongs to the host's
    // picker and inline action prompts; signedOut is for a missing /me context.
    const fallback = typeof signedOut === "function" ? signedOut({ refetch }) : signedOut;
    return _jsx(_Fragment, { children: data ? children : fallback });
}
/** The full customer-access proof: an active database entitlement has reached
 * the selected gateway and matches its exact authority identity. */
function hasGatewayEntitlement(subscriber) {
    return hasPortalAccess(subscriber) && subscriber?.gatewayReady === true;
}
