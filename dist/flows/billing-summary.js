// The billing summary flow: the customer's plan and subscription status, a
// scheduled cancellation (and taking it back), the remaining prepaid balance,
// and the two money actions — opening the billing portal and buying a top-up
// pack. No markup.
//
// Fed by its host (`setInput`): the subscription, the pinned plan and the bill
// preview come from reads the React layer already makes.
import { toPublicMessage } from "../errors/index.js";
import { planUsageUnit, prepaidBalanceNanos, subscriptionStatusChip, } from "../format/catalog-display.js";
import { createInputFlow } from "./input-flow.js";
import { defineActions, defineParts, failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the billing summary flow offers. */
export const billingSummaryActions = defineActions({
    manageBilling: { label: "Manage billing" },
    keepSubscription: { label: "Keep subscription" },
    buyTopUp: {
        input: {
            key: {
                type: "string",
                required: true,
                description: "The top-up pack's key, from `data.topUps`.",
            },
        },
        label: "Buy",
    },
    dismissError: { label: "Dismiss" },
});
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Billing.*` part and the state attributes it emits. */
export const billingSummaryParts = defineParts("billing", {
    root: ["status", "access"],
    title: [],
    "status-chip": ["tone"],
    loading: [],
    error: ["code"],
    plan: [],
    cancellation: [],
    "keep-button": ["disabled", "pending"],
    balance: ["known"],
    "action-error": ["code"],
    "manage-button": ["disabled", "pending"],
    "top-up-button": ["disabled", "pending"],
});
export const billingSummaryCopy = Object.freeze({
    title: "Subscription",
    plan: "Plan",
    balance: "Prepaid balance",
    unknown: "—",
    cancelsOn: (date) => `Cancels on ${date}`,
    cancelsAtPeriodEnd: "Cancels at the end of the current billing period",
    keep: "Keep subscription",
    keeping: "Keeping…",
    manage: "Manage billing",
    opening: "Opening…",
    buy: (offer) => `Buy ${offer}`,
    loading: "Loading",
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    load_failed: "We couldn't load your billing details. Please try again.",
    portal_failed: "We couldn't open billing. Please try again.",
    keep_failed: "We couldn't keep your subscription. Please try again.",
    top_up_failed: "We couldn't start your payment. Please try again, or contact support if it keeps happening.",
};
/** Merge copy overrides onto the defaults. */
export function resolveBillingSummaryCopy(overrides) {
    if (!overrides)
        return billingSummaryCopy;
    return {
        ...billingSummaryCopy,
        ...overrides,
        errors: { ...billingSummaryCopy.errors, ...overrides.errors },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
const PENDING_STATUS = {
    manageBilling: "opening",
    keepSubscription: "keeping",
    buyTopUp: "buying",
};
function derive(state, input, disposed) {
    const open = !disposed;
    const { subscription, plan } = input;
    const loaded = open && !input.loading && !input.error;
    const fundable = plan?.fundable === true;
    const topUps = open && input.canPay ? (plan?.funding.topUps ?? []) : [];
    const portalAvailable = loaded && input.canPay && subscription?.canManageBilling === true;
    const keepAvailable = loaded && input.canRestore && subscription?.cancelAtPeriodEnd === true;
    const idle = state.pending === null;
    return {
        status: !open
            ? "closed"
            : state.pending
                ? (PENDING_STATUS[state.pending.action] ?? "idle")
                : input.loading
                    ? "loading"
                    : input.error
                        ? "failed"
                        : "idle",
        data: {
            chip: open && subscription ? subscriptionStatusChip(subscription) : null,
            planName: open
                ? (subscription?.planName ?? subscription?.planKey ?? null)
                : null,
            cancellation: open && subscription?.cancelAtPeriodEnd
                ? { date: subscription.currentPeriodEnd ?? null }
                : null,
            balance: open && fundable && plan
                ? {
                    nanos: prepaidBalanceNanos(input.preview),
                    unit: planUsageUnit(plan),
                    currency: plan.currency,
                }
                : null,
            topUps,
            currency: plan?.currency,
            portalAvailable,
            keepAvailable,
        },
        loading: open && input.loading,
        error: open && !input.loading && input.error
            ? publicError("load_failed", input.error)
            : null,
        pending: open ? state.pending : null,
        confirming: null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can: {
            manageBilling: portalAvailable && idle,
            keepSubscription: keepAvailable && idle,
            buyTopUp: loaded && topUps.length > 0 && idle,
            dismissError: open,
        },
        access: open ? "granted" : "denied",
    };
}
/**
 * Create the billing summary flow.
 *
 * ```ts
 * const flow = createBillingSummaryFlow({
 *   openBillingPortal: (input) => fs.billing.openPortal(input),
 *   addFunds: (input) => fs.billing.addFunds(input),
 *   restore: () => fs.billing.restore(),
 *   navigate: (url) => window.location.assign(url),
 *   input: { subscription, plan, preview, canPay: true, canRestore: true },
 * });
 * await flow.actions.manageBilling(); // navigates to the billing portal
 * ```
 *
 * In React use `useBillingSummaryFlow()`.
 */
export function createBillingSummaryFlow(options) {
    const core = createInputFlow({
        initial: () => ({ pending: null, actionError: null }),
        input: {
            subscription: null,
            loading: true,
            error: null,
            plan: null,
            preview: null,
            canPay: false,
            canRestore: false,
            ...options.input,
        },
        derive,
        scope: () => options.scope?.(),
    });
    /** The checks every action starts with. */
    function refuse(action) {
        if (core.disposed())
            return failed(FLOW_ERRORS.disposed);
        if (core.state().pending)
            return failed(FLOW_ERRORS.busy);
        if (!core.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        return null;
    }
    function fail(code, error) {
        const actionError = publicError(code, error);
        core.update({ pending: null, actionError });
        return failed(actionError);
    }
    // An action runs under the permission its host supplied. Taken away while
    // a URL is being fetched (or the flow disposed, or what it acts on
    // changed), the run ends for good: nothing is navigated to. `drop` lets go
    // of the pending flag only if it is still this run's.
    const RELEASE = { pending: null };
    const mayPay = { requires: (input) => input.canPay };
    const mayRestore = {
        requires: (input) => input.canRestore,
    };
    const actions = {
        async manageBilling() {
            const refused = refuse("manageBilling");
            if (refused)
                return refused;
            const op = core.operation(mayPay);
            core.update({ pending: { action: "manageBilling" }, actionError: null });
            try {
                const { url } = await options.openBillingPortal({
                    returnUrl: options.returnUrl?.(),
                });
                if (!op.live())
                    return op.drop(RELEASE);
                // Still pending: the page is leaving for the portal.
                options.navigate(url, "portal");
                return succeeded;
            }
            catch (error) {
                if (!op.live())
                    return op.drop(RELEASE);
                return fail("portal_failed", error);
            }
        },
        async keepSubscription() {
            const refused = refuse("keepSubscription");
            if (refused)
                return refused;
            const op = core.operation(mayRestore);
            core.update({
                pending: { action: "keepSubscription" },
                actionError: null,
            });
            try {
                // The notice goes away when the refreshed subscription says so, never
                // on an optimistic guess.
                await options.restore();
                if (!op.live())
                    return op.drop(RELEASE);
                core.update({ pending: null });
                return succeeded;
            }
            catch (error) {
                if (!op.live())
                    return op.drop(RELEASE);
                return fail("keep_failed", error);
            }
        },
        async buyTopUp(input) {
            const refused = refuse("buyTopUp");
            if (refused)
                return refused;
            const topUp = core
                .getSnapshot()
                .data.topUps.find((offer) => offer.key === input.key);
            if (!topUp)
                return failed(FLOW_ERRORS.notApplicable);
            const op = core.operation(mayPay);
            core.update({
                pending: { action: "buyTopUp", id: topUp.key },
                actionError: null,
            });
            try {
                const { checkoutUrl } = await options.addFunds({
                    amountCents: topUp.priceCents,
                });
                if (!op.live())
                    return op.drop(RELEASE);
                // Still pending: the page is leaving for checkout.
                options.navigate(checkoutUrl, "checkout");
                return succeeded;
            }
            catch (error) {
                if (!op.live())
                    return op.drop(RELEASE);
                return fail("top_up_failed", error);
            }
        },
        async dismissError() {
            core.update({ actionError: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: core.getSnapshot,
        subscribe: core.subscribe,
        hasSubscribers: core.hasSubscribers,
        setInput: core.setInput,
        dispose: core.dispose,
        actions,
    };
}
