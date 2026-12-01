import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type OwnAccessRequest, type RequestAccessCopy, type RequestAccessFlow } from "../../flows/request-access.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        access: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface RequestAccessRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Use this flow instead of creating one. */
    flow?: RequestAccessFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<RequestAccessCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/** Props of {@link RequestAccess.MyRequests}. */
type MyRequestsOwn = {
    /** Renders one request. Defaults to `<RequestAccess.MyRequest requestId={request.id} />`. */
    children?: (request: OwnAccessRequest) => ReactNode;
};
declare const MyRequestsElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLUListElement>, HTMLUListElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
/**
 * The request-access form as parts you arrange yourself. Put any of them
 * under `RequestAccess.Root`; leave one out and that piece is simply absent.
 * Every part takes `className`, DOM props, a ref and `render`, and always
 * carries `data-slot="request-access-<part>"` plus its state as `data-*`.
 *
 * Inside a read-only gate the form is disabled, exactly as in
 * `<FsRequestAccess>`, which is itself an arrangement of these parts.
 *
 * @category Access
 * @example The form without the list of past requests
 * ```tsx
 * import { RequestAccess } from "@farthershore/farthershore-js/components";
 *
 * export function AskForAccess() {
 *   return (
 *     <RequestAccess.Root>
 *       <RequestAccess.LoadError />
 *       <RequestAccess.ActionError />
 *       <RequestAccess.Form />
 *     </RequestAccess.Root>
 *   );
 * }
 * ```
 */
export declare const RequestAccess: {
    Root: import("react").ForwardRefExoticComponent<RequestAccessRootProps & import("react").RefAttributes<HTMLElement>>;
    LoadError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Header: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Description: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActionError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Form: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    PermissionField: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    NoteField: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SubmitButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MyRequests: (props: Omit<ComponentPropsWithoutRef<typeof MyRequestsElement>, "children"> & MyRequestsOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    MyRequest: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LiHTMLAttributes<HTMLLIElement>, HTMLLIElement>, "ref">, "requestId" | "children"> & {
        requestId: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
