"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// BillPreview.* — the bill so far for the current period, as named parts.
//
//   <BillPreview.Root>
//     <BillPreview.Head />
//     <BillPreview.Loading />
//     <BillPreview.Error />
//     <BillPreview.RecurringFee />
//     <BillPreview.Totals />
//     <BillPreview.UnratedNote />
//     <BillPreview.Debt />
//     <BillPreview.Windows />
//     <BillPreview.UsageNote />
//     <BillPreview.DebtNote />
//     <BillPreview.Allowances />
//   </BillPreview.Root>
//
// `Root` reads the preview live; `View` takes a preview you already have and
// reads nothing. Each part shows itself only when it applies (the itemized
// parts on a plan that discloses pricing, the notes on an opaque one), so an
// arrangement lists them all and never branches. `<BillPreviewCard>` and
// `<BillPreviewView>` are exactly such arrangements. HEADLESS: stable class
// names, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, useMemo, } from "react";
import { billPreviewDataFrom, billPreviewParts, resolveBillPreviewCopy, } from "../../flows/bill-preview.js";
import { useBillPreviewFlow } from "../../react/use-bill-preview-flow.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "BillPreview",
    definition: billPreviewParts,
    tops: ["Root", "View"],
});
const { part } = family;
/* ── Roots ─────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "app-card",
    use: ({ status, data }, props) => {
        // Nothing to show: no access, or no preview.
        if (status === "closed" || status === "empty")
            return null;
        return {
            state: {
                status,
                disclosure: status === "ready" ? data.disclosure : null,
            },
            props: {
                "data-testid": "bill-preview",
                ...(status === "ready" ? { "aria-live": "polite" } : {}),
            },
            children: props.children,
        };
    },
});
const RootInner = forwardRef(function RootInner({ flow, copy, ...rest }, ref) {
    const bill = useBillPreviewFlow({ flow, copy });
    const value = useMemo(() => ({
        status: bill.status,
        data: bill.data,
        error: bill.error,
        copy: bill.copy,
    }), [bill.status, bill.data, bill.error, bill.copy]);
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a live `BillPreview` arrangement. It runs the bill-preview flow
 * (or takes one) and provides it to every part below, inside a
 * contained-failure boundary (`crashed` replaces its notice). Renders nothing
 * when there is no preview.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Bill preview", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "BillPreview.Root";
/**
 * The top of a `BillPreview` arrangement over a preview you already have: no
 * data loading, no provider needed. The same parts go below it as below
 * `Root`.
 */
