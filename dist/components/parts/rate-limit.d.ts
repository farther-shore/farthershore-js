import { type ComponentPropsWithoutRef, type ReactNode } from "react";
export declare const rateLimitParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["low"];
    readonly title: readonly [];
    readonly remaining: readonly ["low"];
    readonly empty: readonly [];
    readonly warning: readonly [];
    readonly rules: readonly [];
    readonly rule: readonly [];
}>;
/** Every string the rate-limit parts show. */
export interface RateLimitCopy {
    title: string;
    remainingLabel: string;
    /** "1,204 · resets in 3m"; `reset` is null when no reset time is known. */
    remaining: (remaining: number, reset: string | null) => string;
    /** Shown until the first API call reports the budget. */
    empty: string;
    warning: (reset: string | null) => string;
    ruleLabel: string;
}
export declare const rateLimitCopy: RateLimitCopy;
/** Below this many requests remaining, warn the customer. */
export declare const RATE_LIMIT_WARN_BELOW = 10;
/** "45s", "3m", "2h"; "now" once past. */
export declare function formatRateLimitReset(resetAt: Date | null, nowMs?: number): string | null;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        low: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface RateLimitRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Warn when remaining requests drop to or below this. Defaults to 10. */
    warnBelow?: number;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<RateLimitCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The customer's API rate-limit budget as parts you arrange yourself:
 * requests remaining and when the window resets, a warning near the limit,
 * and the rate limits their plan declares. `<RateLimit.Root />` with no
 * children renders them all; each part renders nothing when it has nothing to
 * show. Every part takes `className`, DOM props, a ref and `render`, and
 * carries its `data-slot`.
 *
 * @category Usage
 * @example The budget alone
 * ```tsx
 * import { RateLimit } from "@farthershore/farthershore-js/components";
 *
 * export function Budget() {
 *   return (
 *     <RateLimit.Root warnBelow={25}>
 *       <RateLimit.Remaining />
 *       <RateLimit.Warning />
 *     </RateLimit.Root>
 *   );
 * }
 * ```
 */
export declare const RateLimit: {
    Root: import("react").ForwardRefExoticComponent<RateLimitRootProps & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Remaining: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            low: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Empty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Warning: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Rules: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLUListElement>, HTMLUListElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Rule: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LiHTMLAttributes<HTMLLIElement>, HTMLLIElement>, "ref">, "children" | "index"> & {
        index: number;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
