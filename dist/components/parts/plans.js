"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Plans.* — plan cards, checkout and plan change as named parts over one flow.
//
//   <Plans.Root>
//     <Plans.Loading />
//     <Plans.Error />
//     <Plans.Empty />
//     <Plans.ActionError />
//     <Plans.Grid>
//       {(offer) => (
//         <Plans.Card planId={offer.id}>
//           <Plans.Name />
//           <Plans.Price />
//           <Plans.Features />
//           <Plans.PurchaseNotice />
//           <Plans.CheckoutButton />
//         </Plans.Card>
//       )}
//     </Plans.Grid>
//   </Plans.Root>
//
// Three roots, one set of parts:
//  - `Plans.Root`    the plan table: the catalog (or the plans you pass),
//                    behind the `plans_table` access setting.
//  - `Plans.Offer`   exactly the plans you pass, or the upgrade that resolves
//                    a limit error; no access setting of its own.
//  - `Plans.Display` presentation only: no provider, no flow, no actions.
//
// THE PURCHASE NOTICE TRAVELS WITH THE ACTION. `Plans.PurchaseNotice` is a
// normal part: place and restyle it anywhere under the root. When none is
// mounted for a plan, `Plans.CheckoutButton` / `Plans.ChangeButton` /
// `Plans.StartButton` render the notice just before themselves. The only way
// to drop it is `purchaseNotice="shown-elsewhere"` on the button, and no
// default arrangement (`PlansTable`, `PricingPlanCard`, `UpgradePrompt`,
// `FsOnboardingPlanRail`, the limit card) uses it.
//
// HEADLESS: stable class hooks, `data-slot` and `data-*` state, no CSS. A
// card's `variant` picks the class family: `"table"` (`fs-plan*`, the
// default) or `"pricing"` (`site-plancard*`).
import { createContext, forwardRef, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { FartherShoreConfigError, } from "../../errors/index.js";
import { plansActions, plansParts, resolvePlansCopy, toPlanOffers, } from "../../flows/plans.js";
import { actionRequiredNotices, catalogPricingLines, describePlanBilling, formatPlanPrice, planPriceHeadline, presentPlanPrice, synthesizePlanFeatures, synthesizePlanFeaturesLean, } from "../../format/catalog-display.js";
import { canChoosePlan, hasPortalAccess, } from "../../format/subscriber-lifecycle.js";
// The data hooks come through the public barrel, as every default's do.
import { useMe, usePlans } from "../../react/index.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { useOnboardingPlansFlow, usePlansFlow, } from "../../react/use-plans-flow.js";
import { useUpgrade } from "../../react/use-upgrade.js";
import { CheckIcon } from "../_internal.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton, FsSkeletonGroup } from "../skeleton.js";
import { createPartFamily, } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "Plans",
    definition: plansParts,
    tops: ["Root", "Offer", "Display"],
});
const { part } = family;
const PlanContext = createContext(null);
/** The plan of the surrounding `<Plans.Card>` / `<Plans.Plan>`. */
function usePlanScope(partName) {
    const scope = useContext(PlanContext);
    if (scope === null) {
        throw new FartherShoreConfigError(`<Plans.${partName}> must be used inside <Plans.Card> or <Plans.Plan>.`);
    }
    return scope;
}
const NoticeContext = createContext(null);
const PriceContext = createContext(null);
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** The registry a root provides: the surrounding root's, else its own. */
function usePlacedRegistry(outer, committed) {
    const [counts, setCounts] = useState({});
    const seen = useRef(new Set()).current;
    const mount = useCallback((planId) => {
        const add = (by) => setCounts((current) => ({
            ...current,
            [planId]: (current[planId] ?? 0) + by,
        }));
        add(1);
        return () => add(-1);
    }, []);
    const own = useMemo(() => ({ counts, seen, committed, mount }), [counts, seen, committed, mount]);
    return outer ?? own;
}
/** Whether a part of a registry's kind is placed for `planId`. */
function isPlaced(registry, planId) {
    if (!registry)
        return false;
    return registry.committed
        ? (registry.counts[planId] ?? 0) > 0
        : registry.seen.has(planId);
}
/** Record a placed part for `planId` while `shown`. */
function usePlaced(registry, planId, shown) {
    if (shown)
        registry?.seen.add(planId);
    const mount = registry?.mount;
    useBeforePaint(() => (shown && mount ? mount(planId) : undefined), [shown, mount, planId]);
}
function Provide({ value, children, }) {
    const [committed, setCommitted] = useState(false);
    useBeforePaint(() => setCommitted(true), []);
    const notices = usePlacedRegistry(useContext(NoticeContext), committed);
    const prices = usePlacedRegistry(useContext(PriceContext), committed);
    return (_jsx(family.Provider, { value: value, children: _jsx(NoticeContext.Provider, { value: notices, children: _jsx(PriceContext.Provider, { value: prices, children: typeof children === "function" ? children(value) : children }) }) }));
}
function RootInner({ children, ...options }) {
    const plans = usePlansFlow(options);
    const value = useMemo(() => ({ ...plans, limit: null }), [plans]);
    // Still loading, or not allowed: nothing, as the plan table always has.
    if (plans.access === "denied")
        return null;
    return _jsx(Provide, { value: value, children: children });
}
/**
 * The top of a plan-table arrangement. It runs the plans flow (or takes
 * one) and provides it to every part below, behind a contained error notice
 * and the `plans_table` access check. It renders no element of its own.
 */
