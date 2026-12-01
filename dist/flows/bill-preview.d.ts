import type { FartherShoreClient } from "../client.js";
import type { BillPreview, BucketState, UsageUnit } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the bill-preview flow offers. */
export declare const billPreviewActions: Readonly<{
    readonly refresh: {
        readonly label: "Refresh";
    };
}>;
export type BillPreviewAction = ActionName<typeof billPreviewActions>;
/** Every `BillPreview.*` part and the state attributes it emits. */
export declare const billPreviewParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "disclosure"];
    readonly head: readonly [];
    readonly title: readonly [];
    readonly "disclosure-badge": readonly [];
    readonly "unavailable-badge": readonly [];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly "recurring-fee": readonly [];
    readonly totals: readonly [];
    readonly "unrated-note": readonly [];
    readonly debt: readonly [];
    readonly windows: readonly [];
    readonly "usage-note": readonly [];
    readonly "debt-note": readonly [];
    readonly allowances: readonly [];
    readonly allowance: readonly ["kind", "state"];
    readonly "invoice-note": readonly [];
}>;
/** Stable codes for this flow's failures. */
export type BillPreviewErrorCode = "load_failed";
/** Every string the bill preview shows. */
export interface BillPreviewCopy {
    title: string;
    itemized: string;
    allowancesBadge: string;
    unavailable: string;
    loadFailed: string;
    loading: string;
    recurringFee: string;
    noRecurringFee: string;
    usageThisPeriod: string;
    coveredByAllowances: string;
    estimatedUnbilled: string;
    unratable: (requests: string) => string;
    pendingRating: (requests: string) => string;
    owedFromPastUsage: string;
    /** Shown with a debt on a plan that sells top-ups. */
    debtWithTopUps: string;
    /** Shown with a debt on a plan that does not. */
    debt: string;
    ratingWindows: string;
    allowances: string;
    remaining: (amount: string) => string;
    used: (amount: string) => string;
    expires: (date: string) => string;
    disputeHold: (amount: string) => string;
    billedOnInvoice: string;
    drawsDownCredit: string;
    owedOnInvoice: string;
    /** Text for a failure code. Replaces the default message. */
    errors: Partial<Record<BillPreviewErrorCode, string>>;
}
export declare const billPreviewCopy: BillPreviewCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveBillPreviewCopy(overrides?: Partial<BillPreviewCopy>): BillPreviewCopy;
/** One allowance, ready to show. On an opaque plan `remaining`, `consumed`
 *  and `held` are shares (`"62%"`), never amounts. */
export interface BillPreviewAllowance {
    readonly key: string;
    /** The allowance's kind as the platform names it (`included`, `prepaid`). */
    readonly kind: string;
    readonly kindLabel: string;
    readonly state: BucketState;
    readonly stateLabel: string;
    /** `success` (spendable), `neutral` (not yet), `warning` (no longer). */
    readonly stateTone: "success" | "neutral" | "warning";
    readonly remaining: string;
    readonly consumed: string;
    /** The expiry date, formatted, or `null`. */
    readonly expires: string | null;
    /** What a payment dispute holds, or `null`. */
    readonly held: string | null;
    /** The usage bar of an opaque allowance; `null` on an itemized one. */
    readonly bar: {
        readonly pct: number;
        readonly tone: "ok" | "warn" | "err";
    } | null;
}
export interface BillPreviewData {
    /** `null` until a preview has been read. */
    readonly disclosure: "transparent" | "opaque" | null;
    /** The recurring fee, formatted, or `null` when there is none. */
    readonly recurringFee: string | null;
    /** The plan bills on a period (a top-up-only plan does not). */
    readonly hasBillingPeriod: boolean;
    /** Itemized totals for the period. `null` on an opaque plan and on a plan
     *  with no billing period. */
    readonly totals: {
        readonly rated: string;
        readonly funded: string;
        readonly estimatedUnbilled: string;
    } | null;
    /** Served requests that are not priced: `unratable` never will be,
     *  `pending` still are being. Request counts, already worded. */
    readonly unrated: {
        readonly unratable: string | null;
        readonly pending: string | null;
    } | null;
    /** What is owed from usage that ran past the balance. `amount` is `null`
     *  on an opaque plan. `null` when nothing is owed. */
    readonly debt: {
        readonly amount: string | null;
        readonly topUpsAvailable: boolean;
    } | null;
    readonly windows: ReadonlyArray<{
        readonly id: string;
        readonly range: string;
        readonly chargeCount: number;
        readonly rated: string;
    }>;
    readonly allowances: readonly BillPreviewAllowance[];
}
/**
 * Where the flow is. The first that applies wins: `closed` (no access),
 * `loading` (first read in flight), `error` (the read failed), `empty` (no
 * preview), `ready`.
 */
export type BillPreviewStatus = "closed" | "loading" | "error" | "empty" | "ready";
export type BillPreviewSnapshot = FlowSnapshot<BillPreviewStatus, BillPreviewData, BillPreviewAction>;
export type BillPreviewFlow = Flow<BillPreviewSnapshot, typeof billPreviewActions>;
export interface CreateBillPreviewFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * Turn a bill preview as the platform returns it into what the parts show.
 * Pure: the flow and the props-fed `<BillPreview.View>` both use it.
 *
 * @param preview - From `fs.billing.getBillPreview()`, or `null`.
 * @param usageUnit - The unit usage is denominated in when the preview does
 *   not name one, usually `planUsageUnit(plan)`. Defaults to US dollars.
 */
export declare function billPreviewDataFrom(preview: BillPreview | null, usageUnit?: UsageUnit | null): BillPreviewData;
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
export declare function createBillPreviewFlow(options: CreateBillPreviewFlowOptions): BillPreviewFlow;
