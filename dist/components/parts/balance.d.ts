import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type BalanceCopy, type BalanceEntry, type BalanceFlow } from "../../flows/balance.js";
import type { UnitBalances } from "../../types.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        disclosure: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type RootElementProps = Omit<ComponentPropsWithoutRef<typeof RootElement>, "render">;
export interface BalanceRootProps extends RootElementProps {
    /** Use this flow instead of creating one — the `flow` a `useBalanceFlow()`
     *  call elsewhere returned — so distant parts of a page share one state. */
    flow?: BalanceFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<BalanceCopy>;
    /** Where a spent balance's "Add funds" link points. Defaults to the top-up
     *  buttons of a `BillingSummary` on the same page; `null` shows no link. */
    addFundsHref?: string | null;
    /** Shown instead when a part throws while rendering. Defaults to a small
     *  notice with a retry button. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
export interface BalanceViewRootProps extends RootElementProps {
    /** The balances to show, as returned by `fs.billing.getBalances()`. */
    balances: UnitBalances;
    /** Where a spent balance's "Add funds" link points. No link when null. */
    addFundsHref?: string | null;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<BalanceCopy>;
}
/** Props of {@link Balance.List}. */
type ListOwn = {
    /** Renders one balance. Defaults to `<Balance.Row unitKey={entry.key} />`. */
    children?: (entry: BalanceEntry) => ReactNode;
};
declare const ListElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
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
export declare const Balance: {
    Root: import("react").ForwardRefExoticComponent<BalanceRootProps & import("react").RefAttributes<HTMLElement>>;
    View: import("react").ForwardRefExoticComponent<BalanceViewRootProps & import("react").RefAttributes<HTMLElement>>;
    Head: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    UnavailableBadge: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Loading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    List: (props: Omit<ComponentPropsWithoutRef<typeof ListElement>, "children"> & ListOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    Row: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "unitKey"> & {
        unitKey: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            unit: import("./part.js").PartStateValue;
            exhausted: import("./part.js").PartStateValue;
            source: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Label: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    StateBadge: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            state: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Amount: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ShareBar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Used: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    UpdatingNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    AddFundsLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
