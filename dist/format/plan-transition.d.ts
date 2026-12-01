import type { Plan } from "../types.js";
/** Which endpoint a move to `plan` has to go through. */
export type PlanTransitionRoute = "checkout" | "change-plan";
/** The minimal subscription facts the routing decision needs. `null` means "no
 *  subscription read available" — treated as "no managed billing". */
export interface PlanTransitionSubscription {
    /** True once the subscriber has a billing account whose subscription can
     *  change plans in place. Free subs that never went through checkout are
     *  `false`. */
    canManageBilling: boolean;
}
/**
 * Whether activating `plan` requires a checkout (i.e. it can charge). Mirrors
 * core's `targetRequiresCheckoutActivation`, which reads the same served
 * `canCharge` capability — never the recurring fee alone, which is zero on
 * usage-priced plans.
 */
export declare function planRequiresCheckoutActivation(plan: Plan): boolean;
/**
 * The endpoint a move from the subscriber's current state to `plan` must use.
 * `checkout` whenever the target is chargeable and there is no managed billing
 * to repin; `change-plan` otherwise (paid↔paid, or a move to the free floor).
 */
export declare function resolvePlanTransitionRoute(plan: Plan, subscription: PlanTransitionSubscription | null | undefined): PlanTransitionRoute;
/** Which way a move from the current plan to `target` goes. `switch` means
 *  "same recurring fee, or no current plan to compare" — still an
 *  end-of-period change as far as core is concerned. */
export type PlanChangeDirection = "upgrade" | "downgrade" | "switch";
/** The direction of a move to `target`, by core's cents comparison. */
export declare function describePlanChangeDirection(target: Plan, currentPlan: Plan | null | undefined): PlanChangeDirection;
/** The CTA label for selecting `target`. Never says "Upgrade" for a move that
 *  is not one. */
export declare function planChangeCtaLabel(target: Plan, currentPlan: Plan | null | undefined): string;
/** The timing sentence to show beside the CTA, or `null` when the change is
 *  immediate (an upgrade) and there is nothing to warn about. */
export declare function planChangeTimingNote(target: Plan, currentPlan: Plan | null | undefined): string | null;
/** True when `err` is core telling us the change must start at checkout. */
export declare function isCheckoutOnlyTransitionError(err: unknown): boolean;
/**
 * Subscriber-facing copy for a failed plan change. NEVER returns the platform
 * message: core's text embeds subscription ids and internal route paths. Unknown
 * codes fall back to a generic line — the caller is expected to `console.error`
 * the raw error so a developer can still diagnose it.
 */
export declare function describePlanChangeError(err: unknown, planName?: string): string;
/** Log the raw failure for developers while the UI shows mapped copy. */
export declare function logPlanChangeError(err: unknown): void;