function Root({ denied, crashed, ...rest }) {
    return (_jsx(SafeBoundary, { label: "Plans", renderError: crashed, children: _jsx(PermissionGate, { component: "plans_table", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(RootInner, { ...rest }) }) }));
}
Root.displayName = "Plans.Root";
const NO_PLANS = [];
function OfferInner({ children, plans, limit, currentPlan, flow, copy, }) {
    const upgrade = useUpgrade();
    const target = limit && !upgrade.loading ? upgrade.resolve(limit) : null;
    const targetPlan = target?.plan ?? null;
    const offered = useMemo(() => limit ? (targetPlan ? [targetPlan] : NO_PLANS) : (plans ?? NO_PLANS), [limit, targetPlan, plans]);
    const state = usePlansFlow({
        flow,
        copy,
        plans: offered,
        currentPlan,
        featuredPlanId: null,
        show: "all",
        component: null,
    });
    const raisesTo = target?.raisesTo ?? null;
    const value = useMemo(() => ({
        ...state,
        limit: limit
            ? {
                loading: upgrade.loading,
                target: targetPlan ? { plan: targetPlan, raisesTo } : null,
                dimensionLabel: limit.dimension ?? "your limit",
            }
            : null,
    }), [state, limit, upgrade.loading, targetPlan, raisesTo]);
    return _jsx(Provide, { value: value, children: children });
}
/**
 * A root for plans you name yourself: a plan-change button for one plan, or
 * the upgrade that resolves a limit (`limit`). It has no access setting of
 * its own — the change button checks the member's permission.
 */
function Offer({ crashed, ...rest }) {
    return (_jsx(SafeBoundary, { label: "Plans", renderError: crashed, children: _jsx(OfferInner, { ...rest }) }));
}
Offer.displayName = "Plans.Offer";
const NO_ACTIONS = Object.freeze({
    checkout: false,
    changePlan: false,
    startOnboarding: false,
    dismissError: false,
});
const REQUIRES = actionRequiredNotices(plansActions);
/**
 * A root that only presents the plans you pass: no provider, no data, no
 * actions, safe to render on the server. Put your own call to action in the
 * card. `Plans.CheckoutButton` and `Plans.ChangeButton` need a `Plans.Root`
 * or `Plans.Offer` instead.
 */
function Display({ plans, featuredPlanId, copy, children }) {
    const value = useMemo(() => {
        const offers = toPlanOffers(plans, { featuredPlanId });
        return {
            status: offers.length > 0 ? "idle" : "empty",
            data: { plans: offers, emptyReason: offers.length > 0 ? null : "none" },
            loading: false,
            error: null,
            pending: null,
            confirming: null,
            errors: { action: null, fields: {} },
            can: NO_ACTIONS,
            access: "granted",
            requires: REQUIRES,
            errorPlanId: null,
            failure: null,
            outcome: null,
            flow: null,
            actions: null,
            copy: resolvePlansCopy(copy),
            limit: null,
        };
    }, [plans, featuredPlanId, copy]);
    return _jsx(Provide, { value: value, children: children });
}
Display.displayName = "Plans.Display";
/* ── Catalog states ────────────────────────────────────────────── */
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group fs-plans fs-plans--pending",
    use: ({ loading, copy }, props) => loading
        ? {
            props: {
                role: "status",
                "aria-label": copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "block" }), _jsx(FsSkeleton, { variant: "block" }), _jsx(FsSkeleton, { variant: "block" })] }))] })),
        }
        : null,
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error fs-empty-note",
    use: ({ loading, error, copy }, props) => !loading && error
        ? {
            state: { code: error.code },
            children: props.children ??
                copy.errors[error.code] ??
                error.message,
        }
        : null,
});
const makeEmpty = (variant) => part("empty", {
    tag: "p",
    displayName: "Empty",
    className: variant === "rail" ? "fs-error fs-empty-note" : "fs-muted fs-empty-note",
    own: ["variant"],
    use: ({ data, copy }, props) => data.emptyReason
        ? {
            state: { reason: data.emptyReason },
            props: variant === "rail" ? { role: "alert" } : {},
            children: props.children ??
                (variant === "rail"
                    ? copy.startEmpty
                    : data.emptyReason === "onFreePlan"
                        ? copy.emptyOnFreePlan
                        : data.emptyReason === "onlyFreePlan"
                            ? copy.emptyOnlyFreePlan
                            : copy.empty),
        }
        : null,
});
const TableEmpty = makeEmpty("table");
const RailEmpty = makeEmpty("rail");
/** Says why no plan is offered. Renders nothing while plans are offered. */
const Empty = forwardRef(function Empty(props, ref) {
    const Element = props.variant === "rail" ? RailEmpty : TableEmpty;
    return _jsx(Element, { ref: ref, ...props });
});
Empty.displayName = "Plans.Empty";
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error",
    own: ["variant"],
    use: ({ errors, errorPlanId, copy }, props) => {
        const scope = useContext(PlanContext);
        const error = errors.action;
        // Inside a plan, only that plan's failure.
        if (!error || (scope && errorPlanId && errorPlanId !== scope.offer.id))
            return null;
        const note = props.variant === "note";
        return {
            state: { code: error.code },
            className: note ? "fs-card__note" : "fs-inline-alert",
            // An alert in both layouts: the failure appears with its text already
            // inside, and a polite region created that way is often not read.
            props: { role: "alert" },
            children: props.children ??
                copy.errors[error.code] ??
                error.message,
        };
    },
});
const makeGrid = (variant) => part("grid", {
    tag: "div",
    displayName: "Grid",
    className: variant === "rail" ? "app-planrail" : "fs-plan-grid",
    own: ["variant"],
    use: ({ data, status }, props) => {
        const rail = variant === "rail";
        // The rail keeps its frame (and says why) when nothing is offered.
        if (data.plans.length === 0 && !rail)
            return null;
        const renderPlan = props.children;
        return {
            state: { count: Math.min(data.plans.length, 4), status },
            props: rail ? { "data-testid": "onboarding-plan-rail" } : {},
            children: (_jsxs(_Fragment, { children: [rail && _jsx(RailEmpty, { variant: "rail" }), data.plans.map((offer) => (_jsx(Fragment, { children: renderPlan ? (renderPlan(offer)) : (_jsx(Card, { planId: offer.id, variant: variant })) }, offer.id)))] })),
        };
    },
});
const TableGrid = makeGrid("table");
const RailGrid = makeGrid("rail");
/** The plans on offer, one `Plans.Card` each (or what `children` renders
 *  per plan). Renders nothing when none is offered, except on the rail. */
