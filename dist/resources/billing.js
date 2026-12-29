import { coreFetch } from "../http.js";
import { bustEntitlementCaches, cachedRead } from "../cache.js";
import { FartherShoreError } from "../errors/index.js";
import { mePath, requireBusinessId } from "./_shared.js";
import { scheduledTransitionOf } from "./plans.js";
/** Map canonical subscription identity and lifecycle from Core's wire DTO. */
export function mapSubscription(raw) {
    if (typeof raw.cancellable !== "boolean") {
        throw new FartherShoreError("Invalid subscription payload: cancellable is required");
    }
    for (const field of ["subscriptionId", "lifecycle"]) {
        if (typeof raw[field] !== "string" || raw[field].length === 0) {
            throw new FartherShoreError(`Invalid subscription payload: ${field} is required`);
        }
    }
    if (!("compiledPlanId" in raw) ||
        !(raw.compiledPlanId === null || typeof raw.compiledPlanId === "string")) {
        throw new FartherShoreError("Invalid subscription payload: compiledPlanId is required");
    }
    if (!("plan" in raw) ||
        !(raw.plan === null ||
            (typeof raw.plan === "object" &&
                typeof raw.plan.id === "string" &&
                typeof raw.plan.planKey === "string" &&
                typeof raw.plan.displayName === "string"))) {
        throw new FartherShoreError("Invalid subscription payload: canonical plan is required");
    }
    const st = raw.scheduledTransition;
    return {
        id: raw.subscriptionId,
        status: raw.lifecycle,
        planKey: raw.plan?.planKey ?? null,
        planName: raw.plan?.displayName ?? null,
        // FS-WIRE: core serializes this as businessId (route param is businessId); mapped to the SDK's businessId here.
        businessId: raw.businessId ?? null,
        compiledPlanId: raw.compiledPlanId,
        lifecycle: raw.lifecycle,
        paymentHealth: raw.paymentHealth ?? null,
        currentPeriodStart: raw.currentPeriodStart ?? null,
        currentPeriodEnd: raw.currentPeriodEnd ?? null,
        cancelAtPeriodEnd: raw.cancelAtPeriodEnd ?? false,
        trialEndsAt: raw.trialEndsAt ?? null,
        canceledAt: raw.canceledAt ?? null,
        scheduledTransition: st
            ? {
                compiledPlanId: st.compiledPlanId ?? null,
                effectiveAt: st.effectiveAt ?? null,
                kind: st.kind ?? null,
            }
            : null,
        canManageBilling: raw.canManageBilling ?? false,
        cancellable: raw.cancellable,
        // A cancel waits for the period end only when the period is paid for: a
        // free plan runs in monthly periods yet cancels at once.
        hasBillingPeriod: raw.plan?.hasBillingPeriod !== false && raw.plan?.canCharge !== false,
        raw,
    };
}
// ── Bill preview (`GET /me/bill-preview`) ────────────────────────────────────
// Core's `BillPreview` (services/portal-customer/get-bill-preview.ts). The
// mapper is a FAIL-CLOSED reader: anything that is not verbatim
// `disclosure: "transparent"` is read as OPAQUE, and an opaque preview keeps
// only allowances that carry an authored `display` — so a payload the SDK
// does not fully understand can never surface a nanodollar figure. Nanodollar
// fields are kept as the decimal STRINGS Core sends (never `Number()`).
const EMPTY_OPAQUE_PREVIEW = {
    currency: "usd",
    disclosure: "opaque",
    recurringFeeCents: 0,
    hasBillingPeriod: true,
    topUpsAvailable: false,
    allowances: [],
    hasOutstandingDebt: false,
};
function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
/** Read a nanodollar amount off the wire — a decimal-integer string (Core's
 *  form) or, tolerantly, a bigint / safe integer number. Anything else
 *  (`"1e9"`, `1.5`, `null`, missing) → `null` = UNAVAILABLE. Never `"0"`: a
 *  malformed amount must render as "unavailable", not as a wrong `$0`. */
