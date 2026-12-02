"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Balance.* — what the account has left to spend, as named parts.
//
//   <Balance.Root>
//     <Balance.Head />
//     <Balance.Loading />
//     <Balance.Error />
//     <Balance.List />
//   </Balance.Root>
//
// `Root` reads the balance live; `View` takes balances you already have and
// reads nothing. Each part shows itself only when it applies, so an
// arrangement lists them all and never branches. `<BalanceCard>` and
// `<BalanceView>` are exactly such arrangements. HEADLESS: stable class
// names, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, useMemo, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { balanceDataFrom, balanceParts, resolveBalanceCopy, } from "../../flows/balance.js";
import { useBalanceFlow } from "../../react/use-balance-flow.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "Balance",
    definition: balanceParts,
    tops: ["Root", "View"],
});
const { part } = family;
/** Where `BillingSummary` puts its top-up buttons. */
const DEFAULT_ADD_FUNDS_HREF = "#fs-add-funds";
/* ── Roots ─────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "app-card",
    use: ({ status, data }, props) => {
        // Nothing to show: no access, or an account with no balance.
        if (status === "closed" || status === "empty")
            return null;
        return {
            state: {
                status,
                disclosure: status === "ready" ? data.disclosure : null,
            },
            props: {
                "data-testid": "balance",
                ...(status === "ready" ? { "aria-live": "polite" } : {}),
            },
            children: props.children,
        };
    },
});
const RootInner = forwardRef(function RootInner({ flow, copy, addFundsHref = DEFAULT_ADD_FUNDS_HREF, ...rest }, ref) {
    const balance = useBalanceFlow({ flow, copy });
    const value = useMemo(() => ({
        status: balance.status,
        data: balance.data,
        error: balance.error,
        copy: balance.copy,
        addFundsHref,
    }), [balance.status, balance.data, balance.error, balance.copy, addFundsHref]);
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a live `Balance` arrangement. It runs the balance flow (or takes
 * one) and provides it to every part below, inside a contained-failure
 * boundary (`crashed` replaces its notice). Renders nothing for an account
 * with no balance.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Balance", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "Balance.Root";
/**
 * The top of a `Balance` arrangement over balances you already have: no data
 * loading, no provider needed. The same parts go below it as below `Root`.
 */
