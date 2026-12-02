"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// CancelSubscription — the shared cancel control (Billing free-tier CTA +
// Profile danger zone). A button opens a confirm dialog; confirming PERFORMS
// the cancel — free ends immediately, paid is scheduled for the period
// boundary — and the dialog shows that typed result ("Your subscription ends
// on <date>"), "Keep subscription" becomes "Close", and `onCancelled` fires
// so the host refreshes /me.
//
// Finding 68 (stage 2026-09-14, subscriber portal): confirm used to hard-redirect
// a paid subscriber into a hosted billing page that scheduled nothing. The
// confirm now calls the platform operation and renders what came back.
//
// Renders NULL when there is nothing to cancel. Whether a subscription can be
// cancelled is the platform's answer (`cancellable`), never a client guess:
// the cancel route refuses the same case, so the button is hidden exactly
// when pressing it would fail. The trigger is disabled without the
// `subscription:cancel` permission.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT of the public `Cancel` parts and
// nothing more (enforced by __tests__/plans-wiring.test.ts).
//
// A11y: role=dialog aria-modal, focus trap, Escape + overlay close, focus
// restore to the trigger. HEADLESS: emits `app-*` classes; the host styles.
import { Cancel } from "./parts/cancel.js";
import { makeSafe } from "./safe.js";
/** @param props - Optional class name and success callback. */
function CancelSubscriptionImpl({ className, onCancelled, } = {}) {
    return (_jsxs(Cancel.Root, { onCancelled: onCancelled, children: [_jsx(Cancel.Trigger, { className: className }), _jsx(Cancel.Overlay, { children: _jsxs(Cancel.Dialog, { children: [_jsx(Cancel.Title, {}), _jsx(Cancel.Consequence, {}), _jsx(Cancel.ActionError, {}), _jsx(Cancel.Result, {}), _jsxs("div", { className: "app-modal__actions", children: [_jsx(Cancel.KeepButton, {}), _jsx(Cancel.ConfirmButton, {})] })] }) })] }));
}
/**
 * A "Cancel subscription" button that opens a confirmation dialog. Confirming
 * cancels the subscription and the dialog shows when it ends; a paid plan
 * runs until the end of the current billing period.
 *
 * It renders nothing when there is nothing to cancel: no subscription, one
 * already scheduled to cancel or already ended, or a plan that cannot be
 * cancelled. The button is disabled for members without the
 * `subscription:cancel` permission. To arrange it yourself, use the
 * `Cancel` parts.
 *
 * @category Billing
 * @example Danger zone on the profile page
 * ```tsx
 * import { CancelSubscription } from "@farthershore/farthershore-js/components";
 *
 * declare function refreshAccount(): void;
 *
 * export function DangerZone() {
 *   return (
 *     <section className="danger-zone">
 *       <h2>Danger zone</h2>
 *       <CancelSubscription onCancelled={refreshAccount} />
 *     </section>
 *   );
 * }
 * ```
 */
export const CancelSubscription = makeSafe("Cancel subscription", CancelSubscriptionImpl);