const View = forwardRef(function View({ preview, usageUnit, copy, ...rest }, ref) {
    const value = {
        status: "ready",
        // Derived on every render: a host may mutate the preview it passes.
        data: billPreviewDataFrom(preview, usageUnit),
        error: null,
        copy: useMemo(() => resolveBillPreviewCopy(copy), [copy]),
    };
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
View.displayName = "BillPreview.View";
/* ── Head ──────────────────────────────────────────────────────── */
const Head = part("head", {
    tag: "div",
    displayName: "Head",
    className: "app-card__headrow",
    use: (_bill, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Title, {}), _jsx(DisclosureBadge, {}), _jsx(UnavailableBadge, {})] })),
    }),
});
const Title = part("title", {
    tag: "div",
    displayName: "Title",
    className: "app-card__eyebrow",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
const DisclosureBadge = part("disclosure-badge", {
    tag: "span",
    displayName: "DisclosureBadge",
    className: "app-badge app-badge--neutral",
    use: ({ status, data, copy }, props) => status === "ready"
        ? {
            children: props.children ??
                (data.disclosure === "transparent"
                    ? copy.itemized
                    : copy.allowancesBadge),
        }
        : null,
});
const UnavailableBadge = part("unavailable-badge", {
    tag: "span",
    displayName: "UnavailableBadge",
    className: "app-badge app-badge--warning",
    use: ({ status, copy }, props) => status === "error"
        ? { children: props.children ?? copy.unavailable }
        : null,
});
/* ── States ────────────────────────────────────────────────────── */
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: ({ status, copy }, props) => status === "loading"
        ? {
            props: {
                role: "status",
                "aria-label": copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "app-card__muted",
    use: ({ status, error, copy }, props) => status === "error"
        ? {
            state: { code: error?.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ??
                copy.errors[error?.code] ??
                copy.loadFailed,
        }
        : null,
});
/* ── The bill ──────────────────────────────────────────────────── */
const RecurringFee = part("recurring-fee", {
    tag: "div",
    displayName: "RecurringFee",
    className: "app-kv",
    use: ({ status, data, copy }, props) => status === "ready"
        ? {
            props: { "data-testid": "bill-preview-recurring" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "app-kv__label", children: copy.recurringFee }), _jsx("span", { className: "app-kv__value", children: data.recurringFee ?? copy.noRecurringFee })] })),
        }
        : null,
});
const Totals = part("totals", {
    tag: "div",
    displayName: "Totals",
    className: "app-card__block",
    use: ({ status, data, copy }, props) => status === "ready" && data.totals
        ? {
            props: { "data-testid": "bill-preview-totals" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-kv", children: [_jsx("span", { className: "app-kv__label", children: copy.usageThisPeriod }), _jsx("span", { className: "app-kv__value", children: data.totals.rated })] }), _jsxs("div", { className: "app-kv", children: [_jsx("span", { className: "app-kv__label", children: copy.coveredByAllowances }), _jsx("span", { className: "app-kv__value", children: data.totals.funded })] }), _jsxs("div", { className: "app-kv", children: [_jsx("span", { className: "app-kv__label", children: copy.estimatedUnbilled }), _jsx("span", { className: "app-kv__value", children: data.totals.estimatedUnbilled })] })] })),
        }
        : null,
});
/**
 * The totals sum PRICED usage only. When served usage is still waiting to be
 * priced — or can no longer be priced at all — a bare `$0` would assert the
 * bill is settled. This says what is actually true instead. The terminal
 * count and the in-flight count each get their own line: a number presented
 * as final must never move.
 */
const UnratedNote = part("unrated-note", {
    tag: "div",
    displayName: "UnratedNote",
    className: "app-card__block",
    use: ({ status, data, copy }, props) => status === "ready" && data.unrated
        ? {
            props: { "data-testid": "bill-preview-unrated" },
            children: props.children ?? (_jsxs(_Fragment, { children: [data.unrated.unratable !== null ? (_jsx("p", { className: "app-card__muted", children: copy.unratable(data.unrated.unratable) })) : null, data.unrated.pending !== null ? (_jsx("p", { className: "app-card__muted", children: copy.pendingRating(data.unrated.pending) })) : null] })),
        }
        : null,
});
/** Only a plan that sells top-ups can promise that one repays this. */
const debtExplanation = (copy, debt) => (debt.topUpsAvailable ? copy.debtWithTopUps : copy.debt);
const Debt = part("debt", {
    tag: "div",
    displayName: "Debt",
    className: "app-card__block",
    use: ({ status, data, copy }, props) => {
        const debt = data.debt;
        // Itemized plans only: an opaque plan states the debt with no amount
        // (`DebtNote`).
        if (status !== "ready" || !debt || debt.amount === null)
            return null;
        return {
            props: { "data-testid": "bill-preview-debt" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-kv", children: [_jsx("span", { className: "app-kv__label", children: copy.owedFromPastUsage }), _jsx("span", { className: "app-kv__value", children: debt.amount })] }), _jsx("p", { className: "app-card__muted", children: debtExplanation(copy, debt) })] })),
        };
    },
});
const Windows = part("windows", {
    tag: "div",
    displayName: "Windows",
    className: "app-card__block",
    use: ({ status, data, copy }, props) => status === "ready" && data.windows.length > 0
        ? {
            props: { "data-testid": "bill-preview-windows" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "app-card__eyebrow app-card__eyebrow--sub", children: copy.ratingWindows }), _jsx("ul", { className: "app-rowlist", children: data.windows.map((w) => (_jsxs("li", { className: "app-rowlist__row", children: [_jsxs("span", { children: [w.range, " \u00B7 ", w.chargeCount.toLocaleString(), " charge", w.chargeCount === 1 ? "" : "s"] }), _jsx("span", { className: "app-tabnums", children: w.rated })] }, w.id))) })] })),
        }
        : null,
});
/* ── Opaque notes ──────────────────────────────────────────────── */
const isOpaque = ({ status, data }) => status === "ready" && data.disclosure === "opaque";
const UsageNote = part("usage-note", {
    tag: "p",
    displayName: "UsageNote",
    className: "app-card__muted",
    use: (bill, props) => isOpaque(bill) && bill.data.allowances.length === 0
        ? {
            children: props.children ??
                (bill.data.hasBillingPeriod
                    ? bill.copy.billedOnInvoice
                    : bill.copy.drawsDownCredit),
        }
        : null,
});
/** True below `<BillPreview.Allowances>`. */
const InAllowancesContext = createContext(false);
const DebtNote = part("debt-note", {
    tag: "p",
    displayName: "DebtNote",
    className: "app-card__muted",
    use: (bill, props) => {
        const inAllowances = useContext(InAllowancesContext);
        const debt = bill.data.debt;
        // Stated once: with the allowances when there are any, otherwise on its
        // own — so an arrangement can list it in both places.
        if (!isOpaque(bill) ||
            !debt ||
            inAllowances !== bill.data.allowances.length > 0)
            return null;
        return {
            props: { "data-testid": "bill-preview-debt" },
            children: props.children ?? debtExplanation(bill.copy, debt),
        };
    },
});
const InvoiceNote = part("invoice-note", {
    tag: "p",
    displayName: "InvoiceNote",
    className: "app-card__muted",
    use: (bill, props) => isOpaque(bill) &&
        bill.data.allowances.length > 0 &&
        bill.data.hasBillingPeriod
        ? { children: props.children ?? bill.copy.owedOnInvoice }
        : null,
});
/* ── Allowances ────────────────────────────────────────────────── */
const Allowances = part("allowances", {
    tag: "div",
    displayName: "Allowances",
    className: "app-card__stack app-card__stack--tight app-card__block",
    use: ({ status, data, copy }, props) => {
        if (status !== "ready" || data.allowances.length === 0)
            return null;
        return {
            props: { "data-testid": "bill-preview-allowances" },
            children: (_jsx(InAllowancesContext.Provider, { value: true, children: props.children ?? (_jsxs(_Fragment, { children: [data.disclosure === "transparent" && (_jsx("div", { className: "app-card__eyebrow app-card__eyebrow--sub", children: copy.allowances })), _jsx(DebtNote, {}), _jsx(AllowanceList, {}), _jsx(InvoiceNote, {})] })) })),
        };
    },
});
/** Renders every allowance, each as a `<BillPreview.Allowance>` unless
 *  `children` renders it. Adds no element of its own. */
