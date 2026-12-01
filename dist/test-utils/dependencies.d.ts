import { type DependencyReport, type ProductFacts } from "../flows/dependency-graph.js";
/**
 * The dependency-graph nodes a rendered page provides, sorted. A node is
 * provided by:
 *  - your own element marked `data-fs-satisfies="<node id>"`;
 *  - an element carrying the `data-slot` of one of its `parts` (a control);
 *  - an element carrying the `data-slot` of one of its `defaults`, while that
 *    part renders its default content (`<Billing.Plan />`, not
 *    `<Billing.Plan>Soon</Billing.Plan>`). This reads how React rendered the
 *    part, so it holds only for a page rendered in the test itself.
 * A confirm step is not on a freshly rendered page: leave it to the source
 * check.
 *
 * @param container - The rendered page, such as `render(…).container`.
 * @throws FartherShoreConfigError when an element carries the `data-slot` of
 * one of a node's `defaults` and how React rendered it cannot be read (the
 * page was not rendered by React in this test). Nothing is guessed.
 * @category Testing
 * @example
 * ```ts
 * import { collectProvidedNodes } from "@farthershore/farthershore-js/test-utils";
 *
 * collectProvidedNodes(document.body); // e.g. ["key-list", "key-revoke"]
 * ```
 */
export declare function collectProvidedNodes(container: ParentNode): string[];
/**
 * What a rendered page leaves unsatisfied, given what the product sells.
 *
 * @param container - The rendered page.
 * @param facts - What the product sells. A missing fact counts as `false`.
 * @category Testing
 */
export declare function getDependencyReport(container: ParentNode, facts?: Partial<ProductFacts>): DependencyReport;
/**
 * Fail a test when the rendered page is missing something a customer must be
 * able to see or do. Throws a `FartherShoreConfigError` with one line per
 * gap: what is missing, why it is required, and how to add it.
 *
 * @param container - The rendered page.
 * @param facts - What the product sells. A missing fact counts as `false`.
 * @category Testing
 * @example
 * ```ts
 * import { expectDependenciesSatisfied } from "@farthershore/farthershore-js/test-utils";
 *
 * expectDependenciesSatisfied(document.body, { apiKeys: true, paidPlan: true });
 * ```
 */
export declare function expectDependenciesSatisfied(container: ParentNode, facts?: Partial<ProductFacts>): void;
