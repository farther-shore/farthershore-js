// The cancel flow: cancelling the customer's subscription behind a confirm
// step, with no markup.
//
// `cancelSubscription()` opens the confirm step; `confirm()` performs the
// cancel (a paid plan runs to the end of its billing period, anything else
// ends now) and keeps the result on the snapshot; `cancel()` backs out or
// closes. The `cancellation` notice — what cancelling does — is required
// before `confirm` and is carried as text.
import { toPublicMessage } from "../errors/index.js";
import { actionRequiredNotices, cancellationNotice, } from "../format/catalog-display.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the cancel flow offers. */
export const cancelActions = defineActions({
    cancelSubscription: {
        label: "Cancel subscription",
        destructive: true,
        confirm: true,
        requires: ["cancellation"],
    },
    confirm: { label: "Yes, cancel", requires: ["cancellation"] },
    cancel: { label: "Keep subscription" },
});
const ACTION_PERMISSIONS = {
    cancelSubscription: "subscription:cancel",
    confirm: "subscription:cancel",
    cancel: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Cancel.*` part and the state attributes it emits. */
export const cancelParts = defineParts("cancel", {
    trigger: ["disabled", "destructive", "confirm"],
    overlay: ["status"],
    dialog: ["status"],
    title: [],
    consequence: ["auto"],
    "action-error": ["code"],
    result: [],
    "keep-button": ["disabled"],
    "confirm-button": ["disabled", "pending", "destructive"],
});
export const cancelCopy = Object.freeze({
    trigger: "Cancel subscription",
    title: "Cancel subscription?",
    keep: "Keep subscription",
    close: "Close",
    confirm: "Yes, cancel",
    cancelling: "Cancelling...",
    endsOn: (date) => `Cancellation scheduled. Your subscription ends on ${date}.`,
    scheduled: "Cancellation scheduled successfully.",
    cancelled: "Your subscription is cancelled.",
    errors: Object.freeze({}),
});
const CANCEL_FAILED = "Failed to cancel subscription. Please try again.";
/** Merge copy overrides onto the defaults. */
export function resolveCancelCopy(overrides) {
    if (!overrides)
        return cancelCopy;
    return {
        ...cancelCopy,
        ...overrides,
        errors: { ...cancelCopy.errors, ...overrides.errors },
    };
}
/** A {@link CancelSource} over the client. */
export function cancelSourceFromClient(fs) {
    return {
        cancel: () => fs.billing.cancelSubscription(),
        read: (signal) => fs.billing.subscription({ signal }),
    };
}
const REQUIRES = actionRequiredNotices(cancelActions);
/** Whether the platform says this subscription can be cancelled now. The
 *  answer is the platform's (`cancellable`): never guessed from the body. */
export function subscriptionCancellable(subscription) {
    if (!subscription)
        return false;
    const over = !!subscription.canceledAt ||
        (subscription.lifecycle ?? subscription.status ?? "") === "CANCELLED";
    return (!subscription.cancelAtPeriodEnd &&
        !over &&
        subscription.cancellable === true);
}
function derive(state, view) {
    const { open } = view;
    const subscription = open ? state.subscription : null;
    const available = open && !state.subscriptionLoading && subscriptionCancellable(subscription);
    const hasBillingPeriod = subscription?.hasBillingPeriod === true;
    const status = !open
        ? "closed"
        : !available
            ? "unavailable"
            : state.pending
                ? "cancelling"
                : state.open && state.outcome
                    ? "cancelled"
                    : state.open
                        ? "confirming"
                        : "idle";
    return {
        status,
        data: { available, hasBillingPeriod },
        loading: open && state.subscriptionLoading,
        error: null,
        pending: open ? state.pending : null,
        confirming: open && available && state.open ? { action: "cancelSubscription" } : null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can: resolveCan(view.access, ACTION_PERMISSIONS),
        access: view.level,
        requires: REQUIRES,
        notices: { cancellation: cancellationNotice({ hasBillingPeriod }) },
        outcome: open ? state.outcome : null,
    };
}
/**
 * Create the cancel flow.
 *
 * ```ts
 * const flow = createCancelFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.cancelSubscription(); // opens the confirm step
 * show(flow.getSnapshot().notices.cancellation);
 * await flow.actions.confirm();
 * flow.getSnapshot().outcome?.cancelsAt;
 * ```
 *
 * In React use `useCancelFlow()`.
 */
export function createCancelFlow(options) {
    const source = options.source ?? (options.fs ? cancelSourceFromClient(options.fs) : null);
    // Supplied by the host: it outlives a closed flow and is never read here.
    let supplied = options.subscription;
    const initial = () => ({
        subscription: supplied?.data ?? null,
        subscriptionLoading: supplied ? supplied.loading : true,
        open: false,
        pending: null,
        actionError: null,
        outcome: null,
    });
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        scope: options.scope ?? (() => clientScope(options.fs)),
        load(runtime) {
            const read = source?.read;
            if (supplied || !read)
                return;
            runtime.update({ subscriptionLoading: true });
            void runtime.read("subscription", (signal) => read(signal), (subscription) => ({ subscription, subscriptionLoading: false }), () => ({ subscription: null, subscriptionLoading: false }));
        },
    });
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        const snapshot = rt.getSnapshot();
        if (!snapshot.can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (!snapshot.data.available)
            return failed(FLOW_ERRORS.notApplicable);
        if (rt.state().pending)
            return failed(FLOW_ERRORS.busy);
        return null;
    }
    const actions = {
        async cancelSubscription() {
            const refused = refuse("cancelSubscription");
            if (refused)
                return refused;
            // Cancelling ends access: it waits for `confirm`.
            rt.update({ open: true });
            return succeeded;
        },
        async confirm() {
            if (!rt.state().open || rt.state().outcome)
                return failed(FLOW_ERRORS.notApplicable);
            const refused = refuse("confirm");
            if (refused)
                return refused;
            if (!source)
                return failed(FLOW_ERRORS.notApplicable);
            const op = rt.operation({ requires: ACTION_PERMISSIONS.confirm });
            rt.update({ pending: { action: "confirm" }, actionError: null });
            try {
                const result = await source.cancel();
                if (!op.live())
                    return op.drop({ pending: null });
                rt.update({
                    pending: null,
                    outcome: { cancelsAt: result.cancelsAt ?? null },
                });
                return succeeded;
            }
            catch (error) {
                const actionError = {
                    code: "cancel_failed",
                    message: toPublicMessage(error, CANCEL_FAILED),
                };
                if (op.live())
                    rt.update({ pending: null, actionError });
                else
                    op.drop({ pending: null });
                return failed(actionError);
            }
        },
        async cancel() {
            // The result and any failure stay; only the confirm step closes.
            if (rt.state().pending)
                return failed(FLOW_ERRORS.busy);
            rt.update({ open: false });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        dispose: rt.dispose,
        setSubscription(subscription) {
            supplied = subscription;
            rt.update({
                subscription: subscription.data ?? null,
                subscriptionLoading: subscription.loading,
            });
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
