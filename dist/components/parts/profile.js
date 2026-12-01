"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// Profile.* — who is signed in, as named parts.
//
//   <Profile.Root>            // no children: the default arrangement
//     <Profile.Avatar />
//     <Profile.Name />
//     <Profile.Email />
//     <Profile.Workspace />
//     <Profile.SignOutButton />
//   </Profile.Root>
//
// Every value is the customer's own: their name, address and picture from
// their sign-in, and the workspace they are using. No platform identifier is
// ever shown. A part with nothing to show renders nothing.
import { forwardRef, useCallback, useRef, useState, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { useFsAuth } from "../../react/mounted-context.js";
import { useOrganization } from "../../react/organization-context.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
export const profileParts = defineParts("profile", {
    root: ["signedIn"],
    avatar: ["image"],
    name: [],
    email: [],
    workspace: [],
    signOutButton: ["pending"],
});
export const profileCopy = Object.freeze({
    label: "Your profile",
    signOut: "Sign out",
    avatarFallback: "Your profile picture",
});
const family = createPartFamily({
    displayName: "Profile",
    definition: profileParts,
});
const { part } = family;
/** "Ada Lovelace" → "AL"; an address → its first letter. */
export function profileInitials(user) {
    const name = user?.fullName?.trim();
    if (name) {
        const words = name.split(/\s+/).filter(Boolean);
        const letters = words.length === 1
            ? words[0].slice(0, 1)
            : `${words[0].slice(0, 1)}${words[words.length - 1].slice(0, 1)}`;
        return letters.toUpperCase();
    }
    return (user?.email?.trim().slice(0, 1) ?? "").toUpperCase();
}
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-profile",
    use: (profile, props) => ({
        state: { signedIn: profile.user !== null },
        props: { "aria-label": profile.copy.label },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Avatar, { decorative: true }), _jsxs("div", { className: "fs-profile__identity", children: [_jsx(Name, {}), _jsx(Email, {}), _jsx(Workspace, {})] }), _jsx(SignOutButton, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ copy, ...rest }, ref) {
    const auth = useFsAuth();
    const organization = useOrganization();
    const active = organization.organizations.find((entry) => entry.organizationId === organization.organizationId);
    const [signingOut, setSigningOut] = useState(false);
    // A second click before the first settles must not sign out twice; the
    // state update lands a render later, so the guard is a ref.
    const inFlight = useRef(false);
    const signOut = useCallback(() => {
        if (inFlight.current)
            return;
        inFlight.current = true;
        setSigningOut(true);
        // Once it settles the button comes back: a failed sign-out (or one
        // that left this session signed in) can be tried again, and a failure
        // never surfaces as an unhandled rejection.
        const settle = () => {
            inFlight.current = false;
            setSigningOut(false);
        };
        auth.signOut().then(settle, settle);
    }, [auth]);
    const value = {
        user: auth.user,
        workspace: active?.name?.trim() || null,
        signOut,
        signingOut,
        copy: { ...profileCopy, ...copy },
    };
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Profile", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "Profile.Root";
/** The user's picture, or their initials when they have none. */
const Avatar = part("avatar", {
    tag: "span",
    displayName: "Avatar",
    className: "fs-profile__avatar",
    own: ["decorative"],
    use: ({ user, copy }, props) => {
        if (!user)
            return null;
        // Named by default, so an avatar on its own still says who it is.
        // `decorative` when the name is right beside it, so it isn't read twice.
        const alt = props.decorative
            ? ""
            : user.fullName?.trim() || copy.avatarFallback;
        return {
            state: { image: user.imageUrl !== null },
            props: user.imageUrl ? {} : { "aria-hidden": true },
            children: props.children ??
                (user.imageUrl ? (_jsx("img", { src: user.imageUrl, alt: alt })) : (profileInitials(user))),
        };
    },
});
const Name = part("name", {
    tag: "p",
    displayName: "Name",
    className: "fs-profile__name",
    use: ({ user }, props) => {
        const name = user?.fullName?.trim();
        return name ? { children: props.children ?? name } : null;
    },
});
const Email = part("email", {
    tag: "p",
    displayName: "Email",
    className: "fs-profile__email",
    use: ({ user }, props) => {
        const email = user?.email?.trim();
        return email ? { children: props.children ?? email } : null;
    },
});
/** The workspace the customer is using this product through. */
const Workspace = part("workspace", {
    tag: "p",
    displayName: "Workspace",
    className: "fs-profile__workspace",
    use: ({ workspace }, props) => workspace ? { children: props.children ?? workspace } : null,
});
const SignOutButton = part("signOutButton", {
    tag: "button",
    displayName: "SignOutButton",
    className: "fs-profile__sign-out",
    use: ({ user, signOut, signingOut, copy }, props) => user
        ? {
            state: { pending: signingOut },
            props: {
                onClick: signOut,
                disabled: signingOut,
                "aria-busy": signingOut || undefined,
            },
            children: props.children ?? copy.signOut,
        }
        : null,
});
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
export const Profile = {
    Root,
    Avatar,
    Name,
    Email,
    Workspace,
    SignOutButton,
};
