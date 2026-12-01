"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// OrgSwitch.* — switching between the organizations a customer belongs to,
// as named parts.
//
//   <OrgSwitch.Root>              // no children: trigger and menu
//     <OrgSwitch.Trigger />       // the current organization; opens the menu
//     <OrgSwitch.Menu>            // shown while open
//       <OrgSwitch.Options />     // one Option button per organization
//     </OrgSwitch.Menu>
//   </OrgSwitch.Root>
//
// Avatar, Name, Detail and Check show the organization of the Option they sit
// in, or the current one outside an Option. Renders nothing for a customer in
// a single organization.
//
// With no props, picking an organization switches the portal to it (the
// choice is remembered and every data view reloads). Pass `organizations`,
// `selectedOrganizationId` and `onSelect` to own the selection.
//
// a11y: a disclosure. The trigger says whether the menu is open
// (aria-expanded); the menu is a named group of plain buttons in Tab order,
// the current organization marked aria-current. Escape and a pointer down
// outside close it, and closing from inside puts focus back on the trigger.
import { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { useOrganization } from "../../react/organization-context.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily, mergeRefs } from "./part.js";
export const orgSwitchParts = defineParts("org-switch", {
    root: ["open", "collapsed"],
    trigger: ["open"],
    chevron: ["open"],
    menu: [],
    options: [],
    option: ["active"],
    avatar: ["active"],
    name: [],
    detail: [],
    check: [],
});
export const orgSwitchCopy = Object.freeze({
    eyebrow: "Organization",
    menuHeading: "Organizations",
    listLabel: "Portal organization",
    triggerLabel: (name) => `Organization: ${name}`,
    unnamed: "Organization",
    personal: "Personal",
    team: "Team",
});
const family = createPartFamily({
    displayName: "OrgSwitch",
    definition: orgSwitchParts,
});
const { part } = family;
/** The organization of the surrounding `<OrgSwitch.Option>`, if any. */
const OptionContext = createContext(null);
function useShown(state) {
    const option = useContext(OptionContext);
    const organization = option ?? state.active;
    return {
        organization,
        inOption: option !== null,
        active: organization.organizationId === state.active.organizationId,
    };
}
function organizationName(organization, copy) {
    return organization.name?.trim() || copy.unnamed;
}
/** "Team · admin": whose organization it is and the customer's role in it. */
function organizationDetail(organization, copy) {
    const owner = organization["ownerType"] === "personal_organization"
        ? copy.personal
        : copy.team;
    const role = organization["role"];
    return typeof role === "string" && role ? `${owner} · ${role}` : owner;
}
function Svg({ d }) {
    return (_jsx("svg", { fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.6, stroke: "currentColor", "aria-hidden": true, children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: d }) }));
}
const BUILDING = "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21";
const CHECK = "M4.5 12.75l6 6 9-13.5";
const CHEVRON = "M19.5 8.25l-7.5 7.5-7.5-7.5";
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-org-switch",
    use: ({ open, collapsed }, props) => ({
        state: { open, collapsed },
        className: collapsed ? "fs-org-switch--collapsed" : undefined,
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Trigger, {}), _jsx(Menu, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ organizations, selectedOrganizationId, collapsed = false, onSelect, copy, ...rest }, ref) {
    const org = useOrganization();
    const node = useRef(null);
    const [open, setOpen] = useState(false);
    const setNode = useMemo(() => mergeRefs([node, ref]), [ref]);
    // Closing from inside the menu (Escape, picking an option) unmounts the
    // focused option; hand focus back to the trigger instead of the page.
    const closeFromInside = () => {
        const root = node.current;
        if (root?.contains(document.activeElement))
            root
                .querySelector('[data-slot="org-switch-trigger"]')
                ?.focus();
        setOpen(false);
    };
    useEffect(() => {
        if (!open)
            return;
        const onPointerDown = (event) => {
            if (!node.current?.contains(event.target))
                setOpen(false);
        };
        const onKeyDown = (event) => {
            if (event.key === "Escape")
                closeFromInside();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);
    const list = organizations ?? org.organizations;
    // Nothing to switch between: no control at all.
    if (list.length <= 1)
        return null;
    const selectedId = selectedOrganizationId !== undefined
        ? selectedOrganizationId
        : org.organizationId;
    const active = list.find((entry) => entry.organizationId === selectedId) ??
        list.find((entry) => entry.isDefault) ??
        list[0];
    const value = {
        organizations: list,
        active,
        open,
        collapsed,
        toggle: () => setOpen((current) => !current),
        select: (organizationId) => {
            closeFromInside();
            if (onSelect)
                onSelect(organizationId);
            else
                org.setOrganization(organizationId);
        },
        copy: { ...orgSwitchCopy, ...copy },
    };
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: setNode, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Organizations", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "OrgSwitch.Root";
/** The current organization; opens and closes the menu. */
const Trigger = part("trigger", {
    tag: "button",
    displayName: "Trigger",
    className: "fs-org-switch__trigger",
    use: (state, props) => ({
        state: { open: state.open },
        className: state.collapsed
            ? "fs-org-switch__trigger--collapsed"
            : undefined,
        props: {
            "aria-expanded": state.open,
            "aria-label": state.copy.triggerLabel(organizationName(state.active, state.copy)),
            onClick: state.toggle,
        },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "fs-org-switch__lead", children: [_jsx(Avatar, {}), state.collapsed ? null : (_jsxs("span", { className: "fs-org-switch__text", children: [_jsx("span", { className: "fs-org-switch__eyebrow", children: state.copy.eyebrow }), _jsx(Name, {})] }))] }), state.collapsed ? null : _jsx(Chevron, {})] })),
    }),
});
/** The trigger's open/closed arrow. */
const Chevron = part("chevron", {
    tag: "span",
    displayName: "Chevron",
    className: "fs-org-switch__chev",
    use: ({ open }, props) => ({
        state: { open },
        className: open ? "fs-org-switch__chev--open" : undefined,
        props: { "aria-hidden": true },
        children: props.children ?? _jsx(Svg, { d: CHEVRON }),
    }),
});
/** The open menu. Renders nothing while closed. */
const Menu = part("menu", {
    tag: "div",
    displayName: "Menu",
    className: "fs-org-switch__pop",
    use: ({ open, collapsed, copy }, props) => open
        ? {
            className: collapsed ? "fs-org-switch__pop--side" : undefined,
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "fs-org-switch__popeyebrow", children: copy.menuHeading }), _jsx(Options, {})] })),
        }
        : null,
});
/** The organizations, as a named group of buttons; with no children, one
 *  Option per organization. */
