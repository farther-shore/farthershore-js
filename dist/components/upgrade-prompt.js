"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Plans } from "./parts/plans.js";
import { makeSafe } from "./safe.js";
/** @param props A caught limit error (card form), or a plan to switch to
 *  with `variant="button"`. */
function UpgradePromptImpl(props) {
    if (props.variant === "button") {
        const { plan } = props;
        return (_jsx(Plans.Offer, { plans: [plan], currentPlan: props.currentPlan ?? null, children: _jsx(Plans.Plan, { planId: plan.id, children: _jsxs("div", { children: [_jsx(Plans.Price, { unlessShown: true }), _jsx(Plans.ActionError, { variant: "note" }), _jsx(Plans.ChangeButton, { className: props.className, label: props.label, onChanged: props.onChanged, onScheduled: props.onScheduled }), _jsx(Plans.ChangeNote, {})] }) }) }));
    }
    return (_jsx(Plans.Offer, { limit: props.error, children: _jsx(Plans.LimitCard, { className: props.className, onUpgraded: props.onUpgraded }) }));
}
/**
 * Turns a plan limit into a one-click upgrade. Pass the {@link LimitExceededError}
 * you caught and it shows a card naming the cheapest plan that raises that
 * limit, with an upgrade button. With `variant="button"` and a `plan`, it is a
 * single plan-change button instead.
 *
 * The button starts checkout when the change needs one (for example, the
 * first paid plan) and otherwise changes the plan in place. It is disabled for
 * members who may not change the plan. When no plan raises the limit, the card
 * says so instead.
 *
 * @example Upgrade after a limit
 * ```tsx
 * import { UpgradePrompt } from "@farthershore/farthershore-js/components";
 * import { LimitExceededError } from "@farthershore/farthershore-js";
 *
 * export function LimitMessage({ error }: { error: unknown }) {
 *   if (!(error instanceof LimitExceededError)) return null;
 *   return <UpgradePrompt error={error} />;
 * }
 * ```
 * @example Plan-change button
 * ```tsx
 * import { UpgradePrompt } from "@farthershore/farthershore-js/components";
 * import type { Plan } from "@farthershore/farthershore-js";
 *
 * declare const plan: Plan;
 * declare const currentPlan: Plan | null;
 *
 * export function ChangePlanButton() {
 *   return (
 *     <UpgradePrompt
 *       variant="button"
 *       plan={plan}
 *       currentPlan={currentPlan}
 *       onChanged={() => window.location.reload()}
 *     />
 *   );
 * }
 * ```
 * @category Billing
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page. Wrapped in
// THIS module rather than the barrel so `export { UpgradePrompt }` stays a pure
// re-export and the components barrel remains tree-shakeable.
export const UpgradePrompt = makeSafe("Upgrade", UpgradePromptImpl);
