// The bill-preview flow: the customer's bill so far for the current period,
// with no markup. A read-only flow: its one action re-reads.
//
// The platform computes the preview with the same rating and ledger state as
// invoicing; nothing here re-derives a rate, an allowance or a total. Usage
// amounts are nano-unit STRINGS formatted bigint-exact, never parsed to
// Number. An opaque plan carries shares only, so no amount can reach a part.
import { readOptions } from "../cache.js";
import { toPublicMessage } from "../errors/index.js";
import { formatCents, formatDate, formatUsageNanos, planUsageUnit, } from "../format/catalog-display.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the bill-preview flow offers. */
export const billPreviewActions = defineActions({
    refresh: { label: "Refresh" },
});
const ACTION_PERMISSIONS = {
    refresh: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `BillPreview.*` part and the state attributes it emits. */
export const billPreviewParts = defineParts("bill-preview", {
    root: ["status", "disclosure"],
    head: [],
    title: [],
    "disclosure-badge": [],
    "unavailable-badge": [],
    loading: [],
    error: ["code"],
    "recurring-fee": [],
    totals: [],
    "unrated-note": [],
    debt: [],
    windows: [],
    "usage-note": [],
    "debt-note": [],
    allowances: [],
    allowance: ["kind", "state"],
    "invoice-note": [],
});
export const billPreviewCopy = Object.freeze({
    title: "Bill preview",
    itemized: "Itemized",
    allowancesBadge: "Allowances",
    unavailable: "Unavailable",
    loadFailed: "The bill preview could not be loaded. Your invoice is unaffected.",
    loading: "Loading",
    recurringFee: "Recurring fee",
    noRecurringFee: "None",
    usageThisPeriod: "Usage this period",
    coveredByAllowances: "Covered by allowances",
    estimatedUnbilled: "Estimated unbilled usage",
    unratable: (requests) => `${requests} could not be priced and will not be billed.`,
    pendingRating: (requests) => `${requests} are still being priced.`,
    owedFromPastUsage: "Owed from past usage",
    debtWithTopUps: "Your usage went past your balance. Your next top-up pays this first, and the rest is added to your balance.",
    debt: "Your usage went past your balance.",
    ratingWindows: "Charges by period",
    allowances: "Allowances",
    remaining: (amount) => `${amount} remaining`,
    used: (amount) => `${amount} used`,
    expires: (date) => `Expires ${date}`,
    // Credit a payment dispute holds is shown apart from what remains.
    disputeHold: (amount) => `${amount} held while a payment dispute is open`,
    billedOnInvoice: "Usage is billed on your invoice at the end of the period.",
    drawsDownCredit: "Usage draws down the credit you buy.",
    owedOnInvoice: "Amounts owed appear on your invoice.",
    errors: Object.freeze({}),
});
/** Merge copy overrides onto the defaults. */
export function resolveBillPreviewCopy(overrides) {
    if (!overrides)
        return billPreviewCopy;
    return {
        ...billPreviewCopy,
        ...overrides,
        errors: { ...billPreviewCopy.errors, ...overrides.errors },
    };
}
/* ── Derivation (pure; labels only — no arithmetic on money) ───── */
const ALLOWANCE_KIND_LABEL = {
    included: "Included allowance",
    prepaid: "Prepaid balance",
    promo: "Promotional credit",
    grant: "Granted allowance",
};
function allowanceKindLabel(kind) {
    return ALLOWANCE_KIND_LABEL[kind] ?? kind.replace(/[_-]+/g, " ");
}
/** Badge copy per `BucketState` — exhaustive so a new state is a compile
 *  error here, not a silent blank badge. */
const ALLOWANCE_STATE_LABEL = {
    PENDING: "pending",
    AVAILABLE: "available",
    RETAINED: "retained",
    EXPIRED: "expired",
    CANCELLED: "cancelled",
};
/** Badge tone per `BucketState`: spendable → success; not-yet-spendable →
 *  neutral; no-longer-spendable (retained / expired / cancelled) → warning. */
const ALLOWANCE_STATE_TONE = {
    PENDING: "neutral",
    AVAILABLE: "success",
    RETAINED: "warning",
    EXPIRED: "warning",
    CANCELLED: "warning",
};
const USD = { kind: "usd" };
/** A nano-unit usage amount in the business's usage unit, or "unavailable"
 *  when the SDK reader could not place it (`null`) — never a wrong $0.
 *  Formatting is bigint-exact. */
function nanos(amount, unit, money) {
    return amount === null
        ? "unavailable"
        : formatUsageNanos(amount, unit, money);
}
function hasDebt(amount) {
    return amount !== null && /[1-9]/.test(amount) && !amount.startsWith("-");
}
const requests = (count) => `${count.toLocaleString()} request${count === 1 ? "" : "s"}`;
const EMPTY = Object.freeze({
    disclosure: null,
    recurringFee: null,
    hasBillingPeriod: false,
    totals: null,
    unrated: null,
    debt: null,
    windows: [],
    allowances: [],
});
function transparentData(preview, unit) {
    const money = { currency: preview.currency.toUpperCase() };
    // A host may hand over a preview it built by hand (plain JS, no type
    // checking). A missing block means "nothing to report", never a crash.
    const { pendingEventCount, unratableEventCount } = preview.usageRating ?? {
        pendingEventCount: 0,
        unratableEventCount: 0,
    };
    return {
        totals: preview.hasBillingPeriod
            ? {
                rated: nanos(preview.totals.ratedNanos, unit, money),
                funded: nanos(preview.totals.fundedNanos, unit, money),
                estimatedUnbilled: nanos(preview.totals.estimatedUnbilledUsageNanos, unit, money),
            }
            : null,
        // A number presented as final must never move: the terminal count and
        // the in-flight count are kept apart.
        unrated: pendingEventCount + unratableEventCount === 0
            ? null
            : {
                unratable: unratableEventCount > 0 ? requests(unratableEventCount) : null,
                pending: pendingEventCount > 0 ? requests(pendingEventCount) : null,
            },
        debt: hasDebt(preview.outstandingDebtNanos)
            ? {
                amount: nanos(preview.outstandingDebtNanos, unit, money),
                topUpsAvailable: preview.topUpsAvailable,
            }
            : null,
        windows: preview.windows.map((w) => ({
            id: w.windowId,
            range: `${formatDate(w.windowStart)} – ${formatDate(w.windowEnd)}`,
            chargeCount: w.chargeCount,
            rated: nanos(w.ratedNanos, unit, money),
        })),
        allowances: preview.allowances.map((a, i) => ({
            key: `${a.kind}-${i}`,
            kind: a.kind,
            kindLabel: allowanceKindLabel(a.kind),
            state: a.state,
            stateLabel: ALLOWANCE_STATE_LABEL[a.state],
            stateTone: ALLOWANCE_STATE_TONE[a.state],
            remaining: nanos(a.remainingNanos, unit, money),
            consumed: nanos(a.consumedNanos, unit, money),
            expires: a.expiresAt ? formatDate(a.expiresAt) : null,
            held: a.heldForDisputeNanos !== undefined
                ? nanos(a.heldForDisputeNanos, unit, money)
                : null,
            bar: null,
        })),
    };
}
function opaqueData(preview) {
    return {
        totals: null,
        unrated: null,
        debt: preview.hasOutstandingDebt
            ? { amount: null, topUpsAvailable: preview.topUpsAvailable }
            : null,
        windows: [],
        allowances: preview.allowances.map((a, i) => {
            const d = a.display;
            const barPct = Math.min(100, Math.round(d.consumedBasisPoints / 100));
            return {
                key: `${a.kind}-${i}`,
                kind: a.kind,
                kindLabel: allowanceKindLabel(a.kind),
                state: a.state,
                stateLabel: ALLOWANCE_STATE_LABEL[a.state],
                stateTone: ALLOWANCE_STATE_TONE[a.state],
                remaining: `${(d.remainingBasisPoints / 100).toFixed(0)}%`,
                consumed: `${(d.consumedBasisPoints / 100).toFixed(0)}%`,
                expires: a.expiresAt ? formatDate(a.expiresAt) : null,
                held: d.heldForDisputeBasisPoints !== undefined
                    ? `${(d.heldForDisputeBasisPoints / 100).toFixed(0)}%`
                    : null,
                bar: {
                    pct: barPct,
                    tone: barPct >= 90 ? "err" : barPct >= 70 ? "warn" : "ok",
                },
            };
        }),
    };
}
/**
 * Turn a bill preview as the platform returns it into what the parts show.
 * Pure: the flow and the props-fed `<BillPreview.View>` both use it.
 *
 * @param preview - From `fs.billing.getBillPreview()`, or `null`.
 * @param usageUnit - The unit usage is denominated in when the preview does
 *   not name one, usually `planUsageUnit(plan)`. Defaults to US dollars.
 */
export function billPreviewDataFrom(preview, usageUnit) {
    if (!preview)
        return EMPTY;
    const currentUnit = preview.usageUnit;
    const effectiveUnit = currentUnit
        ? currentUnit.kind === "credits"
            ? {
                kind: "credits",
                key: currentUnit.code,
                displayName: currentUnit.displayName,
            }
            : {
                kind: "money",
                code: currentUnit.code,
                displayName: currentUnit.displayName,
            }
        : (usageUnit ?? null);
    return {
        disclosure: preview.disclosure,
        recurringFee: preview.recurringFeeCents > 0
            ? formatCents(preview.recurringFeeCents, {
                currency: preview.currency.toUpperCase(),
            })
            : null,
        hasBillingPeriod: preview.hasBillingPeriod,
        ...(preview.disclosure === "transparent"
            ? transparentData(preview, effectiveUnit ?? USD)
            : opaqueData(preview)),
    };
}
const initial = () => ({
    preview: null,
    loading: true,
    error: null,
    plan: undefined,
});
function derive(state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    // The preview's amounts are in the business's usage unit, which the pinned
    // plan publishes — a credit-unit business must not read as dollars.
    const data = billPreviewDataFrom(open ? state.preview : null, state.plan ? planUsageUnit(state.plan) : null);
    const status = !open
        ? "closed"
        : state.loading && !state.preview
            ? "loading"
            : state.error
                ? "error"
                : !state.preview
                    ? "empty"
                    : "ready";
    return {
        status,
        data,
        loading: open ? state.loading : unsettled,
        error: open ? state.error : null,
        pending: null,
        confirming: null,
        errors: { action: null, fields: {} },
        can: resolveCan(view.access, ACTION_PERMISSIONS),
        access: view.level,
    };
}
/**
 * Create the bill-preview flow for one client and scope.
 *
 * ```ts
 * const flow = createBillPreviewFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * flow.getSnapshot().data.allowances;
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useBillPreviewFlow()`.
 */
export function createBillPreviewFlow(options) {
    const { fs } = options;
    const loadPreview = (rt, fresh = false) => {
        rt.update({ loading: true, error: null });
        return rt.read("preview", (signal) => fs.billing.getBillPreview(readOptions(signal, fresh)), (preview) => ({ preview, loading: false, error: null }), (error) => ({
            loading: false,
            error: {
                code: "load_failed",
                message: toPublicMessage(error, billPreviewCopy.loadFailed),
            },
        }));
    };
    const loadAll = (runtime) => {
        void loadPreview(runtime);
        // Supporting read: only names the usage unit, so a failure leaves the
        // preview's own unit (or dollars) rather than an error.
        void runtime.read("plan", (signal) => fs.me({ signal }), (me) => ({ plan: me?.currentPlan }));
    };
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        load: loadAll,
        // What is read is one organization's: under another it is dropped and
        // read again, and an answer still on its way is never shown.
        scope: () => clientScope(fs),
    });
    // A new session or a moved entitlement (a plan change, a top-up) changes
    // what is already on screen: read it again, as the data hooks do.
    const stopListening = fs.readCache.subscribe(() => {
        if (rt.isActive())
            loadAll(rt);
    });
    const actions = {
        async refresh() {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.refresh)
                return failed(FLOW_ERRORS.notAllowed);
            if (!rt.isActive())
                return failed(FLOW_ERRORS.notApplicable);
            await loadPreview(rt, true);
            const error = rt.state().error;
            return error ? failed(error) : succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        dispose() {
            stopListening();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
