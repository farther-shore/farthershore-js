import type { FartherShoreClient } from "../client.js";
import type { Subscription } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the cancel flow offers. */
export declare const cancelActions: Readonly<{
    readonly cancelSubscription: {
        readonly label: "Cancel subscription";
        readonly destructive: true;
        readonly confirm: true;
        readonly requires: readonly ["cancellation"];
    };
    readonly confirm: {
        readonly label: "Yes, cancel";
        readonly requires: readonly ["cancellation"];
    };
    readonly cancel: {
        readonly label: "Keep subscription";
    };
}>;
export type CancelAction = ActionName<typeof cancelActions>;
/** Every `Cancel.*` part and the state attributes it emits. */
export declare const cancelParts: import("./index.js").PartsDefinition<{
    readonly trigger: readonly ["disabled", "destructive", "confirm"];
    readonly overlay: readonly ["status"];
    readonly dialog: readonly ["status"];
    readonly title: readonly [];
    readonly consequence: readonly ["auto"];
    readonly "action-error": readonly ["code"];
    readonly result: readonly [];
    readonly "keep-button": readonly ["disabled"];
    readonly "confirm-button": readonly ["disabled", "pending", "destructive"];
}>;
export type CancelErrorCode = "cancel_failed";
/** Every string the cancel control shows. */
export interface CancelCopy {
    trigger: string;
    title: string;
    keep: string;
    close: string;
    confirm: string;
    cancelling: string;
    /** The result when the platform reported the date the subscription ends. */
    endsOn: (date: string) => string;
    scheduled: string;
    cancelled: string;
    errors: Partial<Record<CancelErrorCode, string>>;
}
export declare const cancelCopy: CancelCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveCancelCopy(overrides?: Partial<CancelCopy>): CancelCopy;
export interface CancelData {
    /** There is a subscription the customer can cancel right now. False while
     *  it loads, when there is none, when a cancel is already scheduled or
     *  done, and when the platform says this plan has nothing to cancel. */
    readonly available: boolean;
    /** The subscription runs in paid billing periods: a cancel lands at the end
     *  of the current one instead of now. A free plan cancels now. */
    readonly hasBillingPeriod: boolean;
}
/** What a finished cancel returned. */
export interface CancelOutcome {
    /** When the subscription ends, or `null` when the platform reported no
     *  date (never invent one). */
    readonly cancelsAt: string | null;
}
/**
 * Where the flow is. First match wins: `closed` (no access), `unavailable`
 * (nothing to cancel), `cancelling`, `cancelled` (the result is on screen),
 * `confirming`, `idle`.
 */
export type CancelStatus = "closed" | "unavailable" | "cancelling" | "cancelled" | "confirming" | "idle";
export interface CancelSnapshot extends FlowSnapshot<CancelStatus, CancelData, CancelAction> {
    /** Per action, the notices it requires. */
    readonly requires: Readonly<Record<CancelAction, readonly string[]>>;
    /** Each required notice's text. */
    readonly notices: {
        readonly cancellation: string;
    };
    /** The finished cancel. Stays until the flow is disposed. */
    readonly outcome: CancelOutcome | null;
}
/** The subscription read, as the host supplies it. */
export interface CancelSubscriptionInput {
    data: Subscription | null | undefined;
    loading: boolean;
}
export type CancelFlow = Flow<CancelSnapshot, typeof cancelActions> & {
    /** Supply the subscription read (React does, from `useBilling()`). */
    setSubscription(subscription: CancelSubscriptionInput): void;
};
/** Where the flow reads the subscription and performs the cancel. */
export interface CancelSource {
    /** Carry out the cancel. */
    cancel(): Promise<{
        cancelsAt?: string | null;
    }>;
    /** Read the subscription. Not used once the host calls
     *  `setSubscription` or passes `subscription`. */
    read?(signal: AbortSignal): Promise<Subscription | null>;
}
/** A {@link CancelSource} over the client. */
export declare function cancelSourceFromClient(fs: FartherShoreClient): CancelSource;
export interface CreateCancelFlowOptions {
    /** The client, or a source of your own. */
    fs?: FartherShoreClient;
    source?: CancelSource;
    /** The subscription read, when the host already has it. */
    subscription?: CancelSubscriptionInput;
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
    /** What `source` currently acts on. Defaults to the client's business and
     *  organization. Under another value the flow starts over: an open confirm
     *  step closes and a late answer is dropped. */
    scope?: () => unknown;
}
/** Whether the platform says this subscription can be cancelled now. The
 *  answer is the platform's (`cancellable`): never guessed from the body. */
export declare function subscriptionCancellable(subscription: Subscription | null | undefined): boolean;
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
export declare function createCancelFlow(options: CreateCancelFlowOptions): CancelFlow;
