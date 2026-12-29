import { type ClientContext } from "../config.js";
import type { BillPreview, CancelSubscriptionResult, RestoreSubscriptionResult, ChangePlanResult, Subscription, UnitBalances } from "../types.js";
interface RawSubscription {
    subscriptionId: string;
    businessId?: string | null;
    environmentId?: string | null;
    compiledPlanId: string | null;
    lifecycle: string;
    paymentHealth?: string | null;
    plan: {
        id: string;
        planKey: string;
        displayName: string;
        monthlyPriceCents?: number;
        hasBillingPeriod?: boolean;
        canCharge?: boolean;
    } | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
    trialEndsAt?: string | null;
    canceledAt?: string | null;
    scheduledTransition?: {
        compiledPlanId?: string | null;
        effectiveAt?: string | null;
        kind?: string | null;
    } | null;
    canManageBilling?: boolean;
    cancellable: boolean;
    [k: string]: unknown;
}
/** Map canonical subscription identity and lifecycle from Core's wire DTO. */
export declare function mapSubscription(raw: RawSubscription): Subscription;
/** Map Core's bill-preview body → the SDK's {@link BillPreview}. */
export declare function mapBillPreview(raw: unknown): BillPreview;
/** Map Core's balance body → the SDK's {@link UnitBalances}. */
export declare function mapUnitBalances(raw: unknown): UnitBalances;
export interface BillingResource {
    /** The consumer's current subscription for this product, or null.
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle); the read is unmount-safe
     *  via the hook's active-flag and bounded by the cache TTL. */
    subscription(opts?: {
        signal?: AbortSignal;
    }): Promise<Subscription | null>;
    /** Open the hosted billing portal (payment method + invoices). Returns
     *  the URL to navigate to. This is also how invoices are viewed in V0. */
    openBillingPortal(input?: {
        returnUrl?: string;
    }): Promise<{
        url: string;
    }>;
    /** Cancel the current subscription. Free subs cancel inline; paid subs are
     *  scheduled on the provider for the end of the current billing period and
     *  the result carries the `cancelsAt` boundary. `reason` is recorded for
     *  churn analytics. */
    cancelSubscription(input?: {
        reason?: string;
    }): Promise<CancelSubscriptionResult>;
    /** Buy more prepaid balance. Starts a provider checkout for `amountCents`
     *  and returns the URL to send the subscriber to. Core gates this on
     *  `invoice:pay` and refuses (`INVALID_STATE`) for a plan that declares no
     *  prepaid funding. Each call starts its own checkout; nothing is funded
     *  until the subscriber completes one. Reconcile an uncertain result before
     *  starting another checkout. */
    addFunds(input: {
        amountCents: number;
        successUrl?: string;
        cancelUrl?: string;
    }): Promise<{
        checkoutUrl: string;
    }>;
    /** Reverse a scheduled cancel — the platform lifts `cancel_at_period_end`
     *  on the provider (paid) or flips a CANCELLED free sub back to ACTIVE. The
     *  result carries the platform's POST-restore `cancelAtPeriodEnd` so a
     *  caller can render the outcome instead of assuming it. */
    restoreSubscription(): Promise<RestoreSubscriptionResult>;
    /** Change an existing subscription to another plan. Core applies or
     *  schedules the transition according to the product's policy. */
    changePlan(input: {
        compiledPlanId: string;
        offerFingerprint: string;
    }): Promise<ChangePlanResult>;
    /** The subscriber's current-window bill preview (`GET /me/bill-preview`) —
     *  computed by Core through the SAME rating engine + ledger state as
     *  invoicing, so preview === invoice by construction. Honors the plan's
     *  rate disclosure: `transparent` carries windows / totals /
     *  nanodollar allowance balances; `opaque` carries allowance shape only (no
     *  amounts). Nanodollar fields are decimal STRINGS — format them with
     *  `format.formatNanos`, never `Number()`. Read-through cached; every
     *  entitlement mutation (subscribe / change plan / cancel / restore /
     *  migrate) busts it. Signed-out / no subscription → Core serves an empty
     *  transparent preview.
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle). */
    getBillPreview(opts?: {
        signal?: AbortSignal;
    }): Promise<BillPreview>;
    /** The signed-in subscriber's usage-unit balances (`GET /me/balance`): one
     *  per unit the account holds — money (`money:usd`) or the builder's
     *  credits. A plan that discloses pricing carries exact decimal amounts
     *  (`available` goes negative while usage has run past the balance); an
     *  opaque plan carries only the share used and left. `source: "estimate"`
     *  means recent calls may not be counted yet. Read-through cached; every
     *  entitlement mutation busts it. No subscription → an empty list.
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle). */
    getBalances(opts?: {
        signal?: AbortSignal;
    }): Promise<UnitBalances>;
}
export declare function createBillingResource(ctx: ClientContext): BillingResource;
export {};