function AllowanceList({ children, }) {
    const { status, data } = family.useFamily("AllowanceList");
    if (status !== "ready")
        return null;
    return data.allowances.map((allowance) => (_jsx(Fragment, { children: children ? (children(allowance)) : (_jsx(Allowance, { allowanceKey: allowance.key })) }, allowance.key)));
}
const AllowanceElement = part("allowance", {
    tag: "div",
    displayName: "Allowance",
    className: "app-grantrow",
    own: ["allowanceKey"],
    use: ({ status, data, copy }, props) => {
        const a = status === "ready"
            ? data.allowances.find((item) => item.key === props.allowanceKey)
            : undefined;
        if (!a)
            return null;
        return {
            state: { kind: a.kind, state: a.state },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-kv", children: [_jsxs("span", { className: "app-kv__label", children: [a.kindLabel, " ", _jsx("span", { className: `app-badge app-badge--${a.stateTone}`, children: a.stateLabel })] }), _jsx("span", { className: "app-kv__value", children: copy.remaining(a.remaining) })] }), a.bar && (_jsx("div", { className: "fs-bar fs-bill-preview__allowance-bar", children: _jsx("div", { className: `fs-bar-fill fs-bar-fill--${a.bar.tone}`, style: { "--fs-bar-pct": `${a.bar.pct}%` } }) })), _jsxs("div", { className: "app-blockhint", children: [copy.used(a.consumed), a.expires ? ` · ${copy.expires(a.expires)}` : ""] }), a.held !== null && (_jsx("div", { className: "app-blockhint", "data-testid": "bill-preview-dispute-hold", children: copy.disputeHold(a.held) }))] })),
        };
    },
});
const Allowance = AllowanceElement;
/**
 * The bill preview as parts you arrange yourself. Put any of them under
 * `BillPreview.Root` (reads the preview live) or `BillPreview.View` (takes a
 * preview you already have); leave one out and that piece is simply absent.
 * Every part takes `className`, DOM props, a ref and `render` (an element,
 * or `(props, state) => node`) to swap its element, and always carries
 * `data-slot="bill-preview-<part>"` plus its state as `data-*` attributes.
 *
 * An opaque plan shows shares only: no part can show a rate or an amount.
 * `<BillPreviewCard>` is itself an arrangement of these parts.
 *
 * @category Billing
 * @example Allowances only
 * ```tsx
 * import { BillPreview } from "@farthershore/farthershore-js/components";
 *
 * export function AllowancesCard() {
 *   return (
 *     <BillPreview.Root>
 *       <BillPreview.Loading />
 *       <BillPreview.Error />
 *       <BillPreview.Allowances />
 *     </BillPreview.Root>
 *   );
 * }
 * ```
 */
export const BillPreview = {
    Root,
    View,
    Head,
    Title,
    DisclosureBadge,
    UnavailableBadge,
    Loading,
    Error: ErrorPart,
    RecurringFee,
    Totals,
    UnratedNote,
    Debt,
    Windows,
    UsageNote,
    DebtNote,
    Allowances,
    AllowanceList,
    Allowance,
    InvoiceNote,
};
