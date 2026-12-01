"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// Trial.* — the customer's free trial, as named parts.
//
//   <Trial.Root>             // no children: the countdown
//     <Trial.Countdown />
//     <Trial.UpgradeButton onClick={…} />
//   </Trial.Root>
//
// Renders nothing when the customer is not on a trial (or it ended, or the
// subscription is still loading), so it can be mounted unconditionally.
import { forwardRef, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { trialDaysRemaining } from "../../format/catalog-display.js";
import { useBilling } from "../../react/index.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
export const trialParts = defineParts("trial", {
    root: ["daysLeft", "endsToday"],
    countdown: [],
    upgradeButton: [],
});
export const trialCopy = Object.freeze({
    endsToday: "Your free trial ends today.",
    daysLeft: (days) => `${days} days left in your free trial.`,
    upgrade: "Upgrade now",
});
const family = createPartFamily({
    displayName: "Trial",
    definition: trialParts,
});
const { part } = family;
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-trial",
    use: ({ daysLeft }, props) => ({
        state: { daysLeft, endsToday: daysLeft === 1 },
        props: { role: "status", "aria-live": "polite" },
        children: props.children ?? _jsx(Countdown, {}),
    }),
});
const RootInner = forwardRef(function RootInner({ copy, ...rest }, ref) {
    const { data } = useBilling();
    const daysLeft = data ? trialDaysRemaining(data) : null;
    if (daysLeft == null)
        return null;
    return (_jsx(family.Provider, { value: { daysLeft, copy: { ...trialCopy, ...copy } }, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Trial status", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "Trial.Root";
/** "12 days left in your free trial." / "Your free trial ends today." */
const Countdown = part("countdown", {
    tag: "span",
    displayName: "Countdown",
    className: "fs-trial__text",
    use: ({ daysLeft, copy }, props) => ({
        children: props.children ??
            (daysLeft === 1 ? copy.endsToday : copy.daysLeft(daysLeft)),
    }),
});
/** The call to action. Give it `onClick` (or `render` a link). */
const UpgradeButton = part("upgradeButton", {
    tag: "button",
    displayName: "UpgradeButton",
    className: "fs-btn fs-btn--primary fs-btn--sm fs-trial__cta",
    use: ({ copy }, props) => ({
        children: props.children ?? copy.upgrade,
    }),
});
/**
 * The customer's free trial as parts you arrange yourself. `<Trial.Root />`
 * with no children shows the countdown; add `Trial.UpgradeButton` for a call
 * to action. The root carries `data-days-left` and `data-ends-today`.
 *
 * @category Billing
 * @example A trial bar with a link to plans
 * ```tsx
 * import { Trial } from "@farthershore/farthershore-js/components";
 *
 * export function TrialBar() {
 *   return (
 *     <Trial.Root className="trial-bar">
 *       <Trial.Countdown />
 *       <Trial.UpgradeButton render={<a href="/plans" />}>See plans</Trial.UpgradeButton>
 *     </Trial.Root>
 *   );
 * }
 * ```
 */
export const Trial = { Root, Countdown, UpgradeButton };
