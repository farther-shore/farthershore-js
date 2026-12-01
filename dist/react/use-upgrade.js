"use client";
// useUpgrade — turn a LimitExceededError into an actionable upgrade target,
// resolved entirely client-side from the bootstrap catalog (no extra round
// trip). The edge/core only emit a machine-readable limit descriptor; the SDK
// knows the full plan catalog + the current plan, so it picks the cheapest
// sibling plan that raises the offending dimension (or, when the dimension is a
// compiled ordinal we can't name, the next tier up).
import { useMemo } from "react";
import { useBilling, usePlans } from "./hooks.js";
/** The limit classes a plan change ACTUALLY resolves — quota (a higher cap) and
 *  spend (a higher plan). The other classes (rate / concurrency /
 *  capacity / adaptive) are NOT raised by an upgrade: rate/concurrency clear by
 *  waiting, capacity's "bigger model / smaller request" is a separate
 *  affordance, and an adaptive provider throttle the platform can't lift. */
const UPGRADE_AFFORDING_CLASSES = new Set([
    "quota",
    "spend",
]);
// The effective cap a plan grants for a dimension: a numeric resource limit,
// else a quota/rate-limit rule, else Infinity (no declared cap).
function capValue(plan, dimension) {
    if (!plan)
        return Infinity;
    const cap = plan.resourceLimits[dimension];
    if (typeof cap === "number")
        return cap;
    const limit = plan.limits.find((l) => l.dimension === dimension);
    if (limit)
        return limit.capacity;
    return Infinity;
}
/**
 * Picks the cheapest plan upgrade that resolves a limit error, using the plan
 * catalog you already have. Only ever recommends a more expensive plan.
 *
 * With a known `dimension`, it returns the cheapest more expensive plan that
 * actually raises that dimension's cap, never one whose cap is equal or lower.
 * Without a dimension, it returns the next plan up by price with
 * `raisesTo: null`. Only quota and spend limits the platform decided can be
 * resolved by upgrading. An error with any other `limitClass`, or an admin's
 * spending limit on a member or service account, returns `null`.
 *
 * @param error - The limit error (or its `dimension`, `currentCapacity`, and
 *   optional `limitClass`).
 * @param currentPlan - The subscriber's current plan, or `null` when unknown.
 *   When `null`, the error's `currentCapacity` is the cap to beat.
 * @param plans - The available plans to choose from.
 * @returns The plan to upgrade to and the new cap, or `null` when no upgrade
 *   resolves the limit (show a neutral "contact support" message instead).
 * @category Billing
 */
export function resolveUpgrade(error, currentPlan, plans) {
    // Fix #3 — class guard. resolveUpgrade is the QUOTA/SPEND affordance only. A
    // limit error carrying a `limitClass` outside {quota, spend} (a rate /
    // concurrency / capacity / adaptive block) is NOT a "raise the plan" case —
    // capacity's "bigger model / smaller request" is a SEPARATE affordance, and
    // the throttle classes clear by waiting / fallback, not by upgrading. Bail
    // BEFORE touching the catalog so no false upgrade is ever offered. (A
    const limitClass = error.limitClass;
    if (typeof limitClass === "string" &&
        !UPGRADE_AFFORDING_CLASSES.has(limitClass)) {
        return null;
    }
    // A plan change cannot lift a limit the platform did not set: a provider's cap
    // or an admin's spending limit on a member or service account.
    const limitOrigin = error.limitOrigin;
    if (limitOrigin !== undefined && limitOrigin !== "platform")
        return null;
    const currentFee = currentPlan?.recurringFeeCents ?? 0;
    const moreExpensive = plans
        .filter((p) => p.id !== currentPlan?.id && p.recurringFeeCents > currentFee)
        .sort((a, b) => a.recurringFeeCents - b.recurringFeeCents);
    if (moreExpensive.length === 0)
        return null;
    const dimension = error.dimension;
    if (dimension) {
        // The cap to beat: the current plan's cap when it's resolvable, else the
        // capacity the error itself reported (current plan absent from the catalog).
        const currentCap = currentPlan
            ? capValue(currentPlan, dimension)
            : typeof error.currentCapacity === "number"
                ? error.currentCapacity
                : Infinity;
        const raiser = moreExpensive.find((p) => capValue(p, dimension) > currentCap);
        // No costlier plan raises THIS dimension — do not recommend a non-raising
        // paid upgrade. null → UpgradePrompt shows the neutral message.
        if (!raiser)
            return null;
        const cap = capValue(raiser, dimension);
        return { plan: raiser, raisesTo: Number.isFinite(cap) ? cap : null };
    }
    // Unknown (compiled-ordinal) dimension: we can't name a numeric raise, so
    // recommend the next tier up with raisesTo:null (price-only affordance).
    return { plan: moreExpensive[0], raisesTo: null };
}
/**
 * The current plan's cap for a dimension (resource limit or quota), or null
 * when unknown / unlimited. Drives the `n / max` display in `<ResourcesPanel>`.
 */
export function useResourceCap(dimension) {
    const plansState = usePlans();
    const billing = useBilling();
    const plans = plansState.data ?? [];
    const currentPlan = plans.find((p) => p.key === (billing.data?.planKey ?? null)) ?? null;
    if (!currentPlan)
        return null;
    const cap = currentPlan.resourceLimits[dimension];
    if (typeof cap === "number")
        return cap;
    const limit = currentPlan.limits.find((l) => l.dimension === dimension);
    return limit ? limit.capacity : null;
}
/** Catalog-aware upgrade suggestions. `resolve(error)` selects a suitable plan. */
export function useUpgrade() {
    const plansState = usePlans();
    const billing = useBilling();
    const plans = plansState.data ?? [];
    const currentPlanKey = billing.data?.planKey ?? null;
    const currentPlan = useMemo(() => plans.find((p) => p.key === currentPlanKey) ?? null, [plans, currentPlanKey]);
    return {
        loading: plansState.isLoading || billing.isLoading,
        resolve: (error) => resolveUpgrade(error, currentPlan, plans),
    };
}
