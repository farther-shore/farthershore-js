import type { ReactNode } from "react";
import type { Plan } from "../types.js";
/**
 * One plan presented as a pricing card: name, price, billing label, trial,
 * features and the published terms (included value, rates, top-ups). You supply the call to
 * action, so the same card works on a public pricing page and in a signed-in
 * billing page.
 *
 * It only presents the plan you pass: it fetches nothing and is not gated.
 * For a usage-priced plan that publishes no rates, it links to your docs
 * instead.
 *
 * @param props The plan, whether it is featured, and the call to action.
 * @example
 * ```tsx
 * import {
 *   PricingPlanCard,
 *   UpgradePrompt,
 * } from "@farthershore/farthershore-js/components";
 * import type { Plan } from "@farthershore/farthershore-js";
 *
 * declare const plans: Plan[];
 * declare const currentPlan: Plan | null;
 *
 * export function PlanGrid() {
 *   return (
 *     <div className="plan-grid">
 *       {plans.map((plan, i) => (
 *         <PricingPlanCard
 *           key={plan.id}
 *           plan={plan}
 *           featured={i === 1}
 *           action={
 *             <UpgradePrompt
 *               variant="button"
 *               plan={plan}
 *               currentPlan={currentPlan}
 *             />
 *           }
 *         />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 * @category Billing
 */
export declare function PricingPlanCard({ plan, featured, action, docsLink, }: {
    /** The plan to present. */
    plan: Plan;
    /** Highlight this card with a "Popular" chip and a featured wrapper. */
    featured: boolean;
    /** The call to action rendered at the bottom of the card, such as a
     *  sign-up link or an `<UpgradePrompt variant="button">`. */
    action: ReactNode;
    /** The "see the docs" link for usage-priced plans — pass the host router's
     *  link component; defaults to a plain anchor at /docs. */
    docsLink?: ReactNode;
}): import("react").JSX.Element;
