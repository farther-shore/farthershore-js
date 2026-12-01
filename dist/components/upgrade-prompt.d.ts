import type { UpgradeTarget } from "../react/use-upgrade.js";
import type { LimitExceededError } from "../errors/index.js";
import type { Plan } from "../types.js";
interface UpgradePromptBaseProps {
    /** Appended to the root card or direct-plan button. */
    className?: string;
}
interface LimitUpgradePromptProps extends UpgradePromptBaseProps {
    /** The caught {@link LimitExceededError}. The prompt offers the cheapest
     *  plan that raises the limit. Card form only. */
    error: LimitExceededError;
    /** The plan to switch to. Button form only (`variant="button"`). */
    plan?: never;
    /** `"card"` (the default) explains a limit the customer hit and offers an
     *  upgrade. `"button"` is a single plan-change button for `plan`. */
    variant?: "card";
    /**
     * Called with the chosen upgrade only after a plan change that completed
     * in place. When the customer is sent to checkout instead, the change is not
     * complete yet and this is not called. Card form only.
     */
    onUpgraded?: (target: UpgradeTarget) => void;
    /** Called with the new plan after a change that completed in place (never
     *  before a redirect to checkout). Button form only. */
    onChanged?: never;
    /** Called when a move is scheduled for the end of the billing period
     *  instead of completing now. Button form only. */
    onScheduled?: never;
    /** Overrides the button label. Button form only. */
    label?: never;
    /** The customer's current plan, so the button can say whether the move is
     *  an upgrade or a switch and when it takes effect. Button form only. */
    currentPlan?: never;
}
interface DirectPlanUpgradePromptProps extends UpgradePromptBaseProps {
    /** The plan to switch to, typically one from the customer's available
     *  plans. */
    plan: Plan;
    /** Not used by the button form. */
    error?: never;
    /** Selects the button form: a single plan-change button for `plan`. */
    variant: "button";
    /**
     * The customer's current plan, so the button can say whether the move is an
     * upgrade (`Upgrade to <name>`) or a switch (`Switch to <name>`). A move to
     * a cheaper or same-price plan takes effect at the end of the billing
     * period, and a separate line below the button says so. Omit it and the
     * label is `Upgrade to <name>`, with no timing line.
     */
    currentPlan?: Plan | null;
    /** Overrides the label, which otherwise names the plan and whether the
     *  move is an upgrade or a switch. */
    label?: string;
    /** Called after an inline plan change (never before a redirect). */
    onChanged?: (plan: Plan) => void;
    /** Called when the move is scheduled for the end of the billing period
     *  instead (nothing has changed yet), with the instant it takes effect
     *  when known. */
    onScheduled?: (plan: Plan, effectiveAt: string | null) => void;
    /** Not used by the button form. */
    onUpgraded?: never;
}
export type UpgradePromptProps = LimitUpgradePromptProps | DirectPlanUpgradePromptProps;
/** @param props A caught limit error (card form), or a plan to switch to
 *  with `variant="button"`. */
declare function UpgradePromptImpl(props: UpgradePromptProps): import("react").JSX.Element;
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
export declare const UpgradePrompt: typeof UpgradePromptImpl;
export {};
