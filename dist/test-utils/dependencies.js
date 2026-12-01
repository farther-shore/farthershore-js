// Dependency checks for a builder's own tests: render a page, then ask which
// things a customer must be able to see or do are missing from it.
//
//   const { container } = render(<KeysPage />, { wrapper });
//   expectDependenciesSatisfied(container, { apiKeys: true });
//
// It reads the RENDERED page, so a part counts only once it is on screen:
// give the mock client the data a part needs (a key in the list for the
// revoke button). A step that only appears after a click (the confirm step a
// Revoke button opens) is not on a freshly rendered page, so the rules that
// require one are left to the source check: `scanFrontendSource` from
// `/flows`, which reads the source without rendering.
//
// A control (a button) counts wherever its `data-slot` is. Something SHOWN (a
// list, a row, a value, the plan) counts only while the part that shows it
// renders its DEFAULT content: `<Billing.Plan>Soon</Billing.Plan>` carries
// the same `data-slot` as `<Billing.Plan />` and shows no plan. The slot
// cannot tell the two apart, so the check asks React how the part was
// written (see `rendersDefaultContent`), as the page is NOW: after a
// rerender it reads the latest render, not the first. That needs a page
// React rendered in this test (`render(…)` from React Testing Library). In
// HTML built any other way controls and `data-fs-satisfies` markers count,
// and an element carrying the `data-slot` of something shown makes the check
// THROW: it cannot tell what that element shows, and does not guess.
import { FartherShoreConfigError } from "../errors/index.js";
import { evaluateDependencies, formatDependencyReport, nodeConditionKey, } from "../flows/dependency-graph.js";
import { dependencyDefaultSlots, dependencyGraph, dependencyHolderSlots, dependencyPartSlot, dependencySlots, } from "../flows/dependency-nodes.js";
const attributeValue = (value) => `"${value.replace(/["\\]/g, "\\$&")}"`;
const slotSelector = (slots) => slots.map((slot) => `[data-slot=${attributeValue(slot)}]`).join(",");
const isRecord = (value) => (typeof value === "object" || typeof value === "function") && value !== null;
/** A DOM element, whichever window made it. */
const isElement = (value) => isRecord(value) && typeof value.getAttribute === "function";
/** What the check tells a test when it cannot see how a part was written.
 *  It throws rather than guess: counting the part would pass a page that
 *  shows nothing, and not counting it would fail one that is fine. */
function unreadable(element, why) {
    return new FartherShoreConfigError(`Cannot tell whether the element with data-slot="${element.getAttribute("data-slot")}" shows its default content: ${why} ` +
        "This check reads how React rendered the page, so render the page in this test (`render(…)` from React Testing Library) and pass its container. " +
        'For an element of your own, add data-fs-satisfies="<node id>" and drop the data-slot.');
}
/**
 * Read a React root's CURRENT tree, top down.
 *
 * React keeps two copies of each component (the one on screen and the one it
 * is preparing) and swaps them on every update. The pointer a DOM node keeps
 * to its own copy, and each copy's pointer to its parent, may be to either,
 * so walking UP from an element can read the props of a render that is no
 * longer on screen. Only the root says which copy is current, and from there
 * every `child` / `sibling` pointer stays in the current tree.
 */
function readRoot(current) {
    const parts = new Map();
    const pending = [[current, null]];
    const seen = new Set();
    while (pending.length > 0) {
        const [fiber, above] = pending.pop();
        // A tree is never revisited; a loop would mean this is not one.
        if (seen.has(fiber))
            continue;
        seen.add(fiber);
        if (fiber.sibling)
            pending.push([fiber.sibling, above]);
        const { type, stateNode } = fiber;
        let inside = above;
        if (isRecord(type) && typeof type.displayName === "string") {
            inside = {
                slot: dependencyPartSlot(type.displayName) ?? null,
                props: fiber.memoizedProps,
                parent: above,
            };
        }
        else if (typeof type === "string" && isElement(stateNode)) {
            const slot = stateNode.getAttribute("data-slot");
            let part = above;
            while (part && (part.slot === null || part.slot !== slot))
                part = part.parent;
            parts.set(stateNode, slot !== null && part && isRecord(part.props) ? part.props : null);
        }
        if (fiber.child)
            pending.push([fiber.child, inside]);
    }
    return parts;
}
/**
 * The props the part that rendered `element` was written with, or `null`
 * when no part of ours rendered it (an element of the builder's own that
 * carries one of our `data-slot` values). The part is the nearest component
 * above the element whose name (`Billing.Plan`) is the part that emits the
 * element's `data-slot` (`billing-plan`).
 *
 * Throws when React's record of the element cannot be found or followed (the
 * page was not rendered by React here, or React keeps it differently than
 * this reads it): the answer is then unknown, and is never guessed.
 */
