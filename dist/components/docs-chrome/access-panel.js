import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cx } from "../_internal.js";
/** The label of the fact built from {@link DocsAccess.auth}. */
export const DOCS_CALLABLE_FROM_LABEL = "Callable from";
/** Facts with these labels come first, in this order; others follow. */
export const DOCS_ACCESS_FACT_ORDER = [
    "Auth",
    DOCS_CALLABLE_FROM_LABEL,
    "Output cap",
    "Timeout",
    "Permission",
    "Creates",
];
const hasText = (value) => typeof value === "string" && value.trim().length > 0;
/**
 * The facts the panel shows: `access.facts` without empty values, plus a
 * "Callable from" fact joined from `access.auth` (unless `facts` already has
 * one), with the known labels first in {@link DOCS_ACCESS_FACT_ORDER}.
 */
export function accessFacts(access) {
    const facts = access.facts.filter((fact) => hasText(fact.label) && hasText(fact.value));
    const callers = access.auth.filter(hasText);
    if (callers.length > 0 &&
        !facts.some((fact) => fact.label === DOCS_CALLABLE_FROM_LABEL)) {
        facts.push({ label: DOCS_CALLABLE_FROM_LABEL, value: callers.join(" · ") });
    }
    const rank = (fact) => {
        const index = DOCS_ACCESS_FACT_ORDER.indexOf(fact.label);
        return index === -1 ? DOCS_ACCESS_FACT_ORDER.length : index;
    };
    // A stable sort keeps the caller's order among equals.
    return facts
        .map((fact, index) => ({ fact, index }))
        .sort((a, b) => rank(a.fact) - rank(b.fact) || a.index - b.index)
        .map(({ fact }) => fact);
}
/**
 * The "Access and pricing" card. Renders nothing when there are no plans,
 * no facts and no footer.
 */
export function DocsAccessPanel({ access, footer, headingLevel = 2, id = "access-and-pricing", className, }) {
    const plans = access.plans.filter((plan) => hasText(plan.displayName));
    const facts = accessFacts(access);
    // Absence, not truthiness: a `0` footer (e.g. the reader's usage) renders.
    const hasFooter = footer !== undefined && footer !== null && footer !== false;
    if (plans.length === 0 && facts.length === 0 && !hasFooter)
        return null;
    const showRequests = plans.some((plan) => hasText(plan.requests));
    // Prices show only when the page gives some: a plan without `prices`
    // never reads as free.
    const showPrices = plans.some((plan) => plan.prices !== undefined);
    const Heading = `h${headingLevel}`;
    return (_jsxs("section", { className: cx("fs-docs-access", className), "aria-labelledby": id, children: [_jsxs("div", { className: "fs-docs-access-head", children: [_jsx(LockGlyph, {}), _jsx(Heading, { id: id, className: "fs-docs-access-title", children: "Access and pricing" })] }), plans.length > 0 ? (_jsxs("div", { className: "fs-docs-access-plans", children: [_jsxs("table", { className: "fs-docs-access-table", children: [_jsx("caption", { className: "fs-sr-only", children: "Plans that include this endpoint" }), _jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: "Plan" }), showRequests ? _jsx("th", { scope: "col", children: "Requests" }) : null, showPrices ? _jsx("th", { scope: "col", children: "Usage price" }) : null] }) }), _jsx("tbody", { children: plans.map((plan) => (_jsx(PlanRow, { plan: plan, showRequests: showRequests, showPrices: showPrices }, plan.key))) })] }), showRequests ? (_jsx("p", { className: "fs-docs-access-note", children: "Calls over a limit are turned away until it resets." })) : null] })) : null, facts.length > 0 ? (_jsx("dl", { className: "fs-docs-access-facts", children: facts.map((fact, index) => (_jsxs("div", { className: "fs-docs-access-fact", children: [_jsx("dt", { children: fact.label }), _jsx("dd", { children: fact.code ? _jsx("code", { children: fact.value }) : fact.value })] }, `${fact.label}:${index}`))) })) : null, hasFooter ? _jsx("div", { className: "fs-docs-access-footer", children: footer }) : null] }));
}
function PlanRow({ plan, showRequests, showPrices, }) {
    const prices = (plan.prices ?? []).filter((price) => hasText(price.dimension) && hasText(price.price));
    return (_jsxs("tr", { children: [_jsx("th", { scope: "row", children: plan.displayName }), showRequests ? (_jsx("td", { className: "fs-docs-access-requests", children: hasText(plan.requests) ? (plan.requests) : (_jsx("span", { className: "fs-docs-access-none", children: "No limit" })) })) : null, showPrices ? (_jsx("td", { children: prices.length > 0 ? (_jsx("ul", { className: "fs-docs-access-prices", children: prices.map((price, index) => (_jsxs("li", { children: [price.dimension, " \u00B7 ", price.price] }, `${price.dimension}:${index}`))) })) : plan.prices?.length === 0 ? (_jsx("span", { className: "fs-docs-access-none", children: "No usage charge" })) : (_jsx("span", { className: "fs-docs-access-none", children: "Price unavailable" })) })) : null] }));
}
function LockGlyph() {
    return (_jsxs("svg", { className: "fs-docs-access-icon", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false", children: [_jsx("rect", { x: "4", y: "10", width: "16", height: "10", rx: "2" }), _jsx("path", { d: "M8 10V7a4 4 0 0 1 8 0v3" })] }));
}
