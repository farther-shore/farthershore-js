import { type ComponentPropsWithoutRef, type ReactNode } from "react";
export declare const trialParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["daysLeft", "endsToday"];
    readonly countdown: readonly [];
    readonly upgradeButton: readonly [];
}>;
/** Every string the trial shows. */
export interface TrialCopy {
    endsToday: string;
    /** The countdown for more than one day left. */
    daysLeft: (days: number) => string;
    upgrade: string;
}
export declare const trialCopy: TrialCopy;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        daysLeft: import("./part.js").PartStateValue;
        endsToday: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface TrialRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<TrialCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The customer's free trial as parts you arrange yourself. `<Trial.Root />`
 * with no children shows the countdown; add `Trial.UpgradeButton` for a call
 * to action. The root carries `data-days-left` and `data-ends-today`.
 *
 * @category Billing
 * @example A trial bar with a link to plans
 * ```tsx
 * import { Trial } from "@farthershore/farthershore-js/components";
 *
 * export function TrialBar() {
 *   return (
 *     <Trial.Root className="trial-bar">
 *       <Trial.Countdown />
 *       <Trial.UpgradeButton render={<a href="/plans" />}>See plans</Trial.UpgradeButton>
 *     </Trial.Root>
 *   );
 * }
 * ```
 */
export declare const Trial: {
    Root: import("react").ForwardRefExoticComponent<TrialRootProps & import("react").RefAttributes<HTMLElement>>;
    Countdown: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    UpgradeButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
