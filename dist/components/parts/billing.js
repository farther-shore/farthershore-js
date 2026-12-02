"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Billing.* — the billing summary card as named parts over one flow.
//
//   <Billing.Root>
//     <Billing.Title />
//     <Billing.StatusChip />
//     <Billing.Loading />
//     <Billing.Error />
//     <Billing.Plan />
//     <Billing.Cancellation />        // with its Keep subscription button
//     <Billing.Balance />
//     <Billing.ActionError />
//     <Billing.ManageButton />
//     <Billing.TopUpButtons />        // one Billing.TopUpButton per pack
//   </Billing.Root>
//
// Each part shows itself only when it applies (the body parts once the
// subscription has loaded, a money button only for a member allowed to use
// it), so an arrangement lists them all and never branches. `<BillingSummary>`
// is exactly such an arrangement. HEADLESS: stable `.fs-*` classes,
// `data-slot` and `data-*` state, no CSS.
import { forwardRef, Fragment, } from "react";
import { billingSummaryParts, } from "../../flows/billing-summary.js";
import { formatDate, formatTopUpOffer, formatUsageNanos, } from "../../format/catalog-display.js";
import { ADD_FUNDS_ANCHOR } from "../balance-card.js";
import { withGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { useBillingSummaryFlow, } from "../use-billing-summary-flow.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({ displayName: "Billing", definition: billingSummaryParts });
const { part } = family;
// Tone → `fs-tag--*` modifier. Keeps the pure chip helper (label + tone) free
// of any CSS-class knowledge; only the component knows the stylesheet.
const TONE_CLASS = {
    success: "fs-tag--ok",
    info: "fs-tag--info",
    warning: "fs-tag--warn",
    danger: "fs-tag--err",
    muted: "fs-tag--muted",
};
/** The subscription has loaded: the body of the card applies. */
const loaded = (billing) => !billing.loading && billing.error === null;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (billing, props) => ({
        state: { status: billing.status, access: billing.access },
        // `BalanceCard` links a spent balance here: the top-up buttons.
        props: {
            id: billing.data.topUps.length > 0 ? ADD_FUNDS_ANCHOR : undefined,
        },
        children: props.children ?? _jsx(DefaultArrangement, {}),
    }),
});
function RootInner({ flow, copy, innerRef, ...rest }) {
    const billing = useBillingSummaryFlow({ flow, copy });
    return (_jsx(family.Provider, { value: billing, children: _jsx(RootElement, { ref: innerRef, ...rest }) }));
}
// The same access check as `<BillingSummary>`; nested under it, the outer
// check passes this one through.
const GatedInner = withGate(RootInner, "billing_summary");
/**
 * The top of a `Billing` arrangement. It runs the billing summary flow (or
 * takes one), checks the `billing_summary` access setting and provides the
 * flow to every part below. With no children it renders the default card.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Billing", renderError: crashed, children: _jsx(GatedInner, { ...rest, innerRef: ref }) }));
});
Root.displayName = "Billing.Root";
/* ── The head ──────────────────────────────────────────────────── */
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (billing, props) => ({ children: props.children ?? billing.copy.title }),
});
/** The subscription's status, once known. */
const StatusChip = part("status-chip", {
    tag: "span",
    displayName: "StatusChip",
    className: "fs-tag",
    use: ({ data }, props) => data.chip && {
        state: { tone: data.chip.tone },
        className: TONE_CLASS[data.chip.tone],
        children: props.children ?? data.chip.label,
    },
});
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: (billing, props) => billing.loading
        ? {
            props: {
                role: "status",
                "aria-label": billing.copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: billing.copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
/** The subscription could not be read. */
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: ({ error, loading, copy }, props) => error && !loading
        ? {
            state: { code: error.code },
            children: props.children ??
                copy.errors[error.code] ??
                error.message,
        }
        : null,
});
/* ── The body ──────────────────────────────────────────────────── */
const Plan = part("plan", {
    tag: "p",
    displayName: "Plan",
    className: "fs-billing__plan",
    use: (billing, props) => loaded(billing)
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted", children: billing.copy.plan }), _jsx("strong", { className: "fs-billing__name", children: billing.data.planName ?? billing.copy.unknown })] })),
        }
        : null,
});
/** A scheduled cancellation, with the button that takes it back. Shown
 *  only when the platform says one is scheduled, and names a date only when
 *  the platform supplied one. */
const Cancellation = part("cancellation", {
    tag: "div",
    displayName: "Cancellation",
    className: "fs-billing__cancels fs-card__note",
    use: (billing, props) => {
        const cancellation = billing.data.cancellation;
        if (!loaded(billing) || !cancellation)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("p", { children: cancellation.date
                            ? billing.copy.cancelsOn(formatDate(cancellation.date))
                            : billing.copy.cancelsAtPeriodEnd }), _jsx(KeepButton, {})] })),
        };
    },
});
const KeepButton = part("keep-button", {
    tag: "button",
    displayName: "KeepButton",
    className: "fs-btn fs-btn--outline fs-btn--sm fs-billing__keep",
    use: (billing, props) => {
        if (!loaded(billing) || !billing.data.keepAvailable)
            return null;
        const pending = billing.pending?.action === "keepSubscription";
        const disabled = !billing.can.keepSubscription;
        return {
            state: { disabled, pending },
            props: {
                disabled,
                onClick: () => void billing.actions.keepSubscription(),
            },
            children: props.children ?? (pending ? billing.copy.keeping : billing.copy.keep),
        };
    },
});
/** The remaining prepaid balance, on a plan that holds one. "—" when it
 *  cannot be told, which is not the same as empty. */
