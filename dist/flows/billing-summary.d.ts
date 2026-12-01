import { type StatusChip } from "../format/catalog-display.js";
import type { BillPreview, Plan, Subscription, TopUpOffer, UsageUnit } from "../types.js";
import { type InputFlow } from "./input-flow.js";
import { type ActionName, type FlowSnapshot } from "./kit/index.js";
/** Every action the billing summary flow offers. */
export declare const billingSummaryActions: Readonly<{
    readonly manageBilling: {
        readonly label: "Manage billing";
    };
    readonly keepSubscription: {
        readonly label: "Keep subscription";
    };
    readonly buyTopUp: {
        readonly input: {
            readonly key: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The top-up pack's key, from `data.topUps`.";
            };
        };
        readonly label: "Buy";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type BillingSummaryAction = ActionName<typeof billingSummaryActions>;
/** Every `Billing.*` part and the state attributes it emits. */
export declare const billingSummaryParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly title: readonly [];
    readonly "status-chip": readonly ["tone"];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly plan: readonly [];
    readonly cancellation: readonly [];
    readonly "keep-button": readonly ["disabled", "pending"];
    readonly balance: readonly ["known"];
    readonly "action-error": readonly ["code"];
    readonly "manage-button": readonly ["disabled", "pending"];
    readonly "top-up-button": readonly ["disabled", "pending"];
}>;
/** Stable codes for this flow's failures. */
export type BillingSummaryErrorCode = "load_failed" | "portal_failed" | "keep_failed" | "top_up_failed";
/** Every string the billing summary shows. */
export interface BillingSummaryCopy {
    title: string;
    plan: string;
    balance: string;
    /** Shown for a value the platform did not report. */
    unknown: string;
    cancelsOn: (date: string) => string;
    cancelsAtPeriodEnd: string;
    keep: string;
    keeping: string;
    manage: string;
    opening: string;
    /** A top-up button; `offer` reads like "$10 for $10 of usage". */
    buy: (offer: string) => string;
    loading: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<BillingSummaryErrorCode, string>>;
}
export declare const billingSummaryCopy: BillingSummaryCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveBillingSummaryCopy(overrides?: Partial<BillingSummaryCopy>): BillingSummaryCopy;
export interface BillingSummaryData {
    /** The subscription's status as a short label and a tone, once known. */
    readonly chip: StatusChip | null;
    /** The plan's name, or `null` when the platform reported none. */
    readonly planName: string | null;
    /** A scheduled cancellation: the date it takes effect when the platform
     *  supplied one. `null` when nothing is scheduled. */
    readonly cancellation: {
        readonly date: string | null;
    } | null;
    /** The remaining prepaid balance, on a plan that holds one. `nanos` is
     *  `null` when it cannot be told (which is not the same as empty). */
    readonly balance: {
        readonly nanos: string | null;
        readonly unit: UsageUnit | null;
        readonly currency: string | undefined;
    } | null;
    /** The top-up packs the customer may buy. Empty without permission. */
    readonly topUps: readonly TopUpOffer[];
    /** The plan's currency, for formatting a pack's price. */
    readonly currency: string | undefined;
    /** The billing portal is available to this customer. */
    readonly portalAvailable: boolean;
    /** The scheduled cancellation can be taken back by this customer. */
    readonly keepAvailable: boolean;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (disposed), an action in flight (`opening` / `keeping` /
 * `buying`), `loading`, `failed` (the read failed), `idle`.
 */
export type BillingSummaryStatus = "closed" | "opening" | "keeping" | "buying" | "loading" | "failed" | "idle";
export type BillingSummarySnapshot = FlowSnapshot<BillingSummaryStatus, BillingSummaryData, BillingSummaryAction>;
/** What the host tells the flow. */
export interface BillingSummaryInput {
    subscription: Subscription | null;
    loading: boolean;
    /** The subscription read's failure, if it failed. */
    error: unknown;
    /** The plan the customer is on. */
    plan: Plan | null;
    preview: BillPreview | null;
    /** The customer may change payment state (portal, top-ups). */
    canPay: boolean;
    /** The customer may take back a scheduled cancellation. */
    canRestore: boolean;
}
export type BillingSummaryFlow = InputFlow<BillingSummarySnapshot, BillingSummaryInput, typeof billingSummaryActions>;
export interface CreateBillingSummaryFlowOptions {
    /** Start a billing-portal session and return its URL. */
    openBillingPortal: (input: {
        returnUrl?: string;
    }) => Promise<{
        url: string;
    }>;
    /** Start a top-up checkout and return its URL. */
    addFunds: (input: {
        amountCents: number;
    }) => Promise<{
        checkoutUrl: string;
    }>;
    /** Take back a scheduled cancellation, then refresh the subscription. */
    restore: () => Promise<unknown>;
    /** The page to come back to from the billing portal. */
    returnUrl?: () => string | undefined;
    /** Send the customer to `url`. `destination` says which page it is. */
    navigate: (url: string, destination: "portal" | "checkout") => void;
    /** The starting input. Push later changes with `setInput()`. */
    input?: Partial<BillingSummaryInput>;
    /** What the callbacks above currently act on, e.g. the client's
     *  organization. A portal or checkout URL that answers after it changed is
     *  not navigated to. */
    scope?: () => unknown;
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
export declare function createBillingSummaryFlow(options: CreateBillingSummaryFlowOptions): BillingSummaryFlow;
