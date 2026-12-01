"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Plans } from "./parts/plans.js";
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
export function PricingPlanCard({ plan, featured, action, docsLink, }) {
    return (_jsx(Plans.Display, { plans: [plan], featuredPlanId: featured ? plan.id : null, children: _jsxs(Plans.Card, { planId: plan.id, variant: "pricing", children: [_jsx(Plans.Badge, {}), _jsx(Plans.Name, {}), _jsx(Plans.Price, {}), _jsxs("div", { className: "site-plancard__meta", children: [_jsx(Plans.Billing, {}), _jsx(Plans.Trial, {})] }), _jsx(Plans.Description, {}), _jsx(Plans.Features, { docsLink: docsLink }), _jsx(Plans.PurchaseNotice, {}), _jsx("div", { className: "site-plancard__action", children: action })] }) }));
}
