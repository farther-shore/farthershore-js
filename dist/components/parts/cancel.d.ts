import { type ReactNode } from "react";
import { type CancelCopy, type CancelFlow } from "../../flows/cancel.js";
import { type CancelFlowState } from "../../react/use-cancel-flow.js";
import { type PartStateValue } from "./part.js";
interface DialogScope {
    titleId: string;
    /** How many `Cancel.Consequence` parts are mounted, and whether the first
     *  commit happened (before it, `seen` answers). */
    consequences: number;
    committed: boolean;
    seen: {
        current: boolean;
    };
    mountConsequence(): () => void;
}
/** What every `Cancel` part reads. */
export type CancelPartsState = CancelFlowState & {
    dialog: DialogScope;
};
export interface CancelRootProps {
    /** Use this flow instead of creating one — the `flow` a `useCancelFlow()`
     *  call returned. */
    flow?: CancelFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<CancelCopy>;
    /** Called after a cancellation succeeds. Use it to refresh any
     *  subscription data you show elsewhere. */
    onCancelled?: () => void;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
    children?: ReactNode;
}
/**
 * The top of a cancel arrangement. It runs the cancel flow over the page's
 * subscription read and provides it to every part below, behind a contained
 * error notice. It renders no element of its own, and nothing at all when
 * there is no subscription the customer can cancel.
 */
declare function Root({ crashed, ...rest }: CancelRootProps): import("react").JSX.Element;
declare namespace Root {
    var displayName: string;
}
type ConfirmOwn = {
    /**
     * `"shown-elsewhere"` says you present what cancelling does your own way,
     * so the button does not add it. Leave it out and the button shows
     * `Cancel.Consequence` itself whenever none is mounted.
     */
    consequence?: "shown-elsewhere";
};
/**
 * Cancelling the subscription as parts you arrange yourself. Every part
 * takes `className`, DOM props, a ref and `render` to swap its element, and
 * carries `data-slot="cancel-<part>"` plus its state as `data-*` attributes.
 * `<CancelSubscription>` is the default arrangement.
 *
 * @category Billing
 * @example A cancel link in your own danger zone
 * ```tsx
 * import { Cancel } from "@farthershore/farthershore-js/components";
 *
 * export function DangerZone() {
 *   return (
 *     <Cancel.Root>
 *       <Cancel.Trigger className="danger-link">End my plan</Cancel.Trigger>
 *       <Cancel.Overlay>
 *         <Cancel.Dialog className="my-dialog">
 *           <Cancel.Title />
 *           <Cancel.ActionError />
 *           <Cancel.Result />
 *           <Cancel.KeepButton />
 *           <Cancel.ConfirmButton />
 *         </Cancel.Dialog>
 *       </Cancel.Overlay>
 *     </Cancel.Root>
 *   );
 * }
 * ```
 */
export declare const Cancel: {
    Root: typeof Root;
    Trigger: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Overlay: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Dialog: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Consequence: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActionError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Result: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    KeepButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ConfirmButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "consequence"> & ConfirmOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
