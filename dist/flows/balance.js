// The balance flow: what the customer's account has left to spend, one entry
// per usage unit, with no markup. A read-only flow: its one action re-reads.
//
// Amounts are exact decimal strings formatted through ../format/unit-balance
// and never parsed to Number. An opaque plan carries only the share used and
// left, so no amount can reach a part.
import { readOptions } from "../cache.js";
import { toPublicMessage } from "../errors/index.js";
import { absoluteBalance, formatBalanceShare, formatUnitBalance, isNegativeBalance, } from "../format/unit-balance.js";
import { clientScope, createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, resolveCan, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the balance flow offers. */
export const balanceActions = defineActions({
    refresh: { label: "Refresh" },
});
const ACTION_PERMISSIONS = {
    refresh: "always",
};
/** What the "Add funds" link needs: the same permission as the top-up
 *  buttons it points at. */
const PAY_PERMISSION = "invoice:pay";
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Balance.*` part and the state attributes it emits. */
export const balanceParts = defineParts("balance", {
    root: ["status", "disclosure"],
    head: [],
    title: [],
    "unavailable-badge": [],
    loading: [],
    error: ["code"],
    list: [],
    row: ["unit", "exhausted", "source"],
    label: [],
    "state-badge": ["state"],
    amount: [],
    "share-bar": ["tone"],
    used: [],
    "updating-note": [],
    "add-funds-link": [],
});
export const balanceCopy = Object.freeze({
    title: "Balance",
    unavailable: "Unavailable",
    loadFailed: "Your balance could not be loaded.",
    loading: "Loading",
    owed: (amount) => `${amount} owed`,
    used: (amount) => `${amount} used`,
    remaining: (share) => `${share} remaining`,
    balanceOwed: "Balance owed",
    usedUp: "Used up",
    updating: "Updating",
    updatingHint: "Recent usage may not be counted yet.",
    addFunds: "Add funds",
    errors: Object.freeze({}),
});
/** Merge copy overrides onto the defaults. */
export function resolveBalanceCopy(overrides) {
    if (!overrides)
        return balanceCopy;
    return {
        ...balanceCopy,
        ...overrides,
        errors: { ...balanceCopy.errors, ...overrides.errors },
    };
}
/* ── Derivation (pure) ─────────────────────────────────────────── */
function amountEntry(balance) {
    const owed = isNegativeBalance(balance.available);
    return {
        kind: "amount",
        key: balance.unit.key,
        displayName: balance.unit.displayName,
        exhausted: balance.exhausted,
        source: balance.source,
        owed,
        available: owed
            ? formatUnitBalance(absoluteBalance(balance.available), balance.unit)
            : formatUnitBalance(balance.available, balance.unit),
        consumed: formatUnitBalance(balance.consumed, balance.unit),
    };
}
function shareEntry(balance) {
    const { consumedBasisPoints, remainingBasisPoints } = balance.display;
    const barPct = Math.min(100, Math.floor(consumedBasisPoints / 100));
    return {
        kind: "share",
        key: balance.unit.key,
        displayName: balance.unit.displayName,
        exhausted: balance.exhausted,
        source: balance.source,
        remaining: formatBalanceShare(remainingBasisPoints),
        consumed: formatBalanceShare(consumedBasisPoints),
        barPct,
        tone: barPct >= 90 ? "err" : barPct >= 70 ? "warn" : "ok",
    };
}
const isZero = (amount) => /^-?0(?:\.0+)?$/.test(amount);
/** A balance nothing was ever put into or taken from is not a spent balance:
 *  a plan that includes none and sells none still reports the zero. */
const everHeld = (balance) => ![
    balance.available,
    balance.granted,
    balance.revoked,
    balance.consumed,
].every(isZero);
/**
 * Turn balances as the platform returns them into what the parts show.
 * Pure: the flow and the props-fed `<Balance.View>` both use it.
 *
 * @param balances - From `fs.billing.getBalances()`, or `null` before a read.
 * @param addFunds - Whether a spent balance may link to where funds are added.
 */
export function balanceDataFrom(balances, addFunds) {
    if (!balances)
        return { disclosure: null, balances: [], addFunds: false };
    return {
        disclosure: balances.disclosure,
        balances: balances.disclosure === "transparent"
            ? balances.balances.filter(everHeld).map(amountEntry)
            : balances.balances.map(shareEntry),
        addFunds,
    };
}
const initial = () => ({
    balances: null,
    loading: true,
    error: null,
    plan: undefined,
});
function derive(state, view) {
    const { open } = view;
    const unsettled = view.access.settled === false && !view.disposed;
    // The link only goes where something can be bought: a plan that sells
    // top-ups, for a member allowed to pay (the same gate as the buttons —
    // a read-only gate above denies it too).
    const mayPay = resolveCan(view.access, { pay: PAY_PERMISSION }).pay;
    const sellsTopUps = (state.plan?.funding.topUps.length ?? 0) > 0;
    const data = balanceDataFrom(open ? state.balances : null, open && sellsTopUps && mayPay);
    const status = !open
        ? "closed"
        : state.loading && !state.balances
            ? "loading"
            : state.error
                ? "error"
                : data.balances.length === 0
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
 * Create the balance flow for one client and scope.
 *
 * ```ts
 * const flow = createBalanceFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * flow.getSnapshot().data.balances; // one entry per usage unit
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useBalanceFlow()`.
 */
export function createBalanceFlow(options) {
    const { fs } = options;
    const loadBalances = (rt, fresh = false) => {
        rt.update({ loading: true, error: null });
        return rt.read("balances", (signal) => fs.billing.getBalances(readOptions(signal, fresh)), (balances) => ({ balances, loading: false, error: null }), (error) => ({
            loading: false,
            error: {
                code: "load_failed",
                message: toPublicMessage(error, balanceCopy.loadFailed),
            },
        }));
    };
    const loadAll = (runtime) => {
        void loadBalances(runtime);
        // Supporting read: only decides the add-funds link, so a failure
        // leaves the balance without one rather than an error.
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
            await loadBalances(rt, true);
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