function nanosString(v) {
    if (typeof v === "string" && /^-?\d+$/.test(v))
        return v;
    if (typeof v === "bigint")
        return v.toString();
    if (typeof v === "number" && Number.isSafeInteger(v))
        return String(v);
    return null;
}
const BUCKET_STATES = new Set([
    "PENDING",
    "AVAILABLE",
    "RETAINED",
    "EXPIRED",
    "CANCELLED",
]);
/** Core's `BucketState`, verbatim, or null for a value this reader does not
 *  know — the allowance is then dropped (fail-closed: the SDK never invents a
 *  lifecycle state for a balance it cannot place). */
function bucketState(v) {
    return typeof v === "string" && BUCKET_STATES.has(v)
        ? v
        : null;
}
function str(v, fallback = "") {
    return typeof v === "string" ? v : fallback;
}
function nullableIso(v) {
    return typeof v === "string" ? v : null;
}
function mapOpaqueDisplay(v) {
    if (!isRecord(v))
        return null;
    if (v.kind === "fraction" &&
        typeof v.consumedBasisPoints === "number" &&
        typeof v.remainingBasisPoints === "number") {
        return {
            kind: "fraction",
            consumedBasisPoints: v.consumedBasisPoints,
            remainingBasisPoints: v.remainingBasisPoints,
            ...(typeof v.heldForDisputeBasisPoints === "number"
                ? { heldForDisputeBasisPoints: v.heldForDisputeBasisPoints }
                : {}),
        };
    }
    return null;
}
/**
 * Read the unaccounted-usage block. A server that does not send it (or sends
 * something unreadable) is reported as SETTLED — the reader must not invent a
 * warning — but note that Core always sends it on a transparent preview.
 */
