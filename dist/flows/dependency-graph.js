// The dependency graph a customer frontend has to satisfy.
//
// A node is something a customer can see or do ("see my usage", "revoke an
// API key"). A rule says when a node is required: because of what the product
// sells (a fact from the business definition), or because another node is in
// the frontend ("a create-key control needs a key list, and a key list needs
// revoke"). A frontend satisfies the graph when every required node is
// provided — by one of our parts, or by the builder's own element marked
// `data-fs-satisfies="<node id>"`.
//
// Framework-free and pure: the same graph is evaluated over a source scan
// (see ./dependency-scan.ts) and over a rendered page (/test-utils).
/** How a `part` condition is named in `DependencyEvidence.written`:
 *  `"ApiKeys.RevokeButton"`, or `"ApiKeys.RotateButton[confirm]"`. */
export function partConditionKey(when) {
    return when.prop === undefined ? when.part : `${when.part}[${when.prop}]`;
}
/** How a `default` condition is named in `DependencyEvidence.written`:
 *  `"default:ApiKeys.Row"`. */
export function defaultConditionKey(name) {
    return `default:${name}`;
}
/** How a `node` condition is named in `DependencyEvidence.written`:
 *  `"node:team-member-list"`. */
export function nodeConditionKey(node) {
    return `node:${node}`;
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
export function evaluateDependencies(graph, evidence) {
    const provided = new Set(evidence.provided);
    const written = new Set(evidence.written ?? []);
    const facts = evidence.facts ?? {};
    // node id → the chain of reasons that first required it.
    const required = new Map();
    let changed = true;
    while (changed) {
        changed = false;
        for (const rule of graph.rules) {
            if (required.has(rule.requires))
                continue;
            let chain = null;
            if ("fact" in rule.when) {
                if (facts[rule.when.fact] === true)
                    chain = [rule.because];
            }
            else if ("part" in rule.when) {
                if (written.has(partConditionKey(rule.when)))
                    chain = [rule.because];
            }
            else if ("default" in rule.when) {
                if (written.has(defaultConditionKey(rule.when.default)))
                    chain = [rule.because];
            }
            else if (required.has(rule.when.node)) {
                chain = [...(required.get(rule.when.node) ?? []), rule.because];
            }
            else if (provided.has(rule.when.node) ||
                written.has(nodeConditionKey(rule.when.node))) {
                chain = [rule.because];
            }
            if (chain) {
                required.set(rule.requires, chain);
                changed = true;
            }
        }
    }
    const unsatisfied = [];
    for (const [id, because] of required) {
        if (provided.has(id))
            continue;
        const node = graph.nodes[id];
        if (!node)
            continue;
        unsatisfied.push({ node: id, label: node.label, because, fix: node.fix });
    }
    unsatisfied.sort((a, b) => a.node.localeCompare(b.node));
    return { satisfied: unsatisfied.length === 0, unsatisfied };
}
/** The report as the lines a builder (or their agent) reads. */
export function formatDependencyReport(report) {
    return report.unsatisfied.map((gap) => `Missing: ${gap.label} (${gap.node}). Required because ${gap.because.join(", and ")}. ${gap.fix}`);
}
