import type { ReactNode } from "react";
import type { Plan } from "../types.js";
export interface PlansTableProps {
    /** Eligibility-scoped plan catalog, for example `/me.availablePlans`.
     *  When omitted, the public product catalog is used. */
    availablePlans?: Plan[];
    /** The customer's current plan. When given, the table shows every plan
     *  except this one, including the free plan for a paying customer. Omit to
     *  show the catalog without free plans. */
    currentPlan?: Plan | null;
    /** Override the featured ("Most popular") plan; defaults to the product's
     *  configured featured plan. */
    featuredPlanId?: string | null;
    /** Appended to the plan-grid root. */
    className?: string;
    /** Optional host-owned heading/chrome rendered only when rows exist. */
    renderHeader?: (ctx: {
        count: number;
    }) => ReactNode;
    /** Override the default no-plans message. Pass `null` to render nothing. */
    emptyState?: ReactNode;
}
/** @param props Optional overrides; every prop has a self-managed default. */
declare function PlansTableImpl({ availablePlans, currentPlan, featuredPlanId, className, renderHeader, emptyState, }?: PlansTableProps): import("react").JSX.Element;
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
export declare const PlansTable: typeof PlansTableImpl;
export {};