function mapUsageRating(raw) {
    const record = isRecord(raw) ? raw : {};
    const count = (value) => typeof value === "number" && Number.isFinite(value) && value > 0
        ? Math.floor(value)
        : 0;
    return {
        pendingEventCount: count(record.pendingEventCount),
        unratableEventCount: count(record.unratableEventCount),
        oldestUnratedServedAt: nullableIso(record.oldestUnratedServedAt),
    };
}
/** Map Core's bill-preview body → the SDK's {@link BillPreview}. */
export function mapBillPreview(raw) {
    if (!isRecord(raw))
        return EMPTY_OPAQUE_PREVIEW;
    const usageUnit = mapBalanceUnit(raw.usageUnit);
    const currency = str(raw.currency, "usd");
    const recurringFeeCents = typeof raw.recurringFeeCents === "number" ? raw.recurringFeeCents : 0;
    const hasBillingPeriod = raw.hasBillingPeriod !== false;
    const topUpsAvailable = raw.topUpsAvailable === true;
    const rawAllowances = Array.isArray(raw.allowances) ? raw.allowances : [];
    if (raw.disclosure === "transparent") {
        const totals = isRecord(raw.totals) ? raw.totals : {};
        const windows = (Array.isArray(raw.windows) ? raw.windows : [])
            .filter(isRecord)
            .map((w) => ({
            windowId: str(w.windowId),
            windowStart: str(w.windowStart),
            windowEnd: str(w.windowEnd),
            chargeCount: typeof w.chargeCount === "number" ? w.chargeCount : 0,
            ratedNanos: nanosString(w.ratedNanos),
        }));
        const allowances = [];
        for (const a of rawAllowances) {
            if (!isRecord(a))
                continue;
            const state = bucketState(a.state);
            if (!state)
                continue;
            allowances.push({
                kind: str(a.kind),
                state,
                remainingNanos: nanosString(a.remainingNanos),
                ...(a.heldForDisputeNanos === undefined
                    ? {}
                    : { heldForDisputeNanos: nanosString(a.heldForDisputeNanos) }),
                consumedNanos: nanosString(a.consumedNanos),
                expiresAt: nullableIso(a.expiresAt),
            });
        }
        return {
            currency,
            disclosure: "transparent",
            ...(usageUnit ? { usageUnit } : {}),
            recurringFeeCents,
            hasBillingPeriod,
            topUpsAvailable,
            windows,
            invoices: (Array.isArray(raw.invoices) ? raw.invoices : [])
                .filter(isRecord)
                .map((invoice) => ({
                status: str(invoice.status),
                settled: invoice.settled === true,
            })),
            totals: {
                ratedNanos: nanosString(totals.ratedNanos),
                fundedNanos: nanosString(totals.fundedNanos),
                estimatedUnbilledUsageNanos: nanosString(totals.estimatedUnbilledUsageNanos),
            },
            allowances,
            outstandingDebtNanos: nanosString(raw.outstandingDebtNanos),
            usageRating: mapUsageRating(raw.usageRating),
        };
    }
    // Opaque (authored, failed-closed by Core, or unrecognized by this reader):
    // allowance shape only, and only allowances with an authored display.
    const allowances = [];
    for (const a of rawAllowances) {
        if (!isRecord(a))
            continue;
        const display = mapOpaqueDisplay(a.display);
        const state = bucketState(a.state);
        if (!display || !state)
            continue;
        allowances.push({
            kind: str(a.kind),
            state,
            expiresAt: nullableIso(a.expiresAt),
            display,
        });
    }
    return {
        currency,
        disclosure: "opaque",
        ...(usageUnit ? { usageUnit } : {}),
        recurringFeeCents,
        hasBillingPeriod,
        topUpsAvailable,
        allowances,
        hasOutstandingDebt: raw.hasOutstandingDebt === true,
    };
}
// ── Usage-unit balances (`GET /me/balance`) ─────────────────────────────────
// Core's `PortalBalanceResponse` (contracts commerce/unit-balance-read.ts),
// mirrored privately. FAIL-CLOSED like the bill preview: anything that is not
// verbatim `disclosure: "transparent"` is read as OPAQUE and keeps only
// balances with a readable fraction display, so a body this reader does not
// understand can never surface an amount. A balance whose unit or amounts do
// not parse is dropped, never shown as zero.
const SIGNED_DECIMAL = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]{1,9})?$/;
function decimal(v) {
    return typeof v === "string" && SIGNED_DECIMAL.test(v) && v !== "-0"
        ? v
        : null;
}
function unsignedDecimal(v) {
    const value = decimal(v);
    return value !== null && !value.startsWith("-") ? value : null;
}
function mapBalanceUnit(v) {
    if (!isRecord(v))
        return null;
    if (v.kind !== "money" && v.kind !== "credits")
        return null;
    const key = str(v.key);
    const code = str(v.code);
    const displayName = str(v.displayName);
    if (!key || !code || !displayName)
        return null;
    return { key, kind: v.kind, code, displayName };
}
function mapBalanceMeta(v) {
    if (typeof v.exhausted !== "boolean" || typeof v.asOf !== "string")
        return null;
    // Anything but an explicit `live` is an estimate: the reader never claims
    // an exactness the platform did not state.
    const source = v.source === "live" ? "live" : "estimate";
    return { exhausted: v.exhausted, source, asOf: v.asOf };
}
function isBasisPoints(v) {
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 10_000;
}
/** Map Core's balance body → the SDK's {@link UnitBalances}. */
export function mapUnitBalances(raw) {
    const rows = isRecord(raw) && Array.isArray(raw.balances) ? raw.balances : [];
    if (isRecord(raw) && raw.disclosure === "transparent") {
        const balances = [];
        for (const row of rows) {
            if (!isRecord(row))
                continue;
            const unit = mapBalanceUnit(row.unit);
            const meta = mapBalanceMeta(row);
            const available = decimal(row.available);
            const granted = unsignedDecimal(row.granted);
            const revoked = unsignedDecimal(row.revoked);
            const consumed = unsignedDecimal(row.consumed);
            if (!unit ||
                !meta ||
                available === null ||
                granted === null ||
                revoked === null ||
                consumed === null)
                continue;
            balances.push({ unit, available, granted, revoked, consumed, ...meta });
        }
        return { disclosure: "transparent", balances };
    }
    const balances = [];
    for (const row of rows) {
        if (!isRecord(row))
            continue;
        const unit = mapBalanceUnit(row.unit);
        const meta = mapBalanceMeta(row);
        const display = mapOpaqueDisplay(row.display);
        if (!unit ||
            !meta ||
            !display ||
            !isBasisPoints(display.consumedBasisPoints) ||
            !isBasisPoints(display.remainingBasisPoints))
            continue;
        balances.push({ unit, display, ...meta });
    }
    return { disclosure: "opaque", balances };
}
export function createBillingResource(ctx) {
    return {
        async subscription(options) {
            // Read-through cached (cache.ts) — see keys.list for the contract.
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, ["billing", businessId], async () => {
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/subscription"),
                });
                if (!raw)
                    return null;
                return mapSubscription(raw);
            }, options);
        },
        async openBillingPortal(input = {}) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/billing-portal-session"),
                body: { returnUrl: input.returnUrl },
            });
            return { url: raw.url };
        },
        async cancelSubscription(input = {}) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/cancel"),
                body: {
                    // Only forward the keys the caller supplied — core's cancelSchema is
                    // `.strict()`, and the no-arg case must POST an empty body.
                    ...(input.reason !== undefined ? { reason: input.reason } : {}),
                },
            });
            bustEntitlementCaches(ctx);
            // Core answers with the subscription DTO plus `cancelsAt` — the period
            // boundary the provider confirmed. Fall back to the DTO's own
            // `currentPeriodEnd`, but ONLY when the body also says the cancel is
            // scheduled: a period end on a subscription that is not cancelling is
            // not a cancellation date, and rendering it as one is the lie that
            // finding 68 was about.
            const cancelsAt = typeof raw?.cancelsAt === "string"
                ? raw.cancelsAt
                : raw?.cancelAtPeriodEnd === true &&
                    typeof raw?.currentPeriodEnd === "string"
                    ? raw.currentPeriodEnd
                    : null;
            return {
                subscription: raw?.subscription,
                cancelsAt,
                raw,
            };
        },
        async addFunds(input) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/balance-top-up"), // FS-WIRE: core's route path, verbatim
                body: {
                    amountCents: input.amountCents,
                    ...(input.successUrl !== undefined
                        ? { successUrl: input.successUrl }
                        : {}),
                    ...(input.cancelUrl !== undefined
                        ? { cancelUrl: input.cancelUrl }
                        : {}),
                },
            });
            if (typeof raw?.checkoutUrl !== "string" || raw.checkoutUrl === "") {
                // A 200 with no URL is not a success: nothing was funded and there is
                // nowhere to send the subscriber. Fail loudly rather than no-op.
                throw new FartherShoreError("Adding funds did not return a checkout URL");
            }
            return { checkoutUrl: raw.checkoutUrl };
        },
        async restoreSubscription() {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/restore"),
            });
            bustEntitlementCaches(ctx);
            // Core answers with the subscription DTO, re-read after it dropped the
            // provider snapshot cache — so `cancelAtPeriodEnd` here is the state the
            // un-cancel established, not the state being undone. Read it ONLY when
            // the body actually carries a boolean: inventing `false` would claim a
            // restore the platform never confirmed, the mirror of the lie finding 68
            // was about.
            const cancelAtPeriodEnd = typeof raw?.cancelAtPeriodEnd === "boolean"
                ? raw.cancelAtPeriodEnd
                : null;
            return {
                subscription: raw?.subscription,
                cancelAtPeriodEnd,
                raw,
            };
        },
        async changePlan(input) {
            const businessId = requireBusinessId(ctx);
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/change-plan"),
                // Core's changePlanSchema is strict. Existing-subscription changes are
                // applied or scheduled inline, so checkout redirect URLs belong only
                // to plans.subscribe/startOnboarding and must not be sent here.
                body: {
                    compiledPlanId: input.compiledPlanId,
                    offerFingerprint: input.offerFingerprint,
                },
            });
            // Not when the answer is a page to leave for (checkout or the billing
            // portal): nothing changed yet, and the wake re-renders the page that
            // asked before it can follow the link. See plans.subscribe.
            const leaving = typeof (raw?.checkoutUrl ?? raw?.url) === "string" ||
                typeof raw?.portalRedirect?.url ===
                    "string";
            if (!leaving)
                bustEntitlementCaches(ctx);
            return {
                subscription: raw?.subscription,
                checkoutUrl: raw?.checkoutUrl ??
                    raw?.url ??
                    null,
                portalRedirect: raw?.portalRedirect ?? null,
                // An inline change answers with the subscription itself, which names
                // a move that waits for the period end.
                scheduledTransition: scheduledTransitionOf(raw?.subscription ?? raw),
                raw,
            };
        },
        async getBillPreview(options) {
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, ["billPreview", businessId], async () => {
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/bill-preview"),
                });
                return mapBillPreview(raw);
            }, options);
        },
        async getBalances(options) {
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, ["balances", businessId], async () => {
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/balance"),
                });
                return mapUnitBalances(raw);
            }, options);
        },
    };
}
