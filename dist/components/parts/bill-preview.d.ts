import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type BillPreviewAllowance, type BillPreviewCopy, type BillPreviewFlow } from "../../flows/bill-preview.js";
import type { BillPreview as BillPreviewPayload, UsageUnit } from "../../types.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        disclosure: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type RootElementProps = Omit<ComponentPropsWithoutRef<typeof RootElement>, "render">;
export interface BillPreviewRootProps extends RootElementProps {
    /** Use this flow instead of creating one — the `flow` a
     *  `useBillPreviewFlow()` call elsewhere returned — so distant parts of a
     *  page share one state. */
    flow?: BillPreviewFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<BillPreviewCopy>;
    /** Shown instead when a part throws while rendering. Defaults to a small
     *  notice with a retry button. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
export interface BillPreviewViewRootProps extends RootElementProps {
    /** The preview to show, as returned by `fs.billing.getBillPreview()`. */
    preview: BillPreviewPayload;
    /** The unit the business's usage is denominated in, usually
     *  `planUsageUnit(plan)`. Defaults to US dollars. */
    usageUnit?: UsageUnit | null;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<BillPreviewCopy>;
}
/** Renders every allowance, each as a `<BillPreview.Allowance>` unless
 *  `children` renders it. Adds no element of its own. */
declare function AllowanceList({ children, }: {
    /** Renders one allowance. Defaults to
     *  `<BillPreview.Allowance allowanceKey={allowance.key} />`. */
    children?: (allowance: BillPreviewAllowance) => ReactNode;
}): ReactNode;
declare const AllowanceElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "allowanceKey"> & {
    allowanceKey: string;
    children?: ReactNode;
} & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        kind: import("./part.js").PartStateValue;
        state: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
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
export declare const BillPreview: {
    Root: import("react").ForwardRefExoticComponent<BillPreviewRootProps & import("react").RefAttributes<HTMLElement>>;
    View: import("react").ForwardRefExoticComponent<BillPreviewViewRootProps & import("react").RefAttributes<HTMLElement>>;
    Head: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DisclosureBadge: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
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
    RecurringFee: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Totals: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    UnratedNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Debt: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Windows: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    UsageNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DebtNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Allowances: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    AllowanceList: typeof AllowanceList;
    Allowance: (props: Omit<ComponentPropsWithoutRef<typeof AllowanceElement>, "allowanceKey"> & {
        /** The `key` of the allowance to render, from `data.allowances`. */
        allowanceKey: string;
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    InvoiceNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
