import { type ComponentPropsWithoutRef, type ReactNode } from "react";
export declare const resourceLimitsParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["loading"];
    readonly title: readonly [];
    readonly loading: readonly [];
    readonly error: readonly [];
    readonly list: readonly [];
    readonly row: readonly ["status"];
    readonly label: readonly [];
    readonly value: readonly [];
    readonly bar: readonly ["status"];
}>;
/** Every string the resource-limit parts show. */
export interface ResourceLimitsCopy {
    title: string;
    value: (current: number, limit: number) => string;
    barLabel: (label: string, current: number, limit: number) => string;
    error: string;
}
export declare const resourceLimitsCopy: ResourceLimitsCopy;
/** How full a resource is: `ok`, `warning` near its cap, `error` at it. */
export type ResourceLimitStatus = "ok" | "warning" | "error";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        loading: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface ResourceLimitsRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<ResourceLimitsCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * "N of M used" for each resource the customer's plan caps, as parts you
 * arrange yourself. `<ResourceLimits.Root />` with no children renders a
 * titled card with one row per resource; it renders nothing when the plan
 * caps none. Every part takes `className`, DOM props, a ref and `render`, and
 * carries its `data-slot`; `Row` and `Bar` carry `data-status`.
 *
 * @category Usage
 * @example Values only
 * ```tsx
 * import { ResourceLimits } from "@farthershore/farthershore-js/components";
 *
 * export function Limits() {
 *   return (
 *     <ResourceLimits.Root>
 *       <ResourceLimits.List />
 *     </ResourceLimits.Root>
 *   );
 * }
 * ```
 */
export declare const ResourceLimits: {
    Root: import("react").ForwardRefExoticComponent<ResourceLimitsRootProps & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Loading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    List: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Row: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "resourceKey"> & {
        resourceKey: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Label: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Value: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Bar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