const View = forwardRef(function View({ balances, addFundsHref = null, copy, ...rest }, ref) {
    const value = useMemo(() => {
        const data = balanceDataFrom(balances, true);
        return {
            status: data.balances.length === 0 ? "empty" : "ready",
            data,
            error: null,
            copy: resolveBalanceCopy(copy),
            addFundsHref,
        };
    }, [balances, addFundsHref, copy]);
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
View.displayName = "Balance.View";
/* ── Head ──────────────────────────────────────────────────────── */
const Head = part("head", {
    tag: "div",
    displayName: "Head",
    className: "app-card__headrow",
    use: (_balance, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Title, {}), _jsx(UnavailableBadge, {})] })),
    }),
});
const Title = part("title", {
    tag: "div",
    displayName: "Title",
    className: "app-card__eyebrow",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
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
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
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
const ListElement = part("list", {
    tag: "div",
    displayName: "List",
    className: "app-card__stack app-card__stack--tight app-card__block",
    use: ({ status, data }, props) => {
        if (status !== "ready")
            return null;
        const renderEntry = props.children;
        return {
            children: data.balances.map((entry) => (_jsx(Fragment, { children: renderEntry ? renderEntry(entry) : _jsx(Row, { unitKey: entry.key }) }, entry.key))),
        };
    },
});
const List = ListElement;
/* ── One balance ───────────────────────────────────────────────── */
const RowContext = createContext(null);
/** The balance of the surrounding `<Balance.Row>`, for a row-level part. */
function useRowEntry(balance, partName) {
    const unitKey = useContext(RowContext);
    if (unitKey === null) {
        throw new FartherShoreConfigError(`<Balance.${partName}> must be used inside <Balance.Row>.`);
    }
    if (balance.status !== "ready")
        return null;
    return balance.data.balances.find((entry) => entry.key === unitKey) ?? null;
}
const Row = part("row", {
    tag: "div",
    displayName: "Row",
    className: "app-grantrow",
    own: ["unitKey"],
    use: (balance, props) => {
        const entry = balance.status === "ready"
            ? balance.data.balances.find((item) => item.key === props.unitKey)
            : undefined;
        if (!entry)
            return null;
        return {
            state: {
                unit: entry.key,
                exhausted: entry.exhausted ? "true" : "false",
                source: entry.source,
            },
            props: { "data-testid": "balance-row" },
            children: (_jsx(RowContext.Provider, { value: entry.key, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-kv", children: [_jsx(Label, {}), _jsx(Amount, {})] }), _jsx(ShareBar, {}), _jsx(Used, {}), _jsx(UpdatingNote, {}), _jsx(AddFundsLink, {})] })) })),
        };
    },
});
const Label = part("label", {
    tag: "span",
    displayName: "Label",
    className: "app-kv__label",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "Label");
        return (entry && {
            children: props.children ?? (_jsxs(_Fragment, { children: [entry.displayName, " ", _jsx(StateBadge, {})] })),
        });
    },
});
const StateBadge = part("state-badge", {
    tag: "span",
    displayName: "StateBadge",
    className: "app-badge",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "StateBadge");
        if (!entry)
            return null;
        const owed = entry.kind === "amount" && entry.owed;
        if (!owed && !entry.exhausted)
            return null;
        return {
            state: { state: owed ? "owed" : "exhausted" },
            className: owed ? "app-badge--error" : "app-badge--warning",
            children: props.children ??
                (owed ? balance.copy.balanceOwed : balance.copy.usedUp),
        };
    },
});
const Amount = part("amount", {
    tag: "span",
    displayName: "Amount",
    className: "app-kv__value",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "Amount");
        if (!entry)
            return null;
        if (entry.kind === "share") {
            return {
                children: props.children ?? balance.copy.remaining(entry.remaining),
            };
        }
        return {
            className: "app-tabnums",
            children: props.children ??
                (entry.owed ? balance.copy.owed(entry.available) : entry.available),
        };
    },
});
const ShareBar = part("share-bar", {
    tag: "div",
    displayName: "ShareBar",
    className: "fs-bar fs-balance__bar",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "ShareBar");
        if (!entry || entry.kind !== "share")
            return null;
        return {
            state: { tone: entry.tone },
            children: props.children ?? (_jsx("div", { className: `fs-bar-fill fs-bar-fill--${entry.tone}`, style: { "--fs-bar-pct": `${entry.barPct}%` } })),
        };
    },
});
const Used = part("used", {
    tag: "div",
    displayName: "Used",
    className: "app-blockhint",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "Used");
        return (entry && { children: props.children ?? balance.copy.used(entry.consumed) });
    },
});
const UpdatingNote = part("updating-note", {
    tag: "span",
    displayName: "UpdatingNote",
    className: "app-blockhint",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "UpdatingNote");
        if (!entry || entry.source !== "estimate")
            return null;
        return {
            props: {
                "data-testid": "balance-updating",
                title: balance.copy.updatingHint,
            },
            children: props.children ?? balance.copy.updating,
        };
    },
});
const AddFundsLink = part("add-funds-link", {
    tag: "a",
    displayName: "AddFundsLink",
    className: "app-link",
    use: (balance, props) => {
        const entry = useRowEntry(balance, "AddFundsLink");
        // Only for a spent balance, and only where something can be bought.
        if (!entry ||
            !entry.exhausted ||
            !balance.data.addFunds ||
            !balance.addFundsHref)
            return null;
        return {
            props: {
                href: balance.addFundsHref,
                "data-testid": "balance-add-funds",
            },
            children: props.children ?? balance.copy.addFunds,
        };
    },
});
/**
 * The balance surface as parts you arrange yourself. Put any of them under
 * `Balance.Root` (reads the balance live) or `Balance.View` (takes balances
 * you already have); leave one out and that piece is simply absent. Every
 * part takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="balance-<part>"` plus its state as `data-*` attributes.
 *
 * An opaque plan shows shares only: no part can show an amount. The "Add
 * funds" link appears only on a spent balance, on a plan that sells top-ups,
 * for a member allowed to pay — exactly as in `<BalanceCard>`, which is
 * itself an arrangement of these parts.
 *
 * @category Billing
 * @example Balances as plain rows
 * ```tsx
 * import { Balance } from "@farthershore/farthershore-js/components";
 *
 * export function CompactBalance() {
 *   return (
 *     <Balance.Root addFundsHref="/billing#top-up">
 *       <Balance.Loading />
 *       <Balance.Error />
 *       <Balance.List>
 *         {(entry) => (
 *           <Balance.Row unitKey={entry.key}>
 *             <Balance.Label />
 *             <Balance.Amount />
 *             <Balance.AddFundsLink>Top up</Balance.AddFundsLink>
 *           </Balance.Row>
 *         )}
 *       </Balance.List>
 *     </Balance.Root>
 *   );
 * }
 * ```
 */
export const Balance = {
    Root,
    View,
    Head,
    Title,
    UnavailableBadge,
    Loading,
    Error: ErrorPart,
    List,
    Row,
    Label,
    StateBadge,
    Amount,
    ShareBar,
    Used,
    UpdatingNote,
    AddFundsLink,
};
