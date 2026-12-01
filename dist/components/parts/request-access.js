"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// RequestAccess.* — the request-access form as named parts over one flow.
//
//   <RequestAccess.Root>
//     <RequestAccess.LoadError />
//     <RequestAccess.Header />
//     <RequestAccess.ActionError />
//     <RequestAccess.Form />
//     <RequestAccess.MyRequests />
//   </RequestAccess.Root>
//
// Each part shows itself only when it applies (`LoadError` when the
// permission list could not be read, the rest once it has), so an arrangement
// lists them all and never branches. `<FsRequestAccess>` is exactly such an
// arrangement. HEADLESS: stable `.fs-*` classes, `data-slot` and `data-*`
// state, no CSS.
import { forwardRef, Fragment, } from "react";
import { requestAccessParts, } from "../../flows/request-access.js";
import { useRequestAccessFlow, } from "../../react/use-request-access-flow.js";
import { PrivacyPolicyNotice } from "../legal-document.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "RequestAccess", definition: requestAccessParts });
const { part } = family;
const shown = (r) => r.status === "ready" || r.status === "submitting";
const busy = (r) => r.status === "submitting";
const errorText = (r, code, message) => r.copy.errors[code] ?? message;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (r, props) => 
    // Loading, or the business does not use roles: nothing, as always.
    shown(r) || r.status === "error"
        ? {
            state: { status: r.status, access: r.access },
            className: r.status === "error" ? undefined : "fs-request-access",
            children: props.children,
        }
        : null,
});
const RootInner = forwardRef(function RootInner({ flow, copy, ...rest }, ref) {
    const r = useRequestAccessFlow({ flow, copy });
    return (_jsx(family.Provider, { value: r, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a `RequestAccess` arrangement. It runs the request-access flow
 * (or takes one) and provides it to every part below, inside a boundary
 * that contains a part that throws (`crashed` replaces its notice). It
 * renders nothing while loading or when the business does not use roles.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Request access", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "RequestAccess.Root";
/* ── Parts ─────────────────────────────────────────────────────── */
const LoadError = part("load-error", {
    tag: "p",
    displayName: "LoadError",
    className: "fs-error",
    use: (r, props) => r.status === "error" && r.error
        ? {
            state: { code: r.error.code },
            children: props.children ?? errorText(r, r.error.code, r.copy.loadError),
        }
        : null,
});
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (r, props) => shown(r) ? { children: props.children ?? r.copy.title } : null,
});
const Description = part("description", {
    tag: "p",
    displayName: "Description",
    className: "fs-card__note fs-muted",
    use: (r, props) => shown(r) ? { children: props.children ?? r.copy.description } : null,
});
const Header = part("header", {
    tag: "div",
    displayName: "Header",
    className: "fs-card__head",
    use: (r, props) => shown(r)
        ? {
            children: props.children ?? (_jsxs("div", { children: [_jsx(Title, {}), _jsx(Description, {})] })),
        }
        : null,
});
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: (r, props) => shown(r) && r.errors.action
        ? {
            state: { code: r.errors.action.code },
            props: { "aria-live": "polite" },
            children: props.children ??
                errorText(r, r.errors.action.code, r.errors.action.message),
        }
        : null,
});
const PermissionField = part("permission-field", {
    tag: "div",
    displayName: "PermissionField",
    className: "fs-rbac__field",
    use: (r, props) => {
        if (!shown(r))
            return null;
        const disabled = busy(r) || !r.can.updateForm;
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-request-permission", children: r.copy.permission }), _jsxs("select", { id: "fs-request-permission", className: "fs-select", value: r.form.permission, disabled: disabled, onChange: (event) => void r.actions.updateForm({ permission: event.target.value }), children: [_jsx("option", { value: "", children: r.copy.choosePermission }), r.data.permissions.map((permission) => (_jsx("option", { value: permission, children: permission }, permission)))] })] })),
        };
    },
});
const NoteField = part("note-field", {
    tag: "div",
    displayName: "NoteField",
    className: "fs-rbac__field",
    use: (r, props) => {
        if (!shown(r))
            return null;
        const disabled = busy(r) || !r.can.updateForm;
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-request-note", children: r.copy.note }), _jsx("input", { id: "fs-request-note", className: "fs-input", placeholder: r.copy.notePlaceholder, value: r.form.note, disabled: disabled, onChange: (event) => void r.actions.updateForm({ note: event.target.value }) })] })),
        };
    },
});
const SubmitButton = part("submit-button", {
    tag: "button",
    displayName: "SubmitButton",
    className: "fs-btn fs-btn--cta fs-btn--sm",
    use: (r, props) => {
        if (!shown(r))
            return null;
        const pending = busy(r);
        const disabled = pending || !r.can.submit || !r.form.permission;
        return {
            state: { disabled, pending },
            props: {
                type: "button",
                disabled,
                onClick: () => void r.actions.submit(),
            },
            children: props.children ?? (pending ? r.copy.submitting : r.copy.submit),
        };
    },
});
const Form = part("form", {
    tag: "div",
    displayName: "Form",
    className: "fs-request-access__form",
    use: (r, props) => shown(r)
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(PrivacyPolicyNotice, {}), _jsx(PermissionField, {}), _jsx(NoteField, {}), _jsx(SubmitButton, {})] })),
        }
        : null,
});
const MyRequestsElement = part("my-requests", {
    tag: "ul",
    displayName: "MyRequests",
    className: "fs-rows fs-request-access__mine",
    use: (r, props) => {
        if (!shown(r) || r.data.myRequests.length === 0)
            return null;
        const renderRequest = props.children;
        return {
            children: r.data.myRequests.map((request) => (_jsx(Fragment, { children: renderRequest ? (renderRequest(request)) : (_jsx(MyRequest, { requestId: request.id })) }, request.id))),
        };
    },
});
const MyRequests = MyRequestsElement;
/** The request a `<RequestAccess.MyRequest>` shows, from its id. */
function useMyRequest(r, requestId) {
    return r.data.myRequests.find((request) => request.id === requestId) ?? null;
}
const MyRequest = part("my-request", {
    tag: "li",
    displayName: "MyRequest",
    className: "fs-row",
    own: ["requestId"],
    use: (r, props) => {
        const request = useMyRequest(r, props.requestId);
        if (!request)
            return null;
        return {
            state: { status: request.status },
            children: props.children ?? (_jsxs("span", { className: "fs-row__main", children: [_jsx("code", { className: "fs-code-inline", children: request.permission }), _jsx("span", { className: "fs-muted fs-row__label", children: request.status })] })),
        };
    },
});
/**
 * The request-access form as parts you arrange yourself. Put any of them
 * under `RequestAccess.Root`; leave one out and that piece is simply absent.
 * Every part takes `className`, DOM props, a ref and `render`, and always
 * carries `data-slot="request-access-<part>"` plus its state as `data-*`.
 *
 * Inside a read-only gate the form is disabled, exactly as in
 * `<FsRequestAccess>`, which is itself an arrangement of these parts.
 *
 * @category Access
 * @example The form without the list of past requests
 * ```tsx
 * import { RequestAccess } from "@farthershore/farthershore-js/components";
 *
 * export function AskForAccess() {
 *   return (
 *     <RequestAccess.Root>
 *       <RequestAccess.LoadError />
 *       <RequestAccess.ActionError />
 *       <RequestAccess.Form />
 *     </RequestAccess.Root>
 *   );
 * }
 * ```
 */
export const RequestAccess = {
    Root,
    LoadError,
    Header,
    Title,
    Description,
    ActionError,
    Form,
    PermissionField,
    NoteField,
    SubmitButton,
    MyRequests,
    MyRequest,
};
