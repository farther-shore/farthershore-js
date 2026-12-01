"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsSubscriberStatus — three ready arrangements of the SubscriberStatus parts.
// Build your own from `SubscriberStatus.*` for anything else.
import { cx } from "./_internal.js";
import { SubscriberStatus, useSubscriberStatusPresentation, } from "./parts/subscriber-status.js";
import { makeSafe } from "./safe.js";
import { FsSkeleton, FsSkeletonGroup } from "./skeleton.js";
function FsSubscriberStatusArrangement({ variant = "summary", className, } = {}) {
    const presentation = useSubscriberStatusPresentation();
    if (variant === "notices") {
        // Nothing to announce (or not loaded yet): no box at all.
        if (!presentation?.statusSubtext && !presentation?.promo)
            return null;
        return (_jsxs(SubscriberStatus.Root, { className: cx("fs-subscriber-notices", className), loading: null, failed: null, children: [_jsx(SubscriberStatus.Notice, {}), _jsx(SubscriberStatus.Promo, { className: "fs-subscriber-notices__promo" })] }));
    }
    const skeleton = (summary) => (_jsxs(FsSkeletonGroup, { className: cx("fs-subscriber-status", summary && "fs-subscriber-status--summary", className), label: "Loading subscription", children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "pill" })] }));
    if (variant === "details") {
        return (_jsxs(SubscriberStatus.Root, { className: className, loading: skeleton(false), children: [_jsxs("div", { className: "fs-subscriber-status__field", children: [_jsx("span", { className: "fs-muted", children: "Plan" }), _jsx(SubscriberStatus.Plan, { render: _jsx("strong", {}) })] }), presentation?.statusLabel ? (_jsxs("div", { className: "fs-subscriber-status__field", children: [_jsx("span", { className: "fs-muted", children: "Status" }), _jsx(SubscriberStatus.Status, {})] })) : null, _jsx(SubscriberStatus.Detail, { className: "fs-muted" })] }));
    }
    return (_jsxs(SubscriberStatus.Root, { className: cx("fs-subscriber-status--summary", className), loading: skeleton(true), children: [_jsx(SubscriberStatus.Plan, { form: "label" }), _jsx(SubscriberStatus.Status, {})] }));
}
/**
 * The signed-in customer's plan and subscription status, including trials and
 * pending cancellations. Choose a `variant` for a compact header, an account
 * card, or a list of notices. Each variant is an arrangement of the
 * `SubscriberStatus` parts.
 *
 * Renders nothing when there is no subscriber, and the `notices` variant
 * shows nothing while loading or when the subscription cannot be loaded.
 * Follows the `subscriber_status` access policy.
 *
 * @example
 * ```tsx
 * import { FsSubscriberStatus } from "@farthershore/farthershore-js/components";
 *
 * export function AccountCard() {
 *   return (
 *     <section>
 *       <FsSubscriberStatus variant="details" />
 *       <FsSubscriberStatus variant="notices" />
 *     </section>
 *   );
 * }
 * ```
 * @category Billing
 */
// Its own error boundary: the empty check reads the subscription before the
// parts root (which has its own), so a throw there is contained too.
export const FsSubscriberStatus = makeSafe("Subscriber status", FsSubscriberStatusArrangement);