const Options = part("options", {
    tag: "div",
    displayName: "Options",
    className: "fs-org-switch__options",
    use: ({ organizations, copy }, props) => ({
        props: { role: "group", "aria-label": copy.listLabel },
        children: props.children ??
            organizations.map((organization) => (_jsx(Option, { organizationId: organization.organizationId }, organization.organizationId))),
    }),
});
/** One organization to pick. Avatar, Name, Detail and Check inside it show
 *  this organization. */
const Option = part("option", {
    tag: "button",
    displayName: "Option",
    className: "fs-org-switch__option",
    own: ["organizationId"],
    use: (state, props) => {
        const organization = state.organizations.find((entry) => entry.organizationId === props.organizationId);
        if (!organization)
            return null;
        const active = organization.organizationId === state.active.organizationId;
        return {
            state: { active },
            className: active ? "fs-org-switch__option--active" : undefined,
            props: {
                "aria-current": active ? "true" : undefined,
                onClick: () => state.select(organization.organizationId),
            },
            children: (_jsx(OptionContext.Provider, { value: organization, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "fs-org-switch__lead", children: [_jsx(Avatar, {}), _jsxs("span", { className: "fs-org-switch__text", children: [_jsx(Name, {}), _jsx(Detail, {})] })] }), _jsx(Check, {})] })) })),
        };
    },
});
/** The organization's mark. */
const Avatar = part("avatar", {
    tag: "span",
    displayName: "Avatar",
    className: "fs-org-switch__avatar",
    use: (state, props) => {
        const shown = useShown(state);
        const active = shown.inOption && shown.active;
        return {
            state: { active },
            className: active ? "fs-org-switch__avatar--active" : undefined,
            children: props.children ?? (_jsx("span", { className: "fs-org-switch__buildicon", children: _jsx(Svg, { d: BUILDING }) })),
        };
    },
});
/** The organization's name. */
const Name = part("name", {
    tag: "span",
    displayName: "Name",
    className: "fs-org-switch__name",
    use: (state, props) => {
        const shown = useShown(state);
        return {
            children: props.children ?? organizationName(shown.organization, state.copy),
        };
    },
});
/** Whose organization it is and the customer's role in it. */
const Detail = part("detail", {
    tag: "span",
    displayName: "Detail",
    className: "fs-org-switch__sub",
    use: (state, props) => {
        const shown = useShown(state);
        return {
            children: props.children ?? organizationDetail(shown.organization, state.copy),
        };
    },
});
/** A check on the current organization's Option; nothing elsewhere. */
const Check = part("check", {
    tag: "span",
    displayName: "Check",
    className: "fs-org-switch__checkbadge",
    use: (state, props) => {
        const shown = useShown(state);
        return shown.inOption && shown.active
            ? {
                props: { "aria-hidden": true },
                children: props.children ?? (_jsx("span", { className: "fs-org-switch__checkicon", children: _jsx(Svg, { d: CHECK }) })),
            }
            : null;
    },
});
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
export const OrgSwitch = {
    Root,
    Trigger,
    Chevron,
    Menu,
    Options,
    Option,
    Avatar,
    Name,
    Detail,
    Check,
};
