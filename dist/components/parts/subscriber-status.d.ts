import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import { type SubscriberStatusPresentation } from "../../format/subscriber-lifecycle.js";
export declare const subscriberStatusParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["tone"];
    readonly plan: readonly [];
    readonly status: readonly ["tone"];
    readonly detail: readonly [];
    readonly notice: readonly [];
    readonly promo: readonly [];
}>;
/** How a status reads: `ok` active, `info` trialing, `warn` ending, `muted`
 *  anything else. */
export type SubscriberStatusTone = "ok" | "info" | "warn" | "muted";
export declare function subscriberStatusTone(presentation: SubscriberStatusPresentation): SubscriberStatusTone;
/**
 * Where the signed-in customer's subscription stands, as the parts show it;
 * `null` while it loads, when it cannot be loaded, or with no subscriber. For
 * deciding what to arrange around the parts (or rendering your own).
 */
export declare function useSubscriberStatusPresentation(): SubscriberStatusPresentation | null;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        tone: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface SubscriberStatusRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Shown while the subscription loads. Defaults to a skeleton; `null`
     *  shows nothing. */
    loading?: ReactNode;
    /** Shown instead when the subscription cannot be loaded. Defaults to the
     *  error; `null` shows nothing (when another part of the page says it). */
    failed?: ReactNode;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The signed-in customer's plan and subscription status as parts you arrange
 * yourself. `<SubscriberStatus.Root />` with no children shows the plan, its
 * status and what that status means. Every part takes `className`, DOM props,
 * a ref and `render`, and carries its `data-slot`; `Status` carries
 * `data-tone` (`ok`, `info`, `warn`, `muted`) for styling.
 *
 * @category Billing
 * @example Plan and status in a header
 * ```tsx
 * import { SubscriberStatus } from "@farthershore/farthershore-js/components";
 *
 * export function PlanBadge() {
 *   return (
 *     <SubscriberStatus.Root className="plan-badge">
 *       <SubscriberStatus.Plan />
 *       <SubscriberStatus.Status />
 *     </SubscriberStatus.Root>
 *   );
 * }
 * ```
 */
export declare const SubscriberStatus: {
    Root: import("react").ForwardRefExoticComponent<SubscriberStatusRootProps & import("react").RefAttributes<HTMLElement>>;
    Plan: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "form" | "children"> & {
        form?: "name" | "label";
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Status: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Detail: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Notice: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Promo: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