const Grid = forwardRef(function Grid(props, ref) {
    const Element = (props.variant === "rail"
        ? RailGrid
        : TableGrid);
    return _jsx(Element, { ref: ref, ...props });
});
/** A plan-level part whose element and class follow the card's `variant`. */
function skinned(name, displayName, 
/** A variant with no skin renders nothing for this part. */
skins, resolve, own) {
    const make = (skin) => part(name, {
        // The element differs per variant (`div` / `h3` / `span` / `p`).
        tag: skin.tag,
        displayName,
        className: skin.className,
        own,
        use: (plans, props) => resolve(plans, usePlanScope(displayName), props),
    });
    const byVariant = {};
    for (const variant of Object.keys(skins)) {
        byVariant[variant] = make(skins[variant]);
    }
    const Component = forwardRef(function SkinnedPart(props, ref) {
        family.useFamily(displayName);
        const Element = byVariant[usePlanScope(displayName).variant];
        return Element ? _jsx(Element, { ref: ref, ...props }) : null;
    });
    Component.displayName = `Plans.${displayName}`;
    return Component;
}
function findOffer(plans, planId) {
    return plans.data.plans.find((offer) => offer.id === planId) ?? null;
}
/**
 * Scopes plan-level parts to one plan without rendering an element — for a
 * lone button outside a card. `Plans.Card` is this plus the card element.
 */
function PlanScopeProvider({ planId, variant = "table", children, }) {
    const plans = family.useFamily("Plan");
    const offer = findOffer(plans, planId);
    const scope = useMemo(() => (offer ? { offer, variant } : null), [offer, variant]);
    if (!scope)
        return null;
    return _jsx(PlanContext.Provider, { value: scope, children: children });
}
PlanScopeProvider.displayName = "Plans.Plan";
const CARD_CLASS = {
    table: "fs-plan",
    pricing: "site-plancard",
    rail: "app-plancard app-plancard--tall",
};
const FEATURED_CLASS = {
    table: "fs-plan--featured",
    rail: "app-plancard--featured",
};
const makeCard = (variant) => part("card", {
    tag: "div",
    displayName: "Card",
    className: CARD_CLASS[variant],
    own: ["planId", "variant"],
    use: (plans, props) => {
        const offer = findOffer(plans, props.planId);
        if (!offer)
            return null;
        const table = variant === "table";
        return {
            state: {
                featured: offer.featured,
                pending: plans.pending?.id === offer.id,
                variant,
            },
            className: offer.featured ? FEATURED_CLASS[variant] : undefined,
            props: variant === "pricing"
                ? { "data-testid": `pricing-plan-${offer.id}` }
                : {},
            children: (_jsx(PlanContext.Provider, { value: { offer, variant }, children: props.children ??
                    (variant === "rail" ? (_jsxs(_Fragment, { children: [_jsx(Badge, {}), _jsxs("div", { children: [_jsx(Name, {}), _jsx(Description, {}), _jsx(Price, {}), _jsx(Billing, {})] }), _jsx(Features, {}), _jsx(PurchaseNotice, {}), _jsx(StartButton, {})] })) : table ? (_jsxs(_Fragment, { children: [_jsx(Badge, {}), _jsx(Billing, {}), _jsx(Name, {}), _jsx(Description, {}), _jsx(Price, {}), _jsx(Trial, {}), _jsx(Features, {}), _jsx(PurchaseNotice, {}), _jsx(CheckoutButton, {})] })) : (_jsxs(_Fragment, { children: [_jsx(Badge, {}), _jsx(Name, {}), _jsx(Price, {}), _jsxs("div", { className: "site-plancard__meta", children: [_jsx(Billing, {}), _jsx(Trial, {})] }), _jsx(Description, {}), _jsx(Features, {}), _jsx(PurchaseNotice, {})] }))) })),
        };
    },
});
const TableCard = makeCard("table");
const PricingCard = makeCard("pricing");
const RailCard = makeCard("rail");
const Card = forwardRef(function Card(props, ref) {
    const plans = family.useFamily("Card");
    if (props.variant === "rail")
        return _jsx(RailCard, { ref: ref, ...props });
    if (props.variant !== "pricing")
        return _jsx(TableCard, { ref: ref, ...props });
    const card = _jsx(PricingCard, { ref: ref, ...props });
    // A featured pricing card sits in an edge wrapper.
    return findOffer(plans, props.planId)?.featured ? (_jsx("div", { className: "ramp-edge site-plancard-edge", children: card })) : (card);
});
Card.displayName = "Plans.Card";
const Badge = skinned("badge", "Badge", {
    table: { tag: "div", className: "fs-plan__badge" },
    pricing: { tag: "span", className: "site-plancard__chip" },
    rail: { tag: "div", className: "app-plancard__pop" },
}, ({ copy }, { offer, variant }, props) => offer.featured
    ? {
        children: props.children ??
            (variant === "pricing" ? copy.featuredChip : copy.featuredBadge),
    }
    : null);
