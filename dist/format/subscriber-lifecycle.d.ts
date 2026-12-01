import type { SubscriberActivePromo, SubscriberDetail, SubscriberScheduledTransition } from "../types.js";
export type ScheduledTransitionCopy = {
    kind: string;
    statusLabel: string;
    statusSubtext: string;
    isPendingCancellation: boolean;
};
/**
 * Checks whether the subscriber has an active plan, which subscription-scoped
 * actions require. Browsing the portal itself does not need a plan.
 *
 * A subscription that has been cancelled keeps its plan but no longer counts
 * as active.
 *
 * @param subscriber - The current subscriber, or `null`/`undefined` when not
 *   loaded or signed out.
 * @returns `true` when the subscriber's status is `ACTIVE`, they are on a
 *   plan, and the subscription is not cancelled.
 * @category Billing
 */
export declare function hasPortalAccess(subscriber: SubscriberDetail | null | undefined): boolean;
/**
 * Checks whether the signed-in member may choose a plan for the selected
 * organization. The platform decides this; the SDK only reads it.
 *
 * @param subscriber - The current subscriber, or `null`/`undefined` when not
 *   loaded or signed out.
 * @returns `true` only when the subscriber's `planChoiceAllowed` is `true`.
 * @category Billing
 */
export declare function canChoosePlan(subscriber: SubscriberDetail | null | undefined): boolean;
export type SubscriberPromoCopy = {
    title: string;
    detail: string;
};
export type SubscriberStatusPresentation = {
    planName: string;
    statusLabel: string;
    statusSubtext: string | null;
    pendingCancellation: boolean;
    scheduledTransition: ScheduledTransitionCopy | null;
    promo: SubscriberPromoCopy | null;
};
export declare function humanizeSubscriberStatus(status: string | null | undefined): string;
export declare function getScheduledTransitionCopy(transition: SubscriberScheduledTransition | null | undefined): ScheduledTransitionCopy | null;
export declare function getSubscriberPromoCopy(promo: SubscriberActivePromo | null | undefined): SubscriberPromoCopy | null;
export declare function getSubscriberStatusPresentation(subscriber: SubscriberDetail, resolvedPlanName?: string | null): SubscriberStatusPresentation;
