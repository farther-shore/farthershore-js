// The plans flow: the plan catalog, starting checkout for a plan, and changing
// plan — with no markup.
//
// `checkout` is the first-purchase path (`fs.plans.subscribe`): a paid plan
// hands back a hosted checkout page, a free plan activates in place.
// `changePlan` is the signed-in plan-change path: it starts checkout when the
// change needs one (a customer with no managed billing yet) and otherwise
// changes the plan in place. Both require the `purchase` notice — the plan's
// renewal, trial and tax terms — which each plan entry carries as text.
//
// `startOnboarding` is the first-plan path of the onboarding plan rail
// (`fs.plans.startOnboarding`): no permission of its own — Core decides who
// may start an organization's first subscription — but never under a
// read-only gate.
import { toPublicMessage } from "../errors/index.js";
import { actionRequiredNotices, filterSelectablePlans, planRequiredNotices, } from "../format/catalog-display.js";
import { describePlanChangeDirection, describePlanChangeError, isCheckoutOnlyTransitionError, logPlanChangeError, planChangeCtaLabel, planChangeTimingNote, resolvePlanTransitionRoute, } from "../format/plan-transition.js";
import { scheduledTransitionOf, } from "../resources/plans.js";
import { createFlowRuntime, defineActions, clientScope, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const planId = {
    planId: { type: "string", required: true, description: "The plan's id." },
};
/** Every action the plans flow offers. */
export const plansActions = defineActions({
    checkout: {
        input: {
            ...planId,
            successUrl: {
                type: "string",
                description: "Where to return after a paid checkout. Defaults to the site root.",
            },
            cancelUrl: {
                type: "string",
                description: "Where to return when checkout is abandoned. Defaults to the site root.",
            },
            afterActivation: {
                type: "string",
                description: 'What to do when a free plan activates in place: "reload" (the default) reloads the page, "stay" leaves it to you.',
            },
        },
        label: "Subscribe",
        requires: ["purchase"],
    },
    changePlan: {
        input: planId,
        label: "Change plan",
        requires: ["purchase"],
    },
    startOnboarding: {
        input: {
            ...planId,
            organizationId: {
                type: "string",
                description: "The organization the subscription is for. Omit for the customer's default subscription.",
            },
            successUrl: {
                type: "string",
                description: "Where to return after a paid checkout. Defaults to the current page.",
            },
            cancelUrl: {
                type: "string",
                description: "Where to return when checkout is abandoned. Defaults to the current page.",
            },
        },
        label: "Get started",
        requires: ["purchase"],
    },
    dismissError: { label: "Dismiss" },
});
/** The permission each action needs. `plans_table` is the plan table's write
 *  permission as its access policy resolves it. */
const ACTION_PERMISSIONS = {
    checkout: "plans_table",
    changePlan: "subscription:change_plan",
    // Core decides who may start a first subscription; only a read-only gate
    // disables it here (see `derive`).
    startOnboarding: "always",
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Plans.*` part and the state attributes it emits. */
export const plansParts = defineParts("plans", {
    loading: [],
    error: ["code"],
    empty: ["reason"],
    "action-error": ["code"],
    grid: ["count", "status"],
    card: ["featured", "pending", "variant"],
    badge: [],
    billing: [],
    name: [],
    description: [],
    price: ["auto"],
    trial: [],
    features: [],
    "purchase-notice": ["auto"],
    "checkout-button": ["disabled", "pending", "featured"],
    "change-button": ["disabled", "pending", "direction"],
    "change-note": [],
    "start-button": ["disabled", "pending", "inert"],
    "limit-card": ["status"],
    "limit-message": [],
    "choose-prompt": ["reason"],
    "choose-title": [],
    "choose-message": [],
    "choose-link": [],
    "choose-button": [],
});
export const plansCopy = Object.freeze({
    loading: "Loading plans",
    featuredBadge: "Most popular",
    featuredChip: "Popular",
    trial: (days, usage) => `${days}-day free trial${usage === "unlimited" ? " with free usage" : ""}`,
    usagePriced: "Usage priced per the catalog",
    usagePricedSeeDocs: "Usage priced per the catalog —",
    seeDocs: "see the docs",
    checkoutFree: "Get started free",
    checkout: (planName) => `Subscribe to ${planName}`,
    activating: "Activating…",
    redirecting: "Redirecting…",
    startingUpgrade: "Starting upgrade…",
    schedulingChange: "Scheduling change…",
    emptyOnFreePlan: "You're on the free plan. No paid plans are offered yet.",
    emptyOnlyFreePlan: "A free plan is available during signup. No paid plans are offered yet.",
    empty: "No plans are currently offered.",
    limitTitle: "You’ve hit a plan limit",
    limitUnavailable: "You’ve reached your plan’s limit. Contact support to raise it.",
    startFree: (planName) => `Get started with ${planName}`,
    startActivating: "Activating...",
    startRedirecting: "Redirecting to checkout...",
    startEmpty: "This product has no self-service plans available in this environment. Ask the product owner to publish a plan before trying again.",
    choosePlan: "Choose a plan",
    choosePlanFor: (action) => `Pick a plan to ${action}`,
    choosePaused: "Access paused",
    choosePausedNote: "Your access to this product is paused. Contact the product owner.",
    chooseEndedNote: "Your plan has ended. Choose a plan to keep making requests.",
    chooseNoPlanForAction: "You’re not on a plan yet.",
    chooseNoPlan: "You’re not on a plan yet. Pick one to create API keys and start making requests.",
    errors: Object.freeze({}),
});
const LOAD_FAILED = "We couldn't load the plans. Please try again.";
const START_FAILED = "Failed to activate your subscription";
/** Merge copy overrides onto the defaults. */
export function resolvePlansCopy(overrides) {
    if (!overrides)
        return plansCopy;
    return {
        ...plansCopy,
        ...overrides,
        errors: { ...plansCopy.errors, ...overrides.errors },
    };
}
const defaultBrowser = {
    origin: () => (typeof window !== "undefined" ? window.location.origin : ""),
    href: () => typeof window !== "undefined" ? window.location.href : undefined,
    redirect: (url) => {
        if (typeof window !== "undefined")
            window.location.assign(url);
    },
    reload: () => {
        if (typeof window !== "undefined")
            window.location.reload();
    },
};
/* ── Onboarding return URLs (pure) ─────────────────────────────── */
/** @internal Pure seam for the managed checkout-return marker. */
export function checkoutSuccessUrlForPlan(currentUrl, successUrl, planCanCharge) {
    const destination = new URL(successUrl ?? currentUrl, currentUrl);
    if (planCanCharge) {
        destination.searchParams.set("fs-checkout", "success");
    }
    return destination.toString();
}
/** @internal Pure seam for organization-scoped checkout destinations. */
export function checkoutReturnUrl(currentUrl, requestedUrl, organizationId, checkoutSucceeded) {
    const destination = new URL(requestedUrl ?? currentUrl, currentUrl);
    if (checkoutSucceeded) {
        destination.searchParams.set("fs-checkout", "success");
    }
    else {
        // A cancelled or failed attempt must never carry a prior success marker
        // into the next checkout reconciliation cycle.
        destination.searchParams.delete("fs-checkout");
    }
    if (organizationId !== null) {
        destination.searchParams.set("organizationId", organizationId);
    }
    else {
        // An explicit default-subscription selection must not inherit a stale
        // workspace from either the current/bookmarked URL or a caller-supplied
        // checkout destination. The return marker then reconciles Core's default
        // subscriber rather than an unrelated organization.
        destination.searchParams.delete("organizationId");
    }
    return destination.toString();
}
/**
 * Floor activation can omit its catalog snapshot only when the catalog has
 * exactly one floor plan: Farther Shore then enrols on the business's
 * current floor transactionally. Anything else keeps the card the customer actually chose.
 *
 * @internal Pure seam for onboarding plan selection.
 */
export function onboardingCompiledPlanIdForSelection(selectedPlan, catalog) {
    const floorCount = catalog.filter((plan) => plan.floor).length;
    return selectedPlan.floor && floorCount === 1 ? undefined : selectedPlan.id;
}
const REQUIRES = actionRequiredNotices(plansActions);
function loadError(error) {
    return error == null
        ? null
        : { code: "load_failed", message: toPublicMessage(error, LOAD_FAILED) };
}
/** The plans a surface offers, before they are decorated. Exported for the
 *  provider-free `Plans.Display`. */
export function selectOfferedPlans(source, input) {
    if (input.show === "all")
        return [...source];
    // The free floor is not an option: new accounts are enrolled on it and a
    // cancelled paid plan falls back to it. With a current plan, everything
    // except that plan is a real choice (including the floor, for a payer).
    if (input.currentPlan !== undefined)
        return filterSelectablePlans([...source], input.currentPlan);
    return source.filter((plan) => !plan.floor);
}
/** Decorate plans as offers. Pure; shared with `Plans.Display`. */
export function toPlanOffers(plans, input) {
    const from = input.currentPlan ?? null;
    return plans.map((plan, index) => {
        const direction = describePlanChangeDirection(plan, from);
        return {
            plan,
            id: plan.id,
            index,
            featured: input.featuredPlanId
                ? plan.id === input.featuredPlanId
                : input.featureFallback !== false && plans.length > 1 && index === 1,
            neverCharges: !plan.canCharge,
            notices: planRequiredNotices(plan),
            change: {
                direction,
                immediate: !from || direction === "upgrade",
                label: planChangeCtaLabel(plan, from),
                timingNote: planChangeTimingNote(plan, from),
            },
        };
    });
}
const PENDING_STATUS = {
    checkout: "checkingOut",
    changePlan: "changing",
    startOnboarding: "checkingOut",
};
function derive(state, view) {
    const { open } = view;
    const { input } = state;
    const managed = input.catalog !== undefined;
    const catalog = managed ? (input.catalog?.plans ?? null) : state.catalog;
    const catalogLoading = managed
        ? input.catalog.loading
        : state.catalogLoading;
    const error = managed ? loadError(input.catalog.error) : state.catalogError;
    const source = input.plans ?? catalog;
    const loading = open && input.plans === undefined && catalogLoading;
    const offered = open && !loading && !error && source
        ? selectOfferedPlans(source, input)
        : [];
    const settled = open && !loading && !error;
    const emptyReason = !settled || offered.length > 0
        ? null
        : input.currentPlan?.floor === true
            ? "onFreePlan"
            : (source?.length ?? 0) > 0 && source.every((plan) => plan.floor)
                ? "onlyFreePlan"
                : "none";
    const status = !open
        ? "closed"
        : state.pending
            ? (PENDING_STATUS[state.pending.action] ?? "idle")
            : loading
                ? "loading"
                : error
                    ? "error"
                    : offered.length === 0
                        ? "empty"
                        : "idle";
    const can = resolveCan(view.access, ACTION_PERMISSIONS);
    return {
        status,
        data: { plans: toPlanOffers(offered, input), emptyReason },
        loading,
        error: open ? error : null,
        pending: open ? state.pending : null,
        confirming: null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can: {
            ...can,
            startOnboarding: can.startOnboarding && view.level === "granted",
        },
        access: view.level,
        requires: REQUIRES,
        errorPlanId: open ? state.errorPlanId : null,
        failure: open ? state.failure : null,
        outcome: open ? state.outcome : null,
    };
}
/**
 * Create the plans flow for one client and scope.
 *
 * ```ts
 * const flow = createPlansFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * const [offer] = flow.getSnapshot().data.plans;
 * show(offer.notices.purchase); // required before the purchase starts
 * await flow.actions.checkout({ planId: offer.id });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `usePlansFlow()`.
 */
export function createPlansFlow(options) {
    const { fs } = options;
    const browser = options.browser ?? defaultBrowser;
    // What the host supplied outlives a closed flow: it is input, not state.
    let input = options.input ?? {};
    const initial = () => ({
        input,
        catalog: null,
        catalogLoading: true,
        catalogError: null,
        pending: null,
        actionError: null,
        errorPlanId: null,
        failure: null,
        outcome: null,
    });
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        scope: options.scope ?? (() => clientScope(fs)),
        load(runtime) {
            // A host that supplies the catalog read keeps it fresh itself; with no
            // client there is nothing to read.
            if (input.catalog !== undefined || !fs)
                return;
            runtime.update({ catalogLoading: true, catalogError: null });
            void runtime.read("catalog", () => fs.plans.list(), (catalog) => ({ catalog, catalogLoading: false, catalogError: null }), (error) => ({
                catalog: null,
                catalogLoading: false,
                catalogError: loadError(error),
            }));
        },
    });
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (rt.state().pending)
            return failed(FLOW_ERRORS.busy);
        return null;
    }
    const offered = (id) => rt.getSnapshot().data.plans.find((offer) => offer.id === id)?.plan ?? null;
    function fail(op, code, error, plan) {
        // The platform's own message carries internal ids and paths: log it,
        // show mapped words.
        if (code !== "start_failed")
            logPlanChangeError(error);
        const actionError = {
            code,
            message: code === "start_failed"
                ? toPublicMessage(error, START_FAILED)
                : describePlanChangeError(error, plan.name),
        };
        if (op.live())
            rt.update({
                pending: null,
                actionError,
                errorPlanId: plan.id,
                failure: error,
            });
        else
            op.drop({ pending: null });
        return failed(actionError);
    }
    const begin = (action, id) => rt.update({
        pending: { action, id },
        actionError: null,
        errorPlanId: null,
        failure: null,
        outcome: null,
    });
    const actions = {
        async checkout(request) {
            const refused = refuse("checkout");
            if (refused)
                return refused;
            const plan = offered(request.planId);
            if (!plan || !fs)
                return failed(FLOW_ERRORS.notApplicable);
            const op = rt.operation({ requires: ACTION_PERMISSIONS.checkout });
            begin("checkout", plan.id);
            try {
                const origin = browser.origin();
                const home = origin ? `${origin}/` : undefined;
                const result = await fs.plans.subscribe({
                    compiledPlanId: plan.id,
                    offerFingerprint: plan.offerFingerprint,
                    successUrl: request.successUrl ?? home,
                    cancelUrl: request.cancelUrl ?? home,
                });
                if (!op.live())
                    return op.drop({ pending: null });
                if (result.url) {
                    // Leaving for checkout: the control stays pending until the page
                    // unloads.
                    rt.update({ outcome: { kind: "redirecting", planId: plan.id } });
                    browser.redirect(result.url);
                    return succeeded;
                }
                // A move that waits for the period end changed nothing yet: say so,
                // and stay on the page that asked.
                const move = result.scheduledTransition;
                if (move && move.compiledPlanId === plan.id) {
                    rt.update({
                        pending: null,
                        outcome: {
                            kind: "scheduled",
                            planId: plan.id,
                            effectiveAt: move.effectiveAt,
                        },
                    });
                    return succeeded;
                }
                rt.update({ outcome: { kind: "activated", planId: plan.id } });
                if (request.afterActivation === "stay")
                    rt.update({ pending: null });
                else
                    browser.reload();
                return succeeded;
            }
            catch (error) {
                return fail(op, "checkout_failed", error, plan);
            }
        },
        async changePlan(request) {
            const refused = refuse("changePlan");
            if (refused)
                return refused;
            const plan = offered(request.planId);
            if (!plan || !fs)
                return failed(FLOW_ERRORS.notApplicable);
            // The flow may be disposed, or the customer may switch organization,
            // while any call below is in flight. The client acts on its CURRENT
            // organization, so every step after an await first checks that this
            // run is still live: a late answer must never change the plan of, or
            // navigate, the organization now on screen.
            const op = rt.operation({ requires: ACTION_PERMISSIONS.changePlan });
            begin("changePlan", plan.id);
            /** A move to this plan the answer says waits for the period end. */
            const scheduled = {
                move: null,
            };
            const pendingMoveTo = (move) => {
                if (move && move.compiledPlanId === plan.id)
                    scheduled.move = move;
            };
            /** The checkout URL to leave for, or null when the plan activated in
             *  place. */
            const startCheckout = async () => {
                const here = browser.href();
                const result = await fs.plans.subscribe({
                    compiledPlanId: plan.id,
                    offerFingerprint: plan.offerFingerprint,
                    successUrl: here,
                    cancelUrl: here,
                });
                pendingMoveTo(result.scheduledTransition ?? null);
                return result.url ?? null;
            };
            try {
                let url;
                // A customer with no managed billing has nothing to change in place:
                // route on their real billing state.
                const subscription = await fs.billing.subscription().catch(() => null);
                if (!op.live())
                    return op.drop({ pending: null });
                if (resolvePlanTransitionRoute(plan, subscription) === "checkout") {
                    url = await startCheckout();
                }
                else {
                    try {
                        const result = await fs.billing.changePlan({
                            offerFingerprint: plan.offerFingerprint,
                            compiledPlanId: plan.id,
                        });
                        url = result.checkoutUrl ?? result.portalRedirect?.url ?? null;
                        pendingMoveTo(result.scheduledTransition ??
                            scheduledTransitionOf(result.subscription));
                    }
                    catch (error) {
                        // The platform says this change must start at checkout (the
                        // subscription read was stale): do that instead of failing.
                        if (!isCheckoutOnlyTransitionError(error))
                            throw error;
                        logPlanChangeError(error);
                        if (!op.live())
                            return op.drop({ pending: null });
                        url = await startCheckout();
                    }
                }
                if (!op.live())
                    return op.drop({ pending: null });
                if (url)
                    browser.redirect(url);
                const move = url ? null : scheduled.move;
                rt.update({
                    pending: null,
                    outcome: url
                        ? { kind: "redirecting", planId: plan.id }
                        : move
                            ? {
                                kind: "scheduled",
                                planId: plan.id,
                                effectiveAt: move.effectiveAt,
                            }
                            : { kind: "changed", planId: plan.id },
                });
                return succeeded;
            }
            catch (error) {
                return fail(op, "change_failed", error, plan);
            }
        },
        async startOnboarding(request) {
            const refused = refuse("startOnboarding");
            if (refused)
                return refused;
            const start = options.startOnboarding ??
                (fs
                    ? (input) => fs.plans.startOnboarding(input)
                    : null);
            const plan = offered(request.planId);
            if (!plan || !start)
                return failed(FLOW_ERRORS.notApplicable);
            const catalog = rt.getSnapshot().data.plans.map((offer) => offer.plan);
            const op = rt.operation();
            begin("startOnboarding", plan.id);
            try {
                const here = browser.href() ?? `${browser.origin()}/`;
                const organizationId = request.organizationId ?? null;
                const compiledPlanId = onboardingCompiledPlanIdForSelection(plan, catalog);
                const result = await start({
                    // For the sole floor offer, activation is desired state: Core
                    // resolves the current floor itself rather than trusting a stale
                    // browser snapshot.
                    ...(compiledPlanId
                        ? { compiledPlanId, offerFingerprint: plan.offerFingerprint }
                        : { compiledPlanId: undefined }),
                    organizationId: organizationId ?? undefined,
                    // A router-agnostic return marker lets the managed root tell a
                    // genuine checkout return from an abandoned attempt.
                    successUrl: checkoutReturnUrl(here, request.successUrl, organizationId, plan.canCharge),
                    cancelUrl: checkoutReturnUrl(here, request.cancelUrl, organizationId, false),
                });
                if (!op.live())
                    return op.drop({ pending: null });
                if (result.checkoutUrl) {
                    rt.update({
                        pending: null,
                        outcome: { kind: "redirecting", planId: plan.id },
                    });
                    browser.redirect(result.checkoutUrl);
                    return succeeded;
                }
                // A move that waits for the period end changed nothing yet.
                const move = result.scheduledTransition;
                if (move && move.compiledPlanId === plan.id) {
                    rt.update({
                        pending: null,
                        outcome: {
                            kind: "scheduled",
                            planId: plan.id,
                            effectiveAt: move.effectiveAt,
                        },
                    });
                    return succeeded;
                }
                rt.update({
                    pending: null,
                    outcome: {
                        kind: "activated",
                        planId: plan.id,
                        autoApiKey: result.autoApiKey,
                    },
                });
                return succeeded;
            }
            catch (error) {
                return fail(op, "start_failed", error, plan);
            }
        },
        async dismissError() {
            rt.update({ actionError: null, errorPlanId: null, failure: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        dispose: rt.dispose,
        setInput(next) {
            const startedManaged = input.catalog !== undefined;
            input = next;
            rt.update({ input: next });
            // The host stopped supplying the catalog: read it ourselves.
            if (startedManaged && next.catalog === undefined && fs && rt.isActive()) {
                void rt.read("catalog", () => fs.plans.list(), (catalog) => ({ catalog, catalogLoading: false, catalogError: null }), (error) => ({
                    catalog: null,
                    catalogLoading: false,
                    catalogError: loadError(error),
                }));
            }
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
