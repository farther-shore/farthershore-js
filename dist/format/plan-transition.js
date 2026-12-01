// plan-transition — which endpoint a plan change must go through, and what a
// subscriber is told when it fails.
//
// TWO endpoints move a subscriber between plans and they are NOT
// interchangeable:
//
//  * `POST /me/subscription/checkout-session` (`fs.plans.subscribe`) — mints a
//    Stripe Customer + Subscription. The ONLY way to activate a chargeable plan
//    for a subscriber that has no managed billing (every free-tier subscriber:
//    since core commit 3bd2570 free subs have no Stripe presence at all).
//  * `POST /me/change-plan` (`fs.billing.changePlan`) — repins an EXISTING
//    Stripe subscription. Core refuses it with 409
//    `FREE_TO_PAID_VIA_CHECKOUT_ONLY` when there is no managed billing and the
//    target is chargeable (apps/core/src/services/subscription-actions/
//    change-plan.ts).
//
// Sending free→paid to `change-plan` therefore always 409s. This module is the
// ONE place that decision is made, so the SDK component and the template agree
// by construction.
//
// It is also the one place raw platform error text is turned into subscriber
// copy: core's messages carry subscription UUIDs and internal route paths and
// must never reach a customer's screen.
/**
 * Whether activating `plan` requires a checkout (i.e. it can charge). Mirrors
 * core's `targetRequiresCheckoutActivation`, which reads the same served
 * `canCharge` capability — never the recurring fee alone, which is zero on
 * usage-priced plans.
 */
export function planRequiresCheckoutActivation(plan) {
    return plan.canCharge;
}
/**
 * The endpoint a move from the subscriber's current state to `plan` must use.
 * `checkout` whenever the target is chargeable and there is no managed billing
 * to repin; `change-plan` otherwise (paid↔paid, or a move to the free floor).
 */
export function resolvePlanTransitionRoute(plan, subscription) {
    if (!planRequiresCheckoutActivation(plan))
        return "change-plan";
    return subscription?.canManageBilling ? "change-plan" : "checkout";
}
/** The direction of a move to `target`, by core's cents comparison. */
export function describePlanChangeDirection(target, currentPlan) {
    if (!currentPlan)
        return "switch";
    const from = currentPlan.recurringFeeCents ?? 0;
    const to = target.recurringFeeCents ?? 0;
    if (to > from)
        return "upgrade";
    if (to < from)
        return "downgrade";
    return "switch";
}
/** The CTA label for selecting `target`. Never says "Upgrade" for a move that
 *  is not one. */
export function planChangeCtaLabel(target, currentPlan) {
    // With no current plan there is nothing to compare, so the historic wording
    // stands (every pre-L11 call site passes nothing and means "upgrade").
    if (!currentPlan)
        return `Upgrade to ${target.name}`;
    return describePlanChangeDirection(target, currentPlan) === "upgrade"
        ? `Upgrade to ${target.name}`
        : `Switch to ${target.name}`;
}
/** The timing sentence to show beside the CTA, or `null` when the change is
 *  immediate (an upgrade) and there is nothing to warn about. */
export function planChangeTimingNote(target, currentPlan) {
    if (!currentPlan)
        return null;
    if (describePlanChangeDirection(target, currentPlan) === "upgrade")
        return null;
    return "Takes effect at the end of your current billing period. You keep your current plan until then.";
}
/** Platform error codes that mean "this transition had to start at checkout".
 *  Seeing one is the authoritative recovery signal even when the client-side
 *  prediction above said otherwise (a stale subscription read, say). */
const CHECKOUT_ONLY_CODES = new Set([
    "FREE_TO_PAID_VIA_CHECKOUT_ONLY",
    "CHECKOUT_REQUIRED",
]);
function errorCode(err) {
    if (typeof err !== "object" || err === null)
        return null;
    const code = err.code;
    return typeof code === "string" ? code : null;
}
/** True when `err` is core telling us the change must start at checkout. */
export function isCheckoutOnlyTransitionError(err) {
    const code = errorCode(err);
    return code !== null && CHECKOUT_ONLY_CODES.has(code);
}
/**
 * Subscriber-facing copy for a failed plan change. NEVER returns the platform
 * message: core's text embeds subscription ids and internal route paths. Unknown
 * codes fall back to a generic line — the caller is expected to `console.error`
 * the raw error so a developer can still diagnose it.
 */
export function describePlanChangeError(err, planName) {
    const target = planName ? `to ${planName}` : "your plan";
    switch (errorCode(err)) {
        case "FREE_TO_PAID_VIA_CHECKOUT_ONLY":
        case "CHECKOUT_REQUIRED":
            return `Checkout is required to upgrade ${target}. Please try again.`;
        case "PAID_TO_PROVIDERLESS_REQUIRES_PERIOD_END":
            // Core refuses to repin a LIVE Stripe subscription immediately onto a
            // provider-less (free) plan — that move is an end-of-period transition.
            return `Moving ${target} can only take effect at the end of your current billing period, not immediately. Refresh and schedule the change instead.`;
        case "PLAN_OFFER_CHANGED":
            return "This plan's pricing changed while you were deciding. Refresh to see the current price.";
        case "DUPLICATE_TRANSITION":
            return "A plan change is already scheduled. Refresh to see its status.";
        case "PLAN_NOT_AVAILABLE":
        case "PLAN_NOT_FOUND":
            return "That plan isn't available for your account.";
        case "SUBSCRIPTION_NOT_FOUND":
            return "We couldn't find an active subscription for this account.";
        case "PAYMENT_REQUIRED":
        case "PAST_DUE":
            return "Your account has an outstanding balance. Update your payment method to change plans.";
        case "FORBIDDEN":
        case "PERMISSION_DENIED":
            return "You don't have permission to change this subscription's plan.";
        default:
            return `We couldn't change ${target}. Please try again, or contact support if it keeps happening.`;
    }
}
/** Log the raw failure for developers while the UI shows mapped copy. */
export function logPlanChangeError(err) {
    console.error("[FartherShore] plan change failed", err);
}
