"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// RateLimit.* — the customer's API rate-limit budget, as named parts.
//
//   <RateLimit.Root>              // no children: title, budget, warning, rules
//     <RateLimit.Title />
//     <RateLimit.Remaining />     // requests remaining and when it resets
//     <RateLimit.Empty />         // before the first call has been seen
//     <RateLimit.Warning />       // close to the limit
//     <RateLimit.Rules />         // the plan's declared rate limits
//   </RateLimit.Root>
//
// The remaining count comes from the most recent route call made through the
// SDK. A part with nothing to show renders nothing.
//
// a11y: Remaining is role="status" + aria-live="polite"; Warning is
// role="alert" (the customer is about to be throttled).
import { forwardRef, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { describePlanLimit, formatPlanLimitWindow, } from "../../format/catalog-display.js";
import { useBusiness, usePlans, useRouteRateLimit, useSession, } from "../../react/index.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
export const rateLimitParts = defineParts("rate-limit", {
    root: ["low"],
    title: [],
    remaining: ["low"],
    empty: [],
    warning: [],
    rules: [],
    rule: [],
});
export const rateLimitCopy = Object.freeze({
    title: "API rate limit",
    remainingLabel: "Requests remaining",
    remaining: (remaining, reset) => `${remaining.toLocaleString()}${reset ? ` · resets in ${reset}` : ""}`,
    empty: "Your remaining requests show here after your next API call.",
    warning: (reset) => `You’re close to your rate limit. Requests may be throttled until the window resets${reset ? ` (in ${reset})` : ""}.`,
    ruleLabel: "Plan limit",
});
/** Below this many requests remaining, warn the customer. */
export const RATE_LIMIT_WARN_BELOW = 10;
const family = createPartFamily({
    displayName: "RateLimit",
    definition: rateLimitParts,
});
const { part } = family;
/** "45s", "3m", "2h"; "now" once past. */
export function formatRateLimitReset(resetAt, nowMs = Date.now()) {
    if (!resetAt)
        return null;
    const ms = resetAt.getTime() - nowMs;
    if (!Number.isFinite(ms) || ms <= 0)
        return "now";
    const secs = Math.ceil(ms / 1000);
    if (secs < 60)
        return `${secs}s`;
    const mins = Math.ceil(secs / 60);
    if (mins < 60)
        return `${mins}m`;
    return `${Math.ceil(mins / 60)}h`;
}
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: ({ low }, props) => ({
        state: { low },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "fs-card__head", children: _jsx(Title, {}) }), _jsx(Remaining, {}), _jsx(Empty, {}), _jsx(Warning, {}), _jsx(Rules, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ warnBelow = RATE_LIMIT_WARN_BELOW, copy, ...rest }, ref) {
    const rateLimit = useRouteRateLimit();
    const plans = usePlans();
    const session = useSession();
    const business = useBusiness();
    // The plan's rate limits: its non-month windows (a month window is an
    // included quota, which the usage parts show).
    const planId = session.data?.subscriber?.compiledPlanId ?? null;
    const plan = planId
        ? (plans.data?.find((entry) => entry.id === planId) ?? null)
        : null;
    const rules = (plan?.limits ?? []).filter((limit) => formatPlanLimitWindow(limit.window) !== "month");
    const remaining = rateLimit?.remaining ?? null;
    const meters = business.data?.meters ?? [];
    const value = {
        remaining,
        reset: formatRateLimitReset(rateLimit?.resetAt ?? null),
        low: remaining != null && remaining <= warnBelow,
        rules,
        describe: (rule) => describePlanLimit(rule, meters),
        copy: { ...rateLimitCopy, ...copy },
    };
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Rate limits", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "RateLimit.Root";
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
/** Requests remaining and when the window resets. */
const Remaining = part("remaining", {
    tag: "p",
    displayName: "Remaining",
    className: "fs-billing__plan",
    use: ({ remaining, reset, low, copy }, props) => remaining == null
        ? null
        : {
            state: { low },
            props: { role: "status", "aria-live": "polite" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted", children: copy.remainingLabel }), _jsx("strong", { className: low ? "fs-billing__name fs-error" : "fs-billing__name", children: copy.remaining(remaining, reset) })] })),
        },
});
/** Before the first call reports the budget. */
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: ({ remaining, copy }, props) => remaining == null ? { children: props.children ?? copy.empty } : null,
});
/** The customer is close to the limit. */
const Warning = part("warning", {
    tag: "p",
    displayName: "Warning",
    className: "fs-error fs-card__note",
    use: ({ low, reset, copy }, props) => low
        ? {
            props: { role: "alert" },
            children: props.children ?? copy.warning(reset),
        }
        : null,
});
/** The plan's declared rate limits; with no children, one Rule each. */
const Rules = part("rules", {
    tag: "ul",
    displayName: "Rules",
    className: "fs-rows fs-ratelimit__rules",
    use: ({ rules }, props) => rules.length === 0
        ? null
        : {
            children: props.children ??
                rules.map((rule, index) => (_jsx(Rule, { index: index }, `${rule.dimension}-${index}`))),
        },
});
/** One declared rate limit, by its position in the plan's list. */
const Rule = part("rule", {
    tag: "li",
    displayName: "Rule",
    className: "fs-row",
    own: ["index"],
    use: ({ rules, describe, copy }, props) => {
        const rule = rules[props.index];
        if (!rule)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-row__main fs-muted", children: copy.ruleLabel }), _jsx("span", { className: "fs-row__actions", children: describe(rule) })] })),
        };
    },
});
/**
 * The customer's API rate-limit budget as parts you arrange yourself:
 * requests remaining and when the window resets, a warning near the limit,
 * and the rate limits their plan declares. `<RateLimit.Root />` with no
 * children renders them all; each part renders nothing when it has nothing to
 * show. Every part takes `className`, DOM props, a ref and `render`, and
 * carries its `data-slot`.
 *
 * @category Usage
 * @example The budget alone
 * ```tsx
 * import { RateLimit } from "@farthershore/farthershore-js/components";
 *
 * export function Budget() {
 *   return (
 *     <RateLimit.Root warnBelow={25}>
 *       <RateLimit.Remaining />
 *       <RateLimit.Warning />
 *     </RateLimit.Root>
 *   );
 * }
 * ```
 */
export const RateLimit = {
    Root,
    Title,
    Remaining,
    Empty,
    Warning,
    Rules,
    Rule,
};
