import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type EmailPreferenceCategory, type EmailPreferencesCopy, type EmailPreferencesFlow } from "../../flows/email-preferences.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        access: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface EmailPreferencesRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Use this flow instead of creating one. */
    flow?: EmailPreferencesFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<EmailPreferencesCopy>;
    /** Shown while the preferences load. Defaults to a skeleton. */
    loading?: ReactNode;
    /** Shown when they could not be loaded, given the message. */
    loadError?: (message: string) => ReactNode;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
type CategoriesOwn = {
    /** Render one category yourself. Defaults to `<Category>`. */
    children?: (category: EmailPreferenceCategory) => ReactNode;
};
declare const CategoriesElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type CategoryOwn = {
    /** The notification category, such as `billing`. */
    category: string;
};
type ToggleOwn = {
    /** The category this switch mutes. Omit for the switch for all email. */
    category?: string;
};
export declare const EmailPreferences: {
    Root: import("react").ForwardRefExoticComponent<EmailPreferencesRootProps & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Master: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            enabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Categories: (props: Omit<ComponentPropsWithoutRef<typeof CategoriesElement>, "children"> & CategoriesOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    Category: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "category"> & CategoryOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            enabled: import("./part.js").PartStateValue;
            category: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Toggle: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "category"> & ToggleOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
            checked: import("./part.js").PartStateValue;
            category: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
