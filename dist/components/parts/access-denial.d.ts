import { type ComponentPropsWithoutRef, type ReactNode } from "react";
export declare const accessDenialParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["page", "request"];
    readonly title: readonly [];
    readonly body: readonly [];
    readonly permission: readonly [];
    readonly denied: readonly [];
    readonly actions: readonly [];
    readonly requestButton: readonly ["pending"];
    readonly sent: readonly [];
    readonly error: readonly [];
}>;
/** Every string the denial shows. */
export interface AccessDenialCopy {
    title: string;
    /** Before and after the permission's name in the body. */
    bodyBefore: string;
    bodyAfter: string;
    /** The body when the missing permission is unknown. */
    bodyUnknown: string;
    request: string;
    requesting: string;
    sent: string;
    /** The last request was denied, and the button that asks again. */
    denied: string;
    askAgain: string;
    error: string;
}
export declare const accessDenialCopy: AccessDenialCopy;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children" | "variant"> & {
    variant?: "page" | "inline";
    children?: ReactNode;
} & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        page: import("./part.js").PartStateValue;
        request: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface AccessDenialRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** The missing permission, named for the member (e.g. `audit_log:read`).
     *  Omit when unknown (a bare 403). */
    requiredPermission?: string;
    /** `page` for a route-level deny, `inline` for an embedded section.
     *  @default "page" */
    variant?: "page" | "inline";
    /** Offer a request-access button. Resolve to show the confirmation;
     *  reject to show a retryable error. */
    onRequestAccess?: () => Promise<void> | void;
    /** A request for this permission is already open: show the confirmation
     *  instead of the button. */
    requested?: boolean;
    /** The last request for this permission was denied: say so, and let the
     *  button ask again. */
    denied?: boolean;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<AccessDenialCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * Telling a signed-in member their role lacks a permission, as parts you
 * arrange yourself: a title, what is missing and who can grant it, and an
 * optional request-access button with its confirmation and error.
 * `<AccessDenial.Root />` with no children renders them all. Every part takes
 * `className`, DOM props, a ref and `render`, and carries its `data-slot`.
 *
 * @category Access
 * @example A short inline denial
 * ```tsx
 * import { AccessDenial } from "@farthershore/farthershore-js/components";
 *
 * export function ReportsDenied() {
 *   return (
 *     <AccessDenial.Root variant="inline" requiredPermission="reports:read">
 *       <AccessDenial.Body />
 *     </AccessDenial.Root>
 *   );
 * }
 * ```
 */
export declare const AccessDenial: {
    Root: import("react").ForwardRefExoticComponent<AccessDenialRootProps & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Body: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Permission: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Denied: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Actions: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RequestButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Sent: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
