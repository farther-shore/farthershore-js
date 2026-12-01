"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Plans } from "./parts/plans.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/** @param props Optional overrides; every prop has a self-managed default. */
function PlansTableImpl({ availablePlans, currentPlan, featuredPlanId, className, renderHeader, emptyState, } = {}) {
    return (_jsx(Plans.Root, { plans: availablePlans, currentPlan: currentPlan, featuredPlanId: featuredPlanId, children: (plans) => (_jsxs(_Fragment, { children: [_jsx(Plans.Loading, {}), _jsx(Plans.Error, {}), emptyState === undefined ? (_jsx(Plans.Empty, {})) : (plans.data.emptyReason !== null && emptyState), plans.data.plans.length > 0 &&
                    renderHeader?.({ count: plans.data.plans.length }), _jsx(Plans.ActionError, {}), _jsx(Plans.Grid, { className: className })] })) }));
}
/**
 * Your live plan catalog as a grid of cards, each with a subscribe button that
 * starts checkout and then returns to your portal.
 * Works with no props: plans and the "Most popular" plan come from your
 * business.
 *
 * By default free plans are not shown as cards, since customers are already
 * enrolled on the free plan. Pass `currentPlan` to show every plan except the
 * customer's current one (the free plan only to paying customers). The
 * subscribe button is disabled for members who may not change the plan, and
 * the whole table follows the `plans_table` access policy. If it throws while
 * rendering, it shows a contained error instead of breaking the page. For a
 * card of your own, arrange the `Plans` parts.
 *
 * @example
 * ```tsx
 * import { PlansTable } from "@farthershore/farthershore-js/components";
 *
 * export function PlansPage() {
 *   return (
 *     <section>
 *       <h1>Choose a plan</h1>
 *       <PlansTable emptyState={<p>No paid plans yet.</p>} />
 *     </section>
 *   );
 * }
 * ```
 * @category Billing
 */
// Exported with its own error boundary, wrapped in THIS module so the barrel
// stays a pure, tree-shakeable re-export. Self-gated on "plans_table"; the
// Root's own gate for the same id passes through, so it gates once.
export const PlansTable = makeSafe("Plans", withGate(PlansTableImpl, "plans_table"));
