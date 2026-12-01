import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import type { FsAuthUser } from "../../types.js";
export declare const profileParts: import("../../flows/index.js").PartsDefinition<{
    readonly root: readonly ["signedIn"];
    readonly avatar: readonly ["image"];
    readonly name: readonly [];
    readonly email: readonly [];
    readonly workspace: readonly [];
    readonly signOutButton: readonly ["pending"];
}>;
/** Every string the profile shows. */
export interface ProfileCopy {
    /** The accessible name of the section. */
    label: string;
    signOut: string;
    /** The picture's alternative text when the user has no name. */
    avatarFallback: string;
}
export declare const profileCopy: ProfileCopy;
/** "Ada Lovelace" → "AL"; an address → its first letter. */
export declare function profileInitials(user: FsAuthUser | null): string;
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        signedIn: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface ProfileRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<ProfileCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The signed-in customer as parts you arrange yourself: picture, name,
 * address, workspace and sign-out. `<Profile.Root />` with no children renders
 * them all; each part renders nothing when it has nothing to show. Every part
 * takes `className`, DOM props, a ref and `render`, and carries its
 * `data-slot`.
 *
 * @category Account
 * @example A profile header
 * ```tsx
 * import { Profile } from "@farthershore/farthershore-js/components";
 *
 * export function ProfileHeader() {
 *   return (
 *     <Profile.Root className="profile">
 *       <Profile.Avatar />
 *       <div>
 *         <Profile.Name />
 *         <Profile.Email />
 *       </div>
 *       <Profile.SignOutButton>Log out</Profile.SignOutButton>
 *     </Profile.Root>
 *   );
 * }
 * ```
 */
export declare const Profile: {
    Root: import("react").ForwardRefExoticComponent<ProfileRootProps & import("react").RefAttributes<HTMLElement>>;
    Avatar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children" | "decorative"> & {
        decorative?: boolean;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            image: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Name: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Email: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Workspace: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SignOutButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