const Billing = skinned("billing", "Billing", {
    table: { tag: "div", className: "fs-plan__billing" },
    pricing: { tag: "span", className: "site-plancard__billing" },
    rail: { tag: "div", className: "app-plancard__billing" },
}, (_plans, { offer }, props) => {
    if (props.children !== undefined)
        return { children: props.children };
    const label = describePlanBilling(offer.plan).label;
    // A plan called "Free" billed as "Free" would print the same word twice.
    return label.trim().toLowerCase() === offer.plan.name.trim().toLowerCase()
        ? null
        : { children: label };
});
const Name = skinned("name", "Name", {
    table: { tag: "div", className: "fs-plan__name" },
    pricing: { tag: "h3", className: "site-plancard__name" },
    rail: { tag: "h3", className: "app-plancard__name" },
}, (_plans, { offer }, props) => ({
    children: props.children ?? offer.plan.name,
}));
const Description = skinned("description", "Description", {
    table: { tag: "div", className: "fs-muted fs-plan__desc" },
    pricing: { tag: "p", className: "site-plancard__desc" },
    rail: { tag: "p", className: "app-plancard__desc" },
}, (_plans, { offer }, props) => offer.plan.description
    ? { children: props.children ?? offer.plan.description }
    : null);
const PriceElement = skinned("price", "Price", {
    table: { tag: "div", className: "fs-plan__price" },
    pricing: { tag: "div", className: "site-plancard__pricerow" },
    rail: { tag: "div", className: "app-plancard__pricerow" },
}, (_plans, scope, props) => ({
    ...priceContent(scope, props),
    state: { auto: props.auto === true },
}), ["auto"]);
/** The plan's price headline and billing period. */
const Price = forwardRef(function Price({ unlessShown, ...rest }, ref) {
    family.useFamily("Price");
    const { offer } = usePlanScope("Price");
    const registry = useContext(PriceContext);
    usePlaced(registry, offer.id, !unlessShown);
    if (unlessShown && (offer.neverCharges || isPlaced(registry, offer.id)))
        return null;
    return _jsx(PriceElement, { ref: ref, ...rest, auto: unlessShown === true });
});
Price.displayName = "Plans.Price";
function priceContent({ offer, variant }, props) {
    if (props.children !== undefined)
        return { children: props.children };
    if (variant === "rail") {
        const { price, period } = planPriceHeadline(offer.plan);
        return {
            children: (_jsxs(_Fragment, { children: [_jsx("span", { className: "app-plancard__price", children: price }), period ? (_jsx("span", { className: "app-plancard__permo", children: period })) : null] })),
        };
    }
    if (variant === "pricing") {
        const { price, period } = planPriceHeadline(offer.plan);
        return {
            children: (_jsxs(_Fragment, { children: [_jsx("span", { className: "site-plancard__price", children: price }), period && _jsx("span", { className: "site-plancard__period", children: period })] })),
        };
    }
    const { price, period } = formatPlanPrice(offer.plan);
    return {
        children: (_jsxs(_Fragment, { children: [price, period && _jsxs("span", { className: "fs-plan__period", children: [" ", period] })] })),
    };
}
const Trial = skinned("trial", "Trial", {
    table: { tag: "div", className: "fs-plan__trial" },
    pricing: { tag: "span", className: "site-plancard__trial" },
}, ({ copy }, { offer, variant }, props) => {
    const { plan } = offer;
    const text = variant === "pricing"
        ? presentPlanPrice(plan).trialNote
        : plan.trialDays > 0 && plan.recurringFeeCents > 0
            ? copy.trial(plan.trialDays, plan.billsUsage ? plan.trialUsage : undefined)
            : null;
    return text ? { children: props.children ?? text } : null;
});
function PricingCheck() {
    return (_jsx("svg", { className: "site-plancard__check", fill: "none", viewBox: "0 0 24 24", strokeWidth: 2, stroke: "currentColor", "aria-hidden": true, children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M4.5 12.75l6 6 9-13.5" }) }));
}
function RailCheck() {
    return (_jsx("svg", { className: "app-plancard__check", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.6, stroke: "currentColor", "aria-hidden": true, children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M4.5 12.75l6 6 9-13.5" }) }));
}
/** What the plan includes, then its published terms: included value, rates,
 *  when usage is charged, and top-ups. */
const Features = skinned("features", "Features", {
    table: { tag: "ul", className: "fs-plan__features" },
    pricing: { tag: "ul", className: "site-plancard__lines" },
    rail: { tag: "ul", className: "app-plancard__features" },
}, ({ copy }, { offer, variant }, props) => {
    if (props.children !== undefined)
        return { children: props.children };
    const { plan } = offer;
    if (variant === "rail") {
        // The rail lists what the plan includes only.
        return {
            children: synthesizePlanFeatures(plan).map((feature) => (_jsxs("li", { className: "app-plancard__feature", children: [_jsx(RailCheck, {}), _jsx("span", { children: feature })] }, feature))),
        };
    }
    const terms = catalogPricingLines(plan);
    const usagePriced = describePlanBilling(plan).billsUsage;
    if (variant === "pricing") {
        // A plan that withholds its rates points at the docs; it never implies
        // the usage is free.
        const withheld = usagePriced && plan.pricingDisplay === null;
        return {
            children: (_jsxs(_Fragment, { children: [synthesizePlanFeaturesLean(plan).map((feature) => (_jsxs("li", { className: "site-plancard__line", children: [_jsx(PricingCheck, {}), _jsx("span", { children: feature })] }, feature))), terms.map((line) => (_jsxs("li", { className: "site-plancard__line site-plancard__line--usage", "data-testid": `pricing-catalog-line-${plan.id}`, children: [_jsx(PricingCheck, {}), _jsx("span", { children: line })] }, line))), withheld && (_jsxs("li", { className: "site-plancard__line site-plancard__line--usage", "data-testid": `pricing-usage-note-${plan.id}`, children: [_jsx(PricingCheck, {}), _jsxs("span", { children: [copy.usagePricedSeeDocs, " ", props.docsLink ?? (_jsx("a", { href: "/docs", className: "site-plancard__usagelink", children: copy.seeDocs }))] })] }))] })),
        };
    }
    return {
        children: (_jsxs(_Fragment, { children: [synthesizePlanFeatures(plan).map((feature) => (_jsxs("li", { children: [_jsx(CheckIcon, { className: "fs-plan__check" }), feature] }, feature))), terms.map((line) => (_jsxs("li", { className: "fs-plan__usage", children: [_jsx(CheckIcon, { className: "fs-plan__check" }), line] }, line))), terms.length === 0 && usagePriced && (_jsxs("li", { className: "fs-plan__usage", children: [_jsx(CheckIcon, { className: "fs-plan__check" }), copy.usagePriced] }))] })),
    };
}, ["docsLink"]);
/* ── The purchase notice ───────────────────────────────────────── */
const NOTICE_CLASS = {
    table: "fs-muted",
    pricing: "site-plancard__notice",
    rail: "app-plancard__notice",
};
const NoticeLine = part("purchase-notice", {
    tag: "p",
    displayName: "PurchaseNotice",
    own: ["text", "auto"],
    use: (_plans, props) => ({
        state: { auto: props.auto === true },
        className: NOTICE_CLASS[useContext(PlanContext)?.variant ?? "table"],
        children: props.children ?? props.text,
    }),
});
/**
 * The terms a customer must see before buying this plan: renewal, the end of
 * a free trial, and tax, one paragraph each. Renders nothing for a plan with
 * no such terms (a free plan). Place it anywhere under the root; when it is
 * left out, the plan's checkout or change button shows it instead.
 */
const PurchaseNotice = forwardRef(function PurchaseNotice({ planId, ...rest }, ref) {
    const plans = family.useFamily("PurchaseNotice");
    const scope = useContext(PlanContext);
    const registry = useContext(NoticeContext);
    const id = planId ?? scope?.offer.id;
    if (id === undefined) {
        throw new FartherShoreConfigError("<Plans.PurchaseNotice> needs a planId outside <Plans.Card>.");
    }
    const offer = scope?.offer.id === id ? scope.offer : findOffer(plans, id);
    const lines = offer?.notices.purchase ?? [];
    const shown = lines.length > 0;
    usePlaced(registry, id, shown);
    useRequiredSurface("purchase-notice", shown ? "present" : null);
    return lines.map((line) => (_jsx(NoticeLine, { ref: ref, ...rest, text: line }, line)));
});
PurchaseNotice.displayName = "Plans.PurchaseNotice";
/** The notice an action part carries when none is placed for its plan. */
function CarriedNotice({ partName, mode, }) {
    family.useFamily(partName);
    const { offer } = usePlanScope(partName);
    const lines = offer.notices.purchase;
    const placed = isPlaced(useContext(NoticeContext), offer.id);
    const optedOut = mode === "shown-elsewhere";
    const carry = lines.length > 0 && !optedOut && !placed;
    useRequiredSurface("purchase-notice", lines.length === 0
        ? null
        : optedOut
            ? "opted-out"
            : carry
                ? "present"
                : null);
    if (!carry)
        return null;
    return lines.map((line) => _jsx(NoticeLine, { text: line, auto: true }, line));
}
function requireActions(plans, partName) {
    if (!plans.actions || !plans.flow) {
        throw new FartherShoreConfigError(`<Plans.${partName}> needs <Plans.Root> or <Plans.Offer>; <Plans.Display> only presents plans.`);
    }
    return { actions: plans.actions, flow: plans.flow };
}
const CheckoutElement = part("checkout-button", {
    tag: "button",
    displayName: "CheckoutButton",
    className: "fs-btn fs-btn--block fs-plan__cta",
    own: ["successUrl", "cancelUrl", "onActivated", "onScheduled"],
    use: (plans, props) => {
        const { offer } = usePlanScope("CheckoutButton");
        const { actions, flow } = requireActions(plans, "CheckoutButton");
        const pending = plans.pending?.action === "checkout" && plans.pending.id === offer.id;
        // One purchase or plan change at a time: while any is in flight the flow
        // answers "busy", so every plan's button is disabled, not only this one.
        const disabled = plans.pending !== null || !plans.can.checkout;
        const { copy } = plans;
        return {
            state: { disabled, pending, featured: offer.featured },
            className: offer.featured ? "fs-btn--cta" : "fs-btn--outline",
            props: {
                // The pending button keeps focus (WCAG 2.4.3); the flow is busy, so
                // a second press does nothing.
                disabled: disabled && !pending,
                "aria-disabled": pending || undefined,
                onClick: pending
                    ? undefined
                    : () => void actions
                        .checkout({
                        planId: offer.id,
                        successUrl: props.successUrl,
                        cancelUrl: props.cancelUrl,
                        afterActivation: props.onActivated ? "stay" : undefined,
                    })
                        .then((result) => {
                        if (!result.ok)
                            return;
                        const outcome = flow.getSnapshot().outcome;
                        if (outcome?.kind === "activated")
                            props.onActivated?.(offer.plan);
                        if (outcome?.kind === "scheduled")
                            props.onScheduled?.(offer.plan, outcome.effectiveAt ?? null);
                    }),
            },
            children: props.children ??
                (pending
                    ? offer.neverCharges
                        ? copy.activating
                        : copy.redirecting
                    : offer.neverCharges
                        ? copy.checkoutFree
                        : copy.checkout(offer.plan.name)),
        };
    },
});
/**
 * Starts a first purchase of the card's plan: a paid plan goes to checkout,
 * a free plan activates in place. Disabled for members who may not change
 * the plan. Carries the purchase notice when none is placed for the plan.
 */
const CheckoutButton = forwardRef(function CheckoutButton({ purchaseNotice, ...rest }, ref) {
    return (_jsxs(_Fragment, { children: [_jsx(CarriedNotice, { partName: "CheckoutButton", mode: purchaseNotice }), _jsx(CheckoutElement, { ref: ref, ...rest })] }));
});
CheckoutButton.displayName = "Plans.CheckoutButton";
const ChangeElement = part("change-button", {
    tag: "button",
    displayName: "ChangeButton",
    className: "fs-btn fs-btn--primary",
    own: ["label", "onChanged", "onScheduled"],
    use: (plans, props) => {
        const { offer } = usePlanScope("ChangeButton");
        const { actions, flow } = requireActions(plans, "ChangeButton");
        const pending = plans.pending?.action === "changePlan" && plans.pending.id === offer.id;
        // Disabled while any purchase or plan change is in flight (see
        // `CheckoutButton`).
        const disabled = plans.pending !== null || !plans.can.changePlan;
        return {
            state: { disabled, pending, direction: offer.change.direction },
            props: {
                // The pending button keeps focus (WCAG 2.4.3); the flow is busy, so
                // a second press does nothing.
                disabled: disabled && !pending,
                "aria-disabled": pending || undefined,
                onClick: pending
                    ? undefined
                    : () => void actions.changePlan({ planId: offer.id }).then((result) => {
                        if (!result.ok)
                            return;
                        const outcome = flow.getSnapshot().outcome;
                        if (outcome?.kind === "changed")
                            props.onChanged?.(offer.plan);
                        if (outcome?.kind === "scheduled")
                            props.onScheduled?.(offer.plan, outcome.effectiveAt ?? null);
                    }),
            },
            children: props.children ??
                (pending
                    ? offer.change.immediate
                        ? plans.copy.startingUpgrade
                        : plans.copy.schedulingChange
                    : (props.label ?? offer.change.label)),
        };
    },
});
/**
 * Moves the customer to the plan: through checkout when the change needs
 * one, otherwise in place. Disabled for members who may not change the plan.
 * Carries the purchase notice when none is placed for the plan.
 */
const ChangeButton = forwardRef(function ChangeButton({ purchaseNotice, ...rest }, ref) {
    return (_jsxs(_Fragment, { children: [_jsx(CarriedNotice, { partName: "ChangeButton", mode: purchaseNotice }), _jsx(ChangeElement, { ref: ref, ...rest })] }));
});
ChangeButton.displayName = "Plans.ChangeButton";
/** When a move to a cheaper or same-price plan takes effect. */
const ChangeNote = part("change-note", {
    tag: "p",
    displayName: "ChangeNote",
    className: "fs-muted fs-card__note",
    use: (_plans, props) => {
        const { offer } = usePlanScope("ChangeNote");
        return offer.change.timingNote
            ? { children: props.children ?? offer.change.timingNote }
            : null;
    },
});
function Spinner() {
    return (_jsxs("svg", { className: "app-spinner", viewBox: "0 0 24 24", fill: "none", "aria-hidden": true, children: [_jsx("circle", { className: "app-spinner__track", cx: "12", cy: "12", r: "10", stroke: "currentColor", strokeWidth: "4" }), _jsx("path", { className: "app-spinner__arc", fill: "currentColor", d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" })] }));
}
const StartElement = part("start-button", {
    tag: "button",
    displayName: "StartButton",
    className: "app-cta app-cta--block",
    own: [
        "organizationId",
        "successUrl",
        "cancelUrl",
        "onActivated",
        "onScheduled",
        "onAutoApiKey",
        "onError",
    ],
    use: (plans, props) => {
        const { offer } = usePlanScope("StartButton");
        const { actions, flow } = requireActions(plans, "StartButton");
        // Any purchase or plan change in flight holds the flow.
        const busy = plans.pending !== null;
        const pending = plans.pending?.action === "startOnboarding" &&
            plans.pending.id === offer.id;
        // Inert: unclickable only because another plan is starting. It must not
        // read as a state change on a control the customer never touched.
        const inert = busy && !pending;
        const disabled = busy || !plans.can.startOnboarding;
        const { copy } = plans;
        return {
            state: { disabled, pending, inert },
            className: inert ? "app-cta--inert" : undefined,
            props: {
                // The pending button keeps focus (WCAG 2.4.3); the flow is busy, so
                // a second press does nothing.
                disabled: disabled && !pending,
                "aria-disabled": pending || undefined,
                onClick: pending
                    ? undefined
                    : () => void actions
                        .startOnboarding({
                        planId: offer.id,
                        organizationId: props.organizationId ?? undefined,
                        successUrl: props.successUrl,
                        cancelUrl: props.cancelUrl,
                    })
                        .then((result) => {
                        const snapshot = flow.getSnapshot();
                        if (result.ok) {
                            if (snapshot.outcome?.kind === "scheduled") {
                                props.onScheduled?.(snapshot.outcome.effectiveAt ?? null);
                                return;
                            }
                            if (snapshot.outcome?.kind !== "activated")
                                return;
                            props.onAutoApiKey?.(snapshot.outcome.autoApiKey);
                            props.onActivated?.();
                        }
                        else if (result.error.code === "start_failed") {
                            props.onError?.(result.error.message, snapshot.failure);
                        }
                    }),
            },
            children: pending ? (_jsxs("span", { className: "app-pending", children: [_jsx(Spinner, {}), offer.neverCharges ? copy.startActivating : copy.startRedirecting] })) : ((props.children ??
                (offer.neverCharges
                    ? copy.startFree(offer.plan.name)
                    : copy.checkout(offer.plan.name)))),
        };
    },
});
/**
 * Starts the customer's first plan under `<Plans.Onboarding>`: a plan that
 * can charge goes to checkout, any other activates in place. It checks no
 * permission of its own — the platform decides who may start a first
 * subscription — but a read-only gate disables it. Carries the purchase
 * notice when none is placed for the plan.
 */
const StartButton = forwardRef(function StartButton({ purchaseNotice, ...rest }, ref) {
    return (_jsxs(_Fragment, { children: [_jsx(CarriedNotice, { partName: "StartButton", mode: purchaseNotice }), _jsx(StartElement, { ref: ref, ...rest })] }));
});
StartButton.displayName = "Plans.StartButton";
function OnboardingInner({ plans, featuredPlanId, copy, children, }) {
    const { startOnboarding } = usePlans();
    const state = useOnboardingPlansFlow({
        plans,
        featuredPlanId: featuredPlanId ?? null,
        startOnboarding,
        copy,
    });
    const value = useMemo(() => ({ ...state, limit: null }), [state]);
    return _jsx(Provide, { value: value, children: children });
}
/**
 * A root for choosing a first plan: exactly the plans you pass, each started
 * with `Plans.StartButton`. It has no access setting and checks no
 * permission — the platform decides who may start a first subscription — and
 * a read-only gate disables the buttons.
 */
function Onboarding({ crashed, ...rest }) {
    return (_jsx(SafeBoundary, { label: "Plans", renderError: crashed, children: _jsx(OnboardingInner, { ...rest }) }));
}
Onboarding.displayName = "Plans.Onboarding";
const ChooseContext = createContext(null);
function useChooseScope(partName) {
    const scope = useContext(ChooseContext);
    if (scope === null) {
        throw new FartherShoreConfigError(`<Plans.${partName}> must be used inside <Plans.ChoosePrompt>.`);
    }
    return scope;
}
const DISPLAY_EMPTY = [];
const ChooseCard = part("choose-prompt", {
    tag: "section",
    displayName: "ChoosePrompt",
    className: "fs-card fs-choose-plan",
    use: (_plans, props) => {
        const scope = useChooseScope("ChoosePrompt");
        return {
            state: { reason: scope.reason },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "fs-card__head", children: _jsx(ChooseTitle, {}) }), _jsx(ChooseMessage, {}), _jsx(ChooseLink, {}), _jsx(ChooseButton, {})] })),
        };
    },
});
function ChoosePromptInner({ href, onChoosePlan, action, copy, className, children, }) {
    const me = useMe();
    const subscriber = me.data?.subscriber;
    const scope = useMemo(() => {
        if (me.isLoading || me.error || !me.data || hasPortalAccess(subscriber))
            return null;
        const paused = subscriber?.status?.toUpperCase() === "SUSPENDED";
        const ended = subscriber?.subscriptionLifecycle?.toUpperCase() === "CANCELLED";
        return {
            reason: paused ? "paused" : ended ? "ended" : "noPlan",
            action,
            canChoose: !paused && canChoosePlan(subscriber),
            href,
            onChoosePlan,
        };
    }, [me.isLoading, me.error, me.data, subscriber, action, href, onChoosePlan]);
    if (!scope)
        return null;
    return (_jsx(Display, { plans: DISPLAY_EMPTY, copy: copy, children: _jsx(ChooseContext.Provider, { value: scope, children: _jsx(ChooseCard, { className: className, children: children }) }) }));
}
/**
 * A card asking a customer without a plan to choose one: its own root. It
 * renders nothing once the customer has access, and says so when their plan
 * has ended or their access is paused.
 */
function ChoosePrompt(props) {
    return (_jsx(SafeBoundary, { label: "Choose a plan", children: _jsx(ChoosePromptInner, { ...props }) }));
}
ChoosePrompt.displayName = "Plans.ChoosePrompt";
const ChooseTitle = part("choose-title", {
    tag: "h3",
    displayName: "ChooseTitle",
    className: "fs-card__title",
    use: ({ copy }, props) => {
        const { reason, action } = useChooseScope("ChooseTitle");
        return {
            children: props.children ??
                (reason === "paused"
                    ? copy.choosePaused
                    : action
                        ? copy.choosePlanFor(action)
                        : copy.choosePlan),
        };
    },
});
const ChooseMessage = part("choose-message", {
    tag: "p",
    displayName: "ChooseMessage",
    className: "fs-card__note fs-muted",
    use: ({ copy }, props) => {
        const { reason, action } = useChooseScope("ChooseMessage");
        return {
            children: props.children ??
                (reason === "paused"
                    ? copy.choosePausedNote
                    : reason === "ended"
                        ? copy.chooseEndedNote
                        : action
                            ? copy.chooseNoPlanForAction
                            : copy.chooseNoPlan),
        };
    },
});
/** The link to your plan picker, when the prompt has an `href` and the
 *  customer may choose a plan. */
const ChooseLink = part("choose-link", {
    tag: "a",
    displayName: "ChooseLink",
    className: "fs-btn fs-btn--primary",
    use: ({ copy }, props) => {
        const { canChoose, href, onChoosePlan } = useChooseScope("ChooseLink");
        if (!canChoose || !href)
            return null;
        return {
            props: {
                href,
                onClick: onChoosePlan
                    ? (event) => {
                        if (event.defaultPrevented ||
                            event.button !== 0 ||
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey)
                            return;
                        event.preventDefault();
                        onChoosePlan();
                    }
                    : undefined,
            },
            children: props.children ?? copy.choosePlan,
        };
    },
});
/** The "Choose a plan" button, when the prompt has `onChoosePlan` but no
 *  `href` and the customer may choose a plan. */
const ChooseButton = part("choose-button", {
    tag: "button",
    displayName: "ChooseButton",
    className: "fs-btn fs-btn--primary",
    use: ({ copy }, props) => {
        const { canChoose, href, onChoosePlan } = useChooseScope("ChooseButton");
        if (!canChoose || href || !onChoosePlan)
            return null;
        return {
            props: { onClick: onChoosePlan },
            children: props.children ?? copy.choosePlan,
        };
    },
});
/**
 * Under `<Plans.Offer limit={error}>`: a card naming the cheapest plan that
 * raises the limit, with the upgrade button and that plan's purchase notice
 * just before it. While the plans load it shows a placeholder; when no plan
 * raises the limit it says so.
 */
const LimitCard = part("limit-card", {
    tag: "section",
    displayName: "LimitCard",
    className: "fs-card",
    own: ["onUpgraded"],
    use: (plans, props) => {
        const { limit, copy } = plans;
        if (!limit)
            return null;
        if (limit.loading) {
            return {
                state: { status: "loading" },
                children: _jsx(FsSkeletonGroup, { lines: 2 }),
            };
        }
        const { target } = limit;
        const offer = target && findOffer(plans, target.plan.id);
        if (!target) {
            return {
                state: { status: "unavailable" },
                children: _jsx("p", { className: "fs-muted", children: copy.limitUnavailable }),
            };
        }
        // The offer reaches the flow just before paint.
        if (!offer)
            return null;
        return {
            state: { status: "offer" },
            children: (_jsx(PlanContext.Provider, { value: { offer, variant: "table" }, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "fs-card__head", children: _jsx("h3", { className: "fs-card__title", children: copy.limitTitle }) }), _jsx(LimitMessage, {}), _jsx(ActionError, { variant: "note" }), _jsx(ChangeButton, { onChanged: () => props.onUpgraded?.(target) }), _jsx(ChangeNote, {})] })) })),
        };
    },
});
/** The sentence naming the upgrade, its price and what it raises. */
const LimitMessage = part("limit-message", {
    tag: "p",
    displayName: "LimitMessage",
    use: ({ limit }, props) => {
        const target = limit?.target;
        if (!limit || !target)
            return null;
        // The exact price and the plan's real cadence.
        const price = presentPlanPrice(target.plan);
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: ["Upgrade to ", _jsx("strong", { children: target.plan.name }), " (", `${price.headline}${price.cadenceSuffix ?? ""}`, ")", target.raisesTo !== null
                        ? ` to raise ${limit.dimensionLabel} to ${target.raisesTo}.`
                        : ` for a higher ${limit.dimensionLabel}.`] })),
        };
    },
});
/**
 * Plan cards, checkout and plan change as parts you arrange yourself. Put
 * them under `Plans.Root` (the plan table), `Plans.Offer` (plans you name,
 * or the upgrade for a limit error) or `Plans.Display` (presentation only).
 * Every part takes `className`, DOM props, a ref and `render` to swap its
 * element, and carries `data-slot="plans-<part>"` plus its state as `data-*`
 * attributes.
 *
 * The purchase notice travels with the action: leave `Plans.PurchaseNotice`
 * out and the checkout, change or start button shows it. `<PlansTable>`,
 * `<PricingPlanCard>`, `<UpgradePrompt>` and `<FsOnboardingPlanRail>` are
 * arrangements of these parts.
 *
 * @category Billing
 * @example Plan cards with your own layout
 * ```tsx
 * import { Plans } from "@farthershore/farthershore-js/components";
 *
 * export function MyPlans() {
 *   return (
 *     <Plans.Root>
 *       <Plans.Loading />
 *       <Plans.Error />
 *       <Plans.Empty />
 *       <Plans.ActionError />
 *       <Plans.Grid>
 *         {(offer) => (
 *           <Plans.Card planId={offer.id}>
 *             <Plans.Name />
 *             <Plans.Price />
 *             <Plans.Features />
 *             <Plans.CheckoutButton />
 *             <Plans.PurchaseNotice className="fine-print" />
 *           </Plans.Card>
 *         )}
 *       </Plans.Grid>
 *     </Plans.Root>
 *   );
 * }
 * ```
 */
export const Plans = {
    Root,
    Offer,
    Display,
    Loading,
    Error: ErrorPart,
    Empty,
    ActionError,
    Grid,
    Plan: PlanScopeProvider,
    Card,
    Badge,
    Billing,
    Name,
    Description,
    Price,
    Trial,
    Features,
    PurchaseNotice,
    CheckoutButton,
    ChangeButton,
    ChangeNote,
    Onboarding,
    StartButton,
    LimitCard,
    LimitMessage,
    ChoosePrompt,
    ChooseTitle,
    ChooseMessage,
    ChooseLink,
    ChooseButton,
};
