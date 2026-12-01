import type { Plan } from "../types.js";
import type { LimitExceededError } from "../errors/index.js";
export interface UpgradeTarget {
    /** The plan to upgrade to (pass `plan.id` to `billing.changePlan`). */
    plan: Plan;
    /** The new cap for the offending dimension, or null when unlimited/unknown.
     */
    raisesTo: number | null;
}
/** What `resolveUpgrade` accepts — a plan-limit block (`dimension` +
 *  `currentCapacity`, optionally its `limitClass`). */
export type UpgradeResolvable = Pick<LimitExceededError, "dimension" | "currentCapacity" | "limitClass" | "limitOrigin"> | Pick<LimitExceededError, "dimension" | "currentCapacity" | "limitClass"> | Pick<LimitExceededError, "dimension" | "currentCapacity">;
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
export declare function resolveUpgrade(error: UpgradeResolvable, currentPlan: Plan | null, plans: Plan[]): UpgradeTarget | null;
export interface UseUpgradeResult {
    loading: boolean;
    resolve(error: UpgradeResolvable): UpgradeTarget | null;
}
/**
 * The current plan's cap for a dimension (resource limit or quota), or null
 * when unknown / unlimited. Drives the `n / max` display in `<ResourcesPanel>`.
 */
export declare function useResourceCap(dimension: string): number | null;
/** Catalog-aware upgrade suggestions. `resolve(error)` selects a suitable plan. */
export declare function useUpgrade(): UseUpgradeResult;
