import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type AccessRequestsInboxCopy, type AccessRequestsInboxFlow, type PendingAccessRequest } from "../../flows/access-requests-inbox.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        access: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface AccessRequestsRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Use this flow instead of creating one. */
    flow?: AccessRequestsInboxFlow;
    /** Whether the viewer may approve or deny requests. When `false` the
     *  inbox renders nothing. @default false */
    canManage?: boolean;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<AccessRequestsInboxCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/** Props of {@link AccessRequests.List}. */
type ListOwn = {
    /** Renders one request. Defaults to `<AccessRequests.Request requestId={request.id} />`. */
    children?: (request: PendingAccessRequest) => ReactNode;
};
declare const ListElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLUListElement>, HTMLUListElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
/**
 * The access-requests inbox as parts you arrange yourself. Put any of them
 * under `AccessRequests.Root`; leave one out and that piece is simply
 * absent. Every part takes `className`, DOM props, a ref and `render`, and
 * always carries `data-slot="access-requests-<part>"` plus its state as
 * `data-*`.
 *
 * Inside a read-only gate the buttons are disabled, exactly as in
 * `<FsAccessRequestsInbox>`, which is itself an arrangement of these parts.
 *
 * @category Access
 * @example Approve only
 * ```tsx
 * import { AccessRequests } from "@farthershore/farthershore-js/components";
 *
 * export function ApproveRequests() {
 *   return (
 *     <AccessRequests.Root canManage>
 *       <AccessRequests.Header />
 *       <AccessRequests.Empty />
 *       <AccessRequests.List>
 *         {(request) => (
 *           <AccessRequests.Request requestId={request.id}>
 *             <AccessRequests.RequestSummary />
 *             <AccessRequests.ApproveButton />
 *           </AccessRequests.Request>
 *         )}
 *       </AccessRequests.List>
 *     </AccessRequests.Root>
 *   );
 * }
 * ```
 */
export declare const AccessRequests: {
    Root: import("react").ForwardRefExoticComponent<AccessRequestsRootProps & import("react").RefAttributes<HTMLElement>>;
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
    ActionError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Empty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    List: (props: Omit<ComponentPropsWithoutRef<typeof ListElement>, "children"> & ListOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    Request: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LiHTMLAttributes<HTMLLIElement>, HTMLLIElement>, "ref">, "requestId" | "children"> & {
        requestId: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RequestSummary: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RequestActions: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ApproveButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DenyButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
            disabled: import("./part.js").PartStateValue;
            destructive: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
