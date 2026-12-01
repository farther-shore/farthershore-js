/** What the product sells, read from the business definition. */
export interface ProductFacts {
    /** At least one plan charges a recurring price. */
    paidPlan: boolean;
    /** At least one meter or usage price exists. */
    meteredUsage: boolean;
    /** Customers call the product with API keys. */
    apiKeys: boolean;
    /** Customers sign in, so they have an account and personal data. */
    customerAccounts: boolean;
}
export type ProductFact = keyof ProductFacts;
export interface DependencyNode {
    /** What the customer can see or do, as a noun phrase. */
    readonly label: string;
    /** Parts that provide the node wherever they are written, children
     *  replaced or not, as JSX names (`"ApiKeys.RevokeButton"`): a control,
     *  whose children are only its label. Empty when the node is something
     *  SHOWN (a list, a value), which children can always replace. */
    readonly parts: readonly string[];
    /** Parts and default components that include the node only when written
     *  WITHOUT replaced content (their default content carries it): a list, a
     *  row, the part that prints a value, a confirm step's wrapper. */
    readonly defaults: readonly string[];
    /** The `defaults` that hold the node's content as their children (a list,
     *  a row). Written with their content replaced they do not PROVIDE the
     *  node, but the frontend still has it, so a rule whose `when` names the
     *  node applies: a members list you fill yourself still needs a way to
     *  remove a member. */
    readonly holders?: readonly string[];
    /** One sentence telling the builder how to provide the node. */
    readonly fix: string;
}
/**
 * When a rule applies:
 *  - `fact`: the product sells this;
 *  - `node`: this node is in the frontend (provided, or one of its
 *    `holders` is written) or itself required;
 *  - `part`: the frontend writes this part ITSELF (`"ApiKeys.RevokeButton"`),
 *    with `prop` only when the tag carries that prop (`confirm`) and does
 *    not plainly switch it off (`confirm={false}`). A default
 *    arrangement that includes the part does not count, and neither does the
 *    builder's own element marked `data-fs-satisfies`: the rule is about what
 *    that one part does when clicked;
 *  - `default`: the frontend writes this part with its DEFAULT content
 *    (`<ApiKeys.Row />`, no children), so it includes a control the builder
 *    never named. For what that included control needs and the default
 *    arrangement does not carry (the row's rotate button makes a new secret;
 *    the place that shows it is elsewhere on the page).
 */
export type DependencyCondition = {
    readonly fact: ProductFact;
} | {
    readonly node: string;
} | {
    readonly part: string;
    readonly prop?: string;
} | {
    readonly default: string;
};
/** How a `part` condition is named in `DependencyEvidence.written`:
 *  `"ApiKeys.RevokeButton"`, or `"ApiKeys.RotateButton[confirm]"`. */
export declare function partConditionKey(when: {
    readonly part: string;
    readonly prop?: string;
}): string;
/** How a `default` condition is named in `DependencyEvidence.written`:
 *  `"default:ApiKeys.Row"`. */
export declare function defaultConditionKey(name: string): string;
/** How a `node` condition is named in `DependencyEvidence.written`:
 *  `"node:team-member-list"`. */
export declare function nodeConditionKey(node: string): string;
export interface DependencyRule {
    /** The product fact, the node, or the written part that makes `requires`
     *  necessary. */
    readonly when: DependencyCondition;
    readonly requires: string;
    /** Why, finishing the sentence "… because <because>". */
    readonly because: string;
}
export interface DependencyGraph {
    readonly nodes: Readonly<Record<string, DependencyNode>>;
    readonly rules: readonly DependencyRule[];
}
export interface UnsatisfiedDependency {
    readonly node: string;
    readonly label: string;
    /** The rule chain that made the node required, outermost first. */
    readonly because: readonly string[];
    readonly fix: string;
}
export interface DependencyReport {
    readonly satisfied: boolean;
    readonly unsatisfied: readonly UnsatisfiedDependency[];
}
export interface DependencyEvidence {
    /** Node ids the frontend provides (from the scan or the rendered page). */
    readonly provided: Iterable<string>;
    /** What the product sells. A missing fact is treated as `false`. */
    readonly facts?: Partial<ProductFacts>;
    /** The `part` and `default` conditions the frontend meets, and the `node`
     *  conditions it meets without providing the node (`SourceScan.written`).
     *  Left out, no `part` or `default` rule applies: a rendered page cannot
     *  show a step that only appears after a click. */
    readonly written?: Iterable<string>;
}
/**
 * Which required nodes a frontend leaves unsatisfied.
 *
 * A node is REQUIRED when a rule's condition holds: its fact is true, its
 * node is provided, held or itself required, or its part is written (itself,
 * or left with the default content the rule names).
 * Requirements chain, so a create-key control with no key list reports both
 * the list and revoke.
 */
export declare function evaluateDependencies(graph: DependencyGraph, evidence: DependencyEvidence): DependencyReport;
/** The report as the lines a builder (or their agent) reads. */
export declare function formatDependencyReport(report: DependencyReport): string[];
