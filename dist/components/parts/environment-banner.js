"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// EnvironmentBanner.* — which preview environment the site is serving, as
// named parts.
//
//   <EnvironmentBanner.Root>   // no children: the default arrangement
//     <EnvironmentBanner.Name />
//     <EnvironmentBanner.Branch />
//     <EnvironmentBanner.DismissButton />
//   </EnvironmentBanner.Root>
//
// Renders nothing on the production site, and nothing for the rest of the
// browser session once dismissed.
import { forwardRef, useState, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { useBoot } from "../../react/index.js";
import { SafeBoundary } from "../safe.js";
import { refocusAfterRemoval } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
export const environmentBannerParts = defineParts("environment-banner", {
    root: [],
    name: [],
    branch: [],
    dismissButton: [],
});
const DISMISS_KEY = "env-banner-dismissed";
export const environmentBannerCopy = Object.freeze({
    dismiss: "Dismiss environment banner",
});
const family = createPartFamily({ displayName: "EnvironmentBanner", definition: environmentBannerParts });
const { part } = family;
function Icon({ className, path }) {
    return (_jsx("svg", { className: className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true, children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: path }) }));
}
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-environment-banner",
    use: (_banner, props) => ({
        props: { role: "status" },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-environment-banner__inner", children: [_jsx(Name, {}), _jsx(Branch, {})] }), _jsx(DismissButton, {})] })),
    }),
});
function readDismissed() {
    if (typeof window === "undefined")
        return false;
    try {
        return window.sessionStorage.getItem(DISMISS_KEY) === "true";
    }
    catch {
        return false;
    }
}
const RootInner = forwardRef(function RootInner({ copy, ...rest }, ref) {
    const boot = useBoot();
    const [dismissed, setDismissed] = useState(readDismissed);
    const environment = boot.environment;
    if (!environment || dismissed)
        return null;
    const dismiss = () => {
        setDismissed(true);
        try {
            window.sessionStorage.setItem(DISMISS_KEY, "true");
        }
        catch {
            // The in-memory dismissal still applies for this render.
        }
    };
    return (_jsx(family.Provider, { value: {
            name: environment.name,
            branch: environment.branch ?? null,
            dismiss,
            copy: { ...environmentBannerCopy, ...copy },
        }, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Environment banner", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "EnvironmentBanner.Root";
/** The environment's name, with a flask icon. */
const Name = part("name", {
    tag: "span",
    displayName: "Name",
    className: "fs-environment-banner__name",
    use: ({ name }, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Icon, { className: "fs-environment-banner__icon", path: "M9.75 3.75h4.5m-3.75 0v5.1l-5.1 8.83A1.75 1.75 0 0 0 6.92 20.25h10.16a1.75 1.75 0 0 0 1.52-2.57l-5.1-8.83v-5.1" }), _jsx("span", { children: name })] })),
    }),
});
/** The branch the environment builds from, when it has one. */
const Branch = part("branch", {
    tag: "span",
    displayName: "Branch",
    className: "fs-environment-banner__branch",
    use: ({ branch }, props) => branch
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Icon, { className: "fs-environment-banner__branch-icon", path: "M6 3v12m0-8h7.5a3 3 0 0 1 3 3v11m-3-3 3 3 3-3" }), branch] })),
        }
        : null,
});
/** Hides the banner for the rest of the browser session. */
const DismissButton = part("dismissButton", {
    tag: "button",
    displayName: "DismissButton",
    className: "fs-environment-banner__dismiss",
    use: ({ dismiss, copy }, props) => ({
        props: {
            onClick: (event) => {
                refocusAfterRemoval(event.currentTarget);
                dismiss();
            },
            "aria-label": copy.dismiss,
        },
        children: props.children ?? _jsx(Icon, { path: "M6 6l12 12M18 6 6 18" }),
    }),
});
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
export const EnvironmentBanner = { Root, Name, Branch, DismissButton };
