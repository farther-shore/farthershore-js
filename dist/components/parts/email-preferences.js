"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Account.EmailPreferences.* — which emails the customer receives, as named
// parts.
//
//   <Account.EmailPreferences.Root>     // no children: the default
//     <Account.EmailPreferences.Error />
//     <Account.EmailPreferences.Master />
//     <Account.EmailPreferences.Categories>
//       {(category) => <Account.EmailPreferences.Category category={category.key} />}
//     </Account.EmailPreferences.Categories>
//   </Account.EmailPreferences.Root>
//
// The Root is a REQUIRED surface (`email-preferences-entry`). It checks the
// `notification_preferences` access setting itself, and shows a loading
// placeholder or the load failure in place of the parts.
import { forwardRef, Fragment, } from "react";
import { emailPreferencesParts, } from "../../flows/email-preferences.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { withGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeletonGroup } from "../skeleton.js";
import { useEmailPreferencesFlow, } from "../use-account-flows.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({
    displayName: "Account.EmailPreferences",
    definition: emailPreferencesParts,
});
const { part } = family;
/** A category's words, with the copy's overrides applied. */
function categoryText(prefs, category) {
    const override = prefs.copy.categories[category.key];
    return {
        label: override?.label ?? category.label,
        description: override?.description ?? category.description,
    };
}
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "app-stack6",
    use: (prefs, props) => ({
        state: { status: prefs.status, access: prefs.access },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ErrorPart, {}), _jsx(Master, {}), _jsx(Categories, {})] })),
    }),
});
function RootInner({ flow, copy, loading, loadError, innerRef, ...rest }) {
    const prefs = useEmailPreferencesFlow({ flow, copy });
    useRequiredSurface("email-preferences-entry");
    if (prefs.status === "loading") {
        return _jsx(_Fragment, { children: loading ?? _jsx(FsSkeletonGroup, { lines: 4 }) });
    }
    if (prefs.status === "failed" || prefs.status === "closed") {
        const message = (prefs.error &&
            (prefs.copy.errors[prefs.error.code] ??
                prefs.error.message)) ||
            "";
        return loadError ? (_jsx(_Fragment, { children: loadError(message) })) : (_jsx("div", { className: "app-error-banner", children: message }));
    }
    return (_jsx(family.Provider, { value: prefs, children: _jsx(RootElement, { ref: innerRef, ...rest }) }));
}
// The same access check as `<FsNotificationPreferences>`; nested under it,
// the outer check passes this one through.
const GatedInner = withGate(RootInner, "notification_preferences");
/**
 * The top of an `Account.EmailPreferences` arrangement. It runs the flow (or
 * takes one) and provides it to every part below. With no children it renders
 * the default two cards.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Notification preferences", renderError: crashed, children: _jsx(GatedInner, { ...rest, innerRef: ref }) }));
});
Root.displayName = "Account.EmailPreferences.Root";
/* ── Parts ─────────────────────────────────────────────────────── */
/** The last save failed (the change was put back). */
const ErrorPart = part("error", {
    tag: "div",
    displayName: "Error",
    className: "app-error-banner",
    use: ({ errors, copy }, props) => errors.action
        ? {
            state: { code: errors.action.code },
            props: { role: "alert" },
            children: props.children ??
                copy.errors[errors.action.code] ??
                errors.action.message,
        }
        : null,
});
/** The card with the switch for all email. */
const Master = part("master", {
    tag: "div",
    displayName: "Master",
    className: "app-card",
    use: (prefs, props) => ({
        state: { enabled: prefs.data.allEmail },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "app-card__eyebrow app-card__eyebrow--sub", children: prefs.copy.allHeading }), _jsx("div", { className: "app-notif", children: _jsxs("div", { className: "app-notif__row", children: [_jsxs("div", { className: "app-notif__meta", children: [_jsx("div", { className: "app-notif__label", children: prefs.copy.allLabel }), _jsx("div", { className: "app-notif__desc", children: prefs.copy.allDescription })] }), _jsx("div", { className: "app-notif__controls", children: _jsx("span", { className: "app-notif__cell", children: _jsx(Toggle, {}) }) })] }) })] })),
    }),
});
const CategoriesElement = part("categories", {
    tag: "div",
    displayName: "Categories",
    className: "app-card",
    use: (prefs, props) => {
        const renderCategory = props.children;
        return {
            children: (_jsxs(_Fragment, { children: [_jsx("div", { className: "app-card__eyebrow app-card__eyebrow--sub", children: prefs.copy.categoriesHeading }), _jsx("div", { className: "app-notif", children: prefs.data.categories.map((category) => (_jsx(Fragment, { children: renderCategory ? (renderCategory(category)) : (_jsx(Category, { category: category.key })) }, category.key))) })] })),
        };
    },
});
/** The card with one switch per notification category. */
const Categories = CategoriesElement;
/** One category's row: its name, description and switch. */
const Category = part("category", {
    tag: "div",
    displayName: "Category",
    className: "app-notif__row",
    own: ["category"],
    use: (prefs, props) => {
        const category = prefs.data.categories.find((entry) => entry.key === props.category);
        if (!category)
            return null;
        const text = categoryText(prefs, category);
        return {
            state: { category: category.key, enabled: category.enabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "app-notif__meta", children: [_jsx("div", { className: "app-notif__label", children: text.label }), _jsx("div", { className: "app-notif__desc", children: text.description }), category.required ? (_jsxs("div", { className: "app-notif__desc", children: [prefs.copy.alwaysSent, " ", category.required] })) : null] }), _jsx("div", { className: "app-notif__controls", children: _jsx("span", { className: "app-notif__cell", children: _jsx(Toggle, { category: category.key }) }) })] })),
        };
    },
});
/** A switch (`role="switch"`). On means the email is sent. It stays on and
 *  disabled for a required category. */
const Toggle = part("toggle", {
    tag: "button",
    displayName: "Toggle",
    className: "app-switch",
    own: ["category"],
    use: (prefs, props) => {
        const key = props.category;
        const category = key
            ? prefs.data.categories.find((entry) => entry.key === key)
            : undefined;
        if (key && !category)
            return null;
        const checked = category ? category.enabled : prefs.data.allEmail;
        const disabled = category
            ? !prefs.can.setCategory || category.required !== undefined
            : !prefs.can.setAllEmail;
        const label = category
            ? categoryText(prefs, category).label
            : prefs.copy.allToggle;
        return {
            state: { category: key ?? null, checked, disabled },
            className: checked ? "app-switch--on" : undefined,
            props: {
                role: "switch",
                "aria-checked": checked,
                "aria-label": label,
                disabled,
                onClick: () => void (category
                    ? prefs.actions.setCategory({
                        category: category.key,
                        enabled: !checked,
                    })
                    : prefs.actions.setAllEmail({ enabled: !checked })),
            },
            children: props.children ?? _jsx("span", { className: "app-switch__thumb" }),
        };
    },
});
export const EmailPreferences = {
    Root,
    Error: ErrorPart,
    Master,
    Categories,
    Category,
    Toggle,
};
