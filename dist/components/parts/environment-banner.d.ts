import { type ComponentPropsWithoutRef, type ReactNode } from "react";
export declare const environmentBannerParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly [];
    readonly name: readonly [];
    readonly branch: readonly [];
    readonly dismissButton: readonly [];
}>;
/** Every string the banner shows. */
export interface EnvironmentBannerCopy {
    dismiss: string;
}
export declare const environmentBannerCopy: EnvironmentBannerCopy;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface EnvironmentBannerRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<EnvironmentBannerCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * Which preview environment the site is serving, as parts you arrange
 * yourself. `<EnvironmentBanner.Root />` with no children shows the
 * environment's name, its branch and a dismiss button. Renders nothing on the
 * production site.
 *
 * @category Chrome
 * @example A name-only environment tag
 * ```tsx
 * import { EnvironmentBanner } from "@farthershore/farthershore-js/components";
 *
 * export function EnvTag() {
 *   return (
 *     <EnvironmentBanner.Root className="env-tag">
 *       <EnvironmentBanner.Name />
 *     </EnvironmentBanner.Root>
 *   );
 * }
 * ```
 */
export declare const EnvironmentBanner: {
    Root: import("react").ForwardRefExoticComponent<EnvironmentBannerRootProps & import("react").RefAttributes<HTMLElement>>;
    Name: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Branch: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DismissButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