const Balance = part("balance", {
    tag: "p",
    displayName: "Balance",
    className: "fs-billing__balance",
    use: (billing, props) => {
        const balance = billing.data.balance;
        if (!loaded(billing) || !balance)
            return null;
        const known = balance.nanos !== null && balance.unit !== null;
        return {
            state: { known },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted", children: billing.copy.balance }), _jsx("strong", { className: "fs-billing__balance-amount", children: balance.nanos !== null && balance.unit !== null
                            ? formatUsageNanos(balance.nanos, balance.unit, {
                                currency: balance.currency,
                            })
                            : billing.copy.unknown })] })),
        };
    },
});
/** The last money action's failure. */
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: (billing, props) => {
        const error = billing.errors.action;
        if (!loaded(billing) || !error)
            return null;
        return {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ??
                billing.copy.errors[error.code] ??
                error.message,
        };
    },
});
/** Opens the billing portal. Shown only to a member allowed to change
 *  payment details, once the customer has a billing account. */
const ManageButton = part("manage-button", {
    tag: "button",
    displayName: "ManageButton",
    className: "fs-btn fs-btn--outline fs-btn--sm fs-billing__cta",
    use: (billing, props) => {
        if (!loaded(billing) || !billing.data.portalAvailable)
            return null;
        const pending = billing.pending?.action === "manageBilling";
        const disabled = !billing.can.manageBilling;
        return {
            state: { disabled, pending },
            props: { disabled, onClick: () => void billing.actions.manageBilling() },
            children: props.children ??
                (pending ? billing.copy.opening : billing.copy.manage),
        };
    },
});
/** Buys one top-up pack, labelled with its price and what it adds. */
const TopUpButton = part("top-up-button", {
    tag: "button",
    displayName: "TopUpButton",
    className: "fs-btn fs-btn--sm fs-billing__addfunds",
    own: ["topUp"],
    use: (billing, props) => {
        const offer = billing.data.topUps.find((t) => t.key === props.topUp);
        if (!loaded(billing) || !offer)
            return null;
        const pending = billing.pending?.action === "buyTopUp";
        const disabled = !billing.can.buyTopUp;
        return {
            state: { disabled, pending },
            props: {
                disabled,
                onClick: () => void billing.actions.buyTopUp({ key: offer.key }),
            },
            children: props.children ??
                (pending
                    ? billing.copy.opening
                    : billing.copy.buy(formatTopUpOffer(offer, { currency: billing.data.currency }))),
        };
    },
});
/** One button per top-up pack the member may buy. Renders no element of
 *  its own. */
function TopUpButtons({ children }) {
    const billing = family.useFamily("TopUpButtons");
    if (!loaded(billing))
        return null;
    return (_jsx(_Fragment, { children: billing.data.topUps.map((topUp) => (_jsx(Fragment, { children: children ? children(topUp) : _jsx(TopUpButton, { topUp: topUp.key }) }, topUp.key))) }));
}
TopUpButtons.displayName = "Billing.TopUpButtons";
/** The card `<Billing.Root />` renders with no children. */
function DefaultArrangement() {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-card__head", children: [_jsx(Title, {}), _jsx(StatusChip, {})] }), _jsx(Loading, {}), _jsx(ErrorPart, {}), _jsx(Plan, {}), _jsx(Cancellation, {}), _jsx(Balance, {}), _jsx(ActionError, {}), _jsx(ManageButton, {}), _jsx(TopUpButtons, {})] }));
}
/**
 * The billing summary card as parts you arrange yourself, under
 * `Billing.Root`. Every part takes `className`, DOM props, a ref and
 * `render`, and always carries `data-slot="billing-<part>"` plus its state
 * as `data-*` attributes. A money button the member may not use is not
 * shown, exactly as in `<BillingSummary>`.
 *
 * @category Billing
 * @example A card with your own actions row
 * ```tsx
 * import { Billing } from "@farthershore/farthershore-js/components";
 *
 * export function BillingCard() {
 *   return (
 *     <Billing.Root>
 *       <Billing.Title />
 *       <Billing.Plan />
 *       <Billing.Cancellation />
 *       <div className="my-actions">
 *         <Billing.ManageButton>Payment methods</Billing.ManageButton>
 *         <Billing.TopUpButtons />
 *       </div>
 *     </Billing.Root>
 *   );
 * }
 * ```
 */
export const Billing = {
    Root,
    Title,
    StatusChip,
    Loading,
    Error: ErrorPart,
    Plan,
    Cancellation,
    KeepButton,
    Balance,
    ActionError,
    ManageButton,
    TopUpButtons,
    TopUpButton,
};
