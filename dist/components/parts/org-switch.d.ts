import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import type { SubscriptionContext } from "../../types.js";
export declare const orgSwitchParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["open", "collapsed"];
    readonly trigger: readonly ["open"];
    readonly chevron: readonly ["open"];
    readonly menu: readonly [];
    readonly options: readonly [];
    readonly option: readonly ["active"];
    readonly avatar: readonly ["active"];
    readonly name: readonly [];
    readonly detail: readonly [];
    readonly check: readonly [];
}>;
/** Every string the switcher shows. */
export interface OrgSwitchCopy {
    /** Over the current organization's name on the trigger. */
    eyebrow: string;
    /** Over the list of organizations. */
    menuHeading: string;
    /** The listbox's accessible name. */
    listLabel: string;
    /** The trigger's accessible name. */
    triggerLabel: (name: string) => string;
    /** An organization with no name. */
    unnamed: string;
    personal: string;
    team: string;
}
export declare const orgSwitchCopy: OrgSwitchCopy;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        open: import("./part.js").PartStateValue;
        collapsed: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface OrgSwitchRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render" | "onSelect"> {
    /** The organizations to choose from. Defaults to the ones the signed-in
     *  customer belongs to. */
    organizations?: readonly SubscriptionContext[];
    /** The organization shown as current. Defaults to the one the portal is
     *  using. */
    selectedOrganizationId?: string | null;
    /** A compact trigger for a collapsed sidebar; the menu opens to the side. */
    collapsed?: boolean;
    /** Handle the switch yourself (saving the choice and refreshing data). */
    onSelect?: (organizationId: string) => void;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<OrgSwitchCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * Switching between the organizations a customer belongs to, as parts you
 * arrange yourself. `<OrgSwitch.Root />` with no children renders a trigger
 * and a menu with one option per organization; it renders nothing for a
 * customer in one organization. Every part takes `className`, DOM props, a
 * ref and `render`, and carries its `data-slot`.
 *
 * @category Team
 * @example A switcher showing only names
 * ```tsx
 * import { OrgSwitch } from "@farthershore/farthershore-js/components";
 *
 * export function Workspaces() {
 *   return (
 *     <OrgSwitch.Root className="workspaces">
 *       <OrgSwitch.Trigger>
 *         <OrgSwitch.Name />
 *       </OrgSwitch.Trigger>
 *       <OrgSwitch.Menu>
 *         <OrgSwitch.Options />
 *       </OrgSwitch.Menu>
 *     </OrgSwitch.Root>
 *   );
 * }
 * ```
 */
export declare const OrgSwitch: {
    Root: import("react").ForwardRefExoticComponent<OrgSwitchRootProps & import("react").RefAttributes<HTMLElement>>;
    Trigger: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            open: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Chevron: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            open: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Menu: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Options: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Option: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "organizationId" | "children"> & {
        organizationId: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            active: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Avatar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            active: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Name: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Detail: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Check: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