function partProps(element, roots) {
    const key = Object.keys(element).find((name) => name.startsWith("__reactFiber$"));
    const own = key
        ? element[key]
        : undefined;
    if (!isRecord(own))
        throw unreadable(element, "React did not render it in this test.");
    // Up to the root, through whichever copies: both end at the same root.
    let top = own;
    const climbed = new Set([top]);
    while (isRecord(top.return)) {
        top = top.return;
        if (climbed.has(top))
            throw unreadable(element, "React's record of it could not be followed.");
        climbed.add(top);
    }
    const root = top.stateNode;
    if (!isRecord(root) || !isRecord(root.current))
        throw unreadable(element, "it is no longer on a page React is rendering, or this version of React keeps its record differently.");
    let parts = roots.get(root);
    if (!parts) {
        parts = readRoot(root.current);
        roots.set(root, parts);
    }
    const props = parts.get(element);
    if (props === undefined)
        throw unreadable(element, "it is not in what React is showing now, or this version of React keeps its record differently.");
    return props;
}
/**
 * Whether the part that rendered `element` shows its own default content:
 * it was written with no `children`, and with no `render` that could leave
 * the content out. A `render` FUNCTION cannot be read from the page, so it
 * never counts here: mark the element `data-fs-satisfies` instead. Throws
 * when how the element was rendered cannot be read at all (see `partProps`).
 */
function rendersDefaultContent(element, roots) {
    const props = partProps(element, roots);
    if (!props || props.children != null)
        return false;
    const { render } = props;
    if (render == null)
        return true;
    if (typeof render === "function" || !isRecord(render))
        return false;
    return isRecord(render.props) && render.props.children == null;
}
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
export function collectProvidedNodes(container) {
    const provided = [];
    const roots = new Map();
    for (const id of Object.keys(dependencyGraph.nodes)) {
        const selector = [
            `[data-fs-satisfies=${attributeValue(id)}]`,
            ...dependencySlots(id).map((slot) => `[data-slot=${attributeValue(slot)}]`),
        ].join(",");
        const defaults = dependencyDefaultSlots(id);
        if (container.querySelector(selector) ||
            (defaults.length > 0 &&
                [...container.querySelectorAll(slotSelector(defaults))].some((element) => rendersDefaultContent(element, roots))))
            provided.push(id);
    }
    return provided.sort();
}
/** The nodes a rendered page HAS without necessarily providing them, sorted:
 *  a list or a row of ours is on the page, whatever fills it. The rules that
 *  start from such a node still apply (a members list you fill yourself needs
 *  a way to remove a member). */
function collectHeldNodes(container) {
    const held = [];
    for (const id of Object.keys(dependencyGraph.nodes)) {
        const slots = dependencyHolderSlots(id);
        if (slots.length > 0 && container.querySelector(slotSelector(slots)))
            held.push(id);
    }
    return held.sort();
}
/**
 * What a rendered page leaves unsatisfied, given what the product sells.
 *
 * @param container - The rendered page.
 * @param facts - What the product sells. A missing fact counts as `false`.
 * @category Testing
 */
export function getDependencyReport(container, facts = {}) {
    return evaluateDependencies(dependencyGraph, {
        provided: collectProvidedNodes(container),
        // Only `node` conditions: a `part` rule asks for a step that a freshly
        // rendered page cannot show.
        written: collectHeldNodes(container).map(nodeConditionKey),
        facts,
    });
}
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
export function expectDependenciesSatisfied(container, facts = {}) {
    const report = getDependencyReport(container, facts);
    if (report.satisfied)
        return;
    throw new FartherShoreConfigError(`This page does not satisfy its dependencies.\n${formatDependencyReport(report).join("\n")}`);
}
