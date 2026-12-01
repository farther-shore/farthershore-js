import type { ComponentPropsWithoutRef, ReactNode } from "react";
type CancelEntryOwn = {
    /** Called after a cancellation succeeds. */
    onCancelled?: () => void;
    /** Appended to the cancel button. */
    buttonClassName?: string;
};
declare const CancelEntryElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | keyof CancelEntryOwn> & CancelEntryOwn & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface CancelEntryProps extends Omit<ComponentPropsWithoutRef<typeof CancelEntryElement>, "render"> {
    children?: ReactNode;
}
/**
 * The way to cancel a subscription, whenever the customer has one to cancel
 * (nothing otherwise, including while a cancellation is already scheduled).
 * It renders your children first, then the existing cancel control
 * (`<CancelSubscription>`), so the control is never dropped.
 */
declare function CancelEntry(props: CancelEntryProps): import("react").JSX.Element;
declare namespace CancelEntry {
    var displayName: string;
}
/**
 * The account entry points as parts you arrange yourself. `DataExport`,
 * `Erasure` and `EmailPreferences` are part families (`.Root` with no
 * children renders the default); `CancelEntry` is one part. Every part takes
 * `className`, DOM props, a ref and `render`, and always carries its
 * `data-slot`.
 *
 * @category Account
 * @example Account page
 * ```tsx
 * import { Account } from "@farthershore/farthershore-js/components";
 *
 * export function AccountPage() {
 *   return (
 *     <main>
 *       <Account.DataExport.Root />
 *       <Account.Erasure.Root onCompleted={() => window.location.assign("/data-erased")} />
 *       <Account.CancelEntry>
 *         <h2>Cancel your subscription</h2>
 *       </Account.CancelEntry>
 *     </main>
 *   );
 * }
 * ```
 */
export declare const Account: {
    DataExport: {
        Root: import("react").ForwardRefExoticComponent<import("./data-export.js").DataExportRootProps & import("react").RefAttributes<HTMLElement>>;
        Button: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                pending: import("./part.js").PartStateValue;
                disabled: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Status: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
    };
    Erasure: {
        Root: import("react").ForwardRefExoticComponent<import("./data-erasure.js").DataErasureRootProps & import("react").RefAttributes<HTMLElement>>;
        Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Description: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Status: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                status: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ReadError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Refusal: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Attention: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        EraseButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "scope" | "children"> & {
            scope?: import("../../flows/data-erasure.js").DataErasureScope;
        } & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                scope: import("./part.js").PartStateValue;
                confirm: import("./part.js").PartStateValue;
                disabled: import("./part.js").PartStateValue;
                destructive: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Confirm: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                scope: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmDialog: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmTitle: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmHelp: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmLabel: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LabelHTMLAttributes<HTMLLabelElement>, HTMLLabelElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmInput: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                invalid: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        CancelButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                disabled: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        ConfirmButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                disabled: import("./part.js").PartStateValue;
                destructive: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
    };
    EmailPreferences: {
        Root: import("react").ForwardRefExoticComponent<import("./email-preferences.js").EmailPreferencesRootProps & import("react").RefAttributes<HTMLElement>>;
        Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                code: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Master: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                enabled: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Categories: (props: Omit<ComponentPropsWithoutRef<import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{}> | undefined;
        } & import("react").RefAttributes<HTMLElement>>>, "children"> & {
            children?: (category: import("../../flows/email-preferences.js").EmailPreferenceCategory) => ReactNode;
        } & {
            ref?: import("react").Ref<HTMLElement>;
        }) => ReactNode;
        Category: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "category"> & {
            category: string;
        } & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                enabled: import("./part.js").PartStateValue;
                category: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
        Toggle: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "category"> & {
            category?: string;
        } & {
            children?: ReactNode;
            render?: import("./part.js").PartRender<{
                disabled: import("./part.js").PartStateValue;
                checked: import("./part.js").PartStateValue;
                category: import("./part.js").PartStateValue;
            }> | undefined;
        } & import("react").RefAttributes<HTMLElement>>;
    };
    CancelEntry: typeof CancelEntry;
};
export {};
