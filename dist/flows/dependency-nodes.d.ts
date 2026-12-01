import type { DependencyGraph } from "./dependency-graph.js";
/**
 * The dependency graph a customer frontend has to satisfy. Frozen.
 *
 * ```ts
 * const scan = scanFrontendSource(dependencyGraph, files);
 * const report = evaluateDependencies(dependencyGraph, {
 *   provided: scan.provided,
 *   facts: { apiKeys: true, meteredUsage: true },
 * });
 * ```
 */
export declare const dependencyGraph: DependencyGraph;
/** Part family (the JSX name before the part) → the feature its `data-slot`
 *  values start with. */
export declare const DEPENDENCY_FAMILY_FEATURES: Readonly<Record<string, string>>;
/** Names that add no element of their own, so they have no `data-slot`:
 *  each renders the rows of another part. */
export declare const DEPENDENCY_SLOTLESS_PARTS: readonly string[];
/**
 * The `data-slot` a part emits, from its JSX name (`ApiKeys.RevokeButton` →
 * `api-keys-revoke-button`), or `null` for a name that is not a part of a
 * known family or that adds no element of its own.
 */
export declare function dependencyPartSlot(name: string): string | null;
/**
 * The `data-slot` values that provide a node wherever they are on a rendered
 * page: one per entry of the node's `parts` (`ApiKeys.RevokeButton` →
 * `api-keys-revoke-button`). Empty for a node that is shown rather than
 * clicked (see {@link dependencyDefaultSlots}), and for unknown ids.
 */
export declare function dependencySlots(nodeId: string): string[];
/**
 * The `data-slot` values of the node's `defaults` that are parts
 * (`Billing.Plan` → `billing-plan`). An element carrying one provides the node
 * only while the part renders its DEFAULT content, which the slot alone does
 * not say: the rendered-page check in `/test-utils` looks at how the part was
 * written. Unknown ids give an empty list.
 */
export declare function dependencyDefaultSlots(nodeId: string): string[];
/**
 * The `data-slot` values of the node's `holders`: a rendered page carrying
 * one has the node (the rules that start from it apply), whatever fills it.
 */
export declare function dependencyHolderSlots(nodeId: string): string[];
