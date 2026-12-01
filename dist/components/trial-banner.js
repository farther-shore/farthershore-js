"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// TrialBanner — a slim countdown banner while the subscription is on a free
// trial: the default arrangement of the `Trial` parts. Renders NULL when the
// subscriber is not on a trial so a host can mount it unconditionally.
//
// a11y: role="status" + aria-live="polite" so the days-remaining countdown is
// announced; an optional "Upgrade" action carries an accessible name.
import { Trial } from "./parts/trial.js";
import { makeSafe } from "./safe.js";
/** The default arrangement of the `Trial` parts. */
function TrialBannerImpl({ className, onUpgrade, upgradeLabel, } = {}) {
    return (_jsxs(Trial.Root, { className: className, children: [_jsx(Trial.Countdown, {}), onUpgrade && (_jsx(Trial.UpgradeButton, { onClick: onUpgrade, children: upgradeLabel }))] }));
}
/**
 * A slim banner counting down the days left in the customer's free trial,
 * with an optional upgrade button. Renders nothing when the customer is not
 * on a trial, so you can mount it unconditionally.
 *
 * @example
 * ```tsx
 * import { TrialBanner } from "@farthershore/farthershore-js/components";
 *
 * export function DashboardHeader() {
 *   return (
 *     <TrialBanner
 *       upgradeLabel="See plans"
 *       onUpgrade={() => window.location.assign("/plans")}
 *     />
 *   );
 * }
 * ```
 * @category Billing
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page. Wrapped in
// THIS module rather than the barrel so `export { TrialBanner }` stays a pure
// re-export and the components barrel remains tree-shakeable.
export const TrialBanner = makeSafe("Trial status", TrialBannerImpl);
