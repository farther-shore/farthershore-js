"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// SubscriberStatus.* — the customer's plan and where their subscription
// stands, as named parts.
//
//   <SubscriberStatus.Root>     // no children: plan, status and detail
//     <SubscriberStatus.Plan />
//     <SubscriberStatus.Status />
//     <SubscriberStatus.Detail />
//     <SubscriberStatus.Notice /> // a scheduled change, titled
//     <SubscriberStatus.Promo />
//   </SubscriberStatus.Root>
//
// Follows the `subscriber_status` access policy. Renders nothing when there is
// no subscriber; each part renders nothing when it has nothing to say.
import { forwardRef, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { getSubscriberStatusPresentation, } from "../../format/subscriber-lifecycle.js";
import { toPublicMessage } from "../../errors/index.js";
import { useMe, usePinnedPlan } from "../../react/index.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton, FsSkeletonGroup } from "../skeleton.js";
import { createPartFamily } from "./part.js";
export const subscriberStatusParts = defineParts("subscriber-status", {
    root: ["tone"],
    plan: [],
    status: ["tone"],
    detail: [],
    notice: [],
    promo: [],
});
export function subscriberStatusTone(presentation) {
    if (presentation.pendingCancellation)
        return "warn";
    const label = presentation.statusLabel.toLowerCase();
    if (label.includes("active"))
        return "ok";
    if (label.includes("trial"))
        return "info";
    return "muted";
}
/**
 * Where the signed-in customer's subscription stands, as the parts show it;
 * `null` while it loads, when it cannot be loaded, or with no subscriber. For
 * deciding what to arrange around the parts (or rendering your own).
 */
export function useSubscriberStatusPresentation() {
    const me = useMe();
    const pinnedPlan = usePinnedPlan();
    const subscriber = me.data?.subscriber;
    return subscriber
        ? getSubscriberStatusPresentation(subscriber, pinnedPlan.plan?.name)
        : null;
}
const family = createPartFamily({ displayName: "SubscriberStatus", definition: subscriberStatusParts });
const { part } = family;
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-subscriber-status",
    use: ({ tone }, props) => ({
        state: { tone },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Plan, {}), _jsx(Status, {}), _jsx(Detail, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ loading, failed, ...rest }, ref) {
    const me = useMe();
    const pinnedPlan = usePinnedPlan();
    if (me.isLoading) {
        if (loading !== undefined)
            return _jsx(_Fragment, { children: loading });
        return (_jsxs(FsSkeletonGroup, { className: "fs-subscriber-status", label: "Loading subscription", children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "pill" })] }));
    }
    if (me.error) {
        if (failed !== undefined)
            return _jsx(_Fragment, { children: failed });
        return (_jsx("span", { className: "fs-error", role: "alert", children: toPublicMessage(me.error, "We couldn't load your subscription. Please try again.") }));
    }
    const subscriber = me.data?.subscriber;
    if (!subscriber)
        return null;
    const presentation = getSubscriberStatusPresentation(subscriber, pinnedPlan.plan?.name);
    return (_jsx(family.Provider, { value: {
            presentation,
            tone: subscriberStatusTone(presentation),
            onPlan: subscriber.compiledPlanId !== null,
        }, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
// The gate sits inside Root (not `withGate`, which is not a ref-forwarding
// component) so a caller's ref still reaches the element.
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Subscriber status", renderError: crashed, children: _jsx(PermissionGate, { component: "subscriber_status", children: _jsx(RootInner, { ref: ref, ...rest }) }) }));
});
Root.displayName = "SubscriberStatus.Root";
/** The plan's name. `form="label"` reads "Pro plan" (still "No plan" for a
 *  customer on none). */
const Plan = part("plan", {
    tag: "span",
    displayName: "Plan",
    className: "fs-subscriber-status__plan",
    own: ["form"],
    use: ({ presentation, onPlan }, props) => ({
        children: props.children ??
            (props.form === "label" && onPlan
                ? `${presentation.planName} plan`
                : presentation.planName),
    }),
});
/** The status as a tag: Active, Trial, Cancels on …. */
const Status = part("status", {
    tag: "span",
    displayName: "Status",
    className: "fs-tag",
    use: ({ presentation, tone }, props) => presentation.statusLabel
        ? {
            state: { tone },
            className: `fs-tag--${tone}`,
            children: props.children ?? presentation.statusLabel,
        }
        : null,
});
/** What the status means for the customer: a trial's end, a pending
 *  cancellation, a scheduled plan change. */
const Detail = part("detail", {
    tag: "p",
    displayName: "Detail",
    className: "fs-subscriber-status__detail",
    use: ({ presentation }, props) => presentation.statusSubtext
        ? { children: props.children ?? presentation.statusSubtext }
        : null,
});
/** A scheduled change, pending cancellation or trial end, titled with the
 *  status: "Cancellation pending" over what it means. */
const Notice = part("notice", {
    tag: "section",
    displayName: "Notice",
    className: "fs-subscriber-notices__transition",
    use: ({ presentation }, props) => presentation.statusSubtext
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("p", { className: "fs-subscriber-notices__title", children: presentation.statusLabel }), _jsx("p", { className: "fs-subscriber-notices__detail", children: presentation.statusSubtext })] })),
        }
        : null,
});
/** An active promotion. */
const Promo = part("promo", {
    tag: "section",
    displayName: "Promo",
    className: "fs-subscriber-status__promo",
    use: ({ presentation }, props) => presentation.promo
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("p", { className: "fs-subscriber-notices__title", children: presentation.promo.title }), _jsx("p", { className: "fs-subscriber-notices__detail", children: presentation.promo.detail })] })),
        }
        : null,
});
/**
 * The signed-in customer's plan and subscription status as parts you arrange
 * yourself. `<SubscriberStatus.Root />` with no children shows the plan, its
 * status and what that status means. Every part takes `className`, DOM props,
 * a ref and `render`, and carries its `data-slot`; `Status` carries
 * `data-tone` (`ok`, `info`, `warn`, `muted`) for styling.
 *
 * @category Billing
 * @example Plan and status in a header
 * ```tsx
 * import { SubscriberStatus } from "@farthershore/farthershore-js/components";
 *
 * export function PlanBadge() {
 *   return (
 *     <SubscriberStatus.Root className="plan-badge">
 *       <SubscriberStatus.Plan />
 *       <SubscriberStatus.Status />
 *     </SubscriberStatus.Root>
 *   );
 * }
 * ```
 */
export const SubscriberStatus = { Root, Plan, Status, Detail, Notice, Promo };
