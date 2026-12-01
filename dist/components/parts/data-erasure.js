"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Account.Erasure.* — deleting the customer's data, as named parts.
//
//   <Account.Erasure.Root onCompleted={…}>   // no children: the default
//     <Account.Erasure.Title />
//     <Account.Erasure.Description />
//     <Account.Erasure.Status />
//     <Account.Erasure.ReadError />
//     <Account.Erasure.Refusal />
//     <Account.Erasure.Attention />
//     <Account.Erasure.EraseButton />
//     <Account.Erasure.EraseButton scope="customer" />
//     <Account.Erasure.Confirm />            // the typed-name dialog
//     <Account.Erasure.Error />
//   </Account.Erasure.Root>
//
// Deleting is ALWAYS two steps: the erase button only opens the confirm step,
// and only the confirm button — enabled once the site's name is typed —
// sends the request. The confirm step cannot be removed: if an arrangement
// leaves `Confirm` out, the Root renders the default one while confirming.
// The erase button is a REQUIRED surface (`data-erasure-entry`).
import { createContext, forwardRef, useCallback, useContext, useId, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { DATA_ERASURE_MESSAGES, dataErasureParts, } from "../../flows/data-erasure.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { SafeBoundary } from "../safe.js";
import { useDataErasureFlow, } from "../use-account-flows.js";
import { useDialogFocus } from "../use-dialog-focus.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "Account.Erasure", definition: dataErasureParts });
const { part } = family;
/** The Root's own fallback `Confirm` does not count as one the page has. */
const FallbackConfirm = createContext(false);
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "app-dangercard",
    use: (erasure, props) => ({
        state: { status: erasure.status },
        props: { "aria-label": erasure.copy.label },
        children: props.children ?? _jsx(DefaultArrangement, {}),
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, onCompleted, children, ...rest }, ref) {
    const erasure = useDataErasureFlow({ flow, copy, onCompleted });
    // While nothing can be deleted yet (signed out, or the customer record is
    // still loading) the mounted Root stands for the entry; once open, the
    // erase button itself must be on the page.
    useRequiredSurface("data-erasure-entry", erasure.status === "closed" ? "present" : null);
    const id = useId();
    const [confirms, setConfirms] = useState(0);
    const registerConfirm = useCallback(() => {
        setConfirms((count) => count + 1);
        return () => setConfirms((count) => count - 1);
    }, []);
    const confirming = erasure.confirming !== null;
    const dialogRef = useRef(null);
    const { actions } = erasure;
    const close = useCallback(() => void actions.cancel(), [actions]);
    useDialogFocus(confirming, dialogRef, close);
    const value = useMemo(() => ({
        ...erasure,
        ids: {
            title: `${id}-title`,
            help: `${id}-help`,
            name: `${id}-name`,
            error: `${id}-error`,
        },
        registerConfirm,
        dialogRef,
    }), [erasure, id, registerConfirm]);
    // Signed out, or no customer record: nothing to delete.
    if (erasure.status === "closed")
        return null;
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest, children: children === undefined ? undefined : (_jsxs(_Fragment, { children: [children, confirming && confirms === 0 ? (_jsx(FallbackConfirm.Provider, { value: true, children: _jsx(Confirm, {}) })) : null] })) }) }));
});
/**
 * The top of an `Account.Erasure` arrangement. It runs the erasure flow (or
 * takes one) and renders nothing while no customer is signed in. With no
 * children it renders the default danger card.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Delete site data", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "Account.Erasure.Root";
/* ── The card ──────────────────────────────────────────────────── */
const Title = part("title", {
    tag: "h2",
    displayName: "Title",
    className: "app-dangercard__title",
    use: (erasure, props) => ({
        children: props.children ?? erasure.copy.title,
    }),
});
const Description = part("description", {
    tag: "p",
    displayName: "Description",
    className: "app-dangercard__body",
    use: (erasure, props) => ({
        children: props.children ?? erasure.copy.description,
    }),
});
/** Where the latest request stands. Always present, so changes are heard. */
const Status = part("status", {
    tag: "p",
    displayName: "Status",
    use: ({ data, copy }, props) => ({
        state: { status: data.request?.status ?? "none" },
        props: { role: "status" },
        children: props.children ??
            (data.request ? copy.requestStatus(data.request.status) : copy.noRequest),
    }),
});
function message(copy, error) {
    return (copy.errors[error.code] ?? error.message);
}
/** The request's status could not be read. */
const ReadError = part("read-error", {
    tag: "p",
    displayName: "ReadError",
    use: ({ error, copy }, props) => error
        ? {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ?? message(copy, error),
        }
        : null,
});
/** Why the platform refused the latest request. */
const Refusal = part("refusal", {
    tag: "p",
    displayName: "Refusal",
    use: ({ data, copy }, props) => data.refusal
        ? {
            state: { code: data.refusal.code },
            props: { role: "alert" },
            children: props.children ?? message(copy, data.refusal),
        }
        : null,
});
/** The latest request failed and needs the site's support to resume. */
const Attention = part("attention", {
    tag: "p",
    displayName: "Attention",
    use: ({ data, copy }, props) => data.request?.status === "failed"
        ? {
            props: { role: "alert" },
            children: props.children ??
                copy.errors.needs_attention ??
                DATA_ERASURE_MESSAGES.needs_attention,
        }
        : null,
});
/** Opens the confirm step. Nothing is deleted until it is confirmed.
 *  Required. */
const EraseButton = part("erase-button", {
    tag: "button",
    displayName: "EraseButton",
    className: "app-cancelbtn",
    own: ["scope"],
    use: (erasure, props) => {
        useRequiredSurface("data-erasure-entry");
        const scope = props.scope ?? "self";
        const offered = erasure.data.scopes.find((entry) => entry.scope === scope);
        if (!offered)
            return null;
        const disabled = !offered.available;
        const { copy } = erasure;
        return {
            state: { disabled, destructive: true, confirm: true, scope },
            props: {
                disabled,
                onClick: () => void erasure.actions.erase({ scope }),
            },
            children: props.children ??
                (scope === "customer"
                    ? copy.eraseOrganization
                    : erasure.data.team
                        ? copy.eraseSelfInTeam
                        : copy.eraseSelf),
        };
    },
});
/** A failure shown outside the confirm step (e.g. signing out failed). */
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    use: ({ errors, confirming, copy }, props) => errors.action && !confirming
        ? {
            state: { code: errors.action.code },
            props: { role: "alert" },
            children: props.children ?? message(copy, errors.action),
        }
        : null,
});
/* ── The confirm step ──────────────────────────────────────────── */
/** The confirm step, while it is open: an overlay around the typed-name
 *  dialog. */
const Confirm = part("confirm", {
    tag: "div",
    displayName: "Confirm",
    className: "app-modal-overlay",
    use: (erasure, props) => {
        const fallback = useContext(FallbackConfirm);
        const { registerConfirm } = erasure;
        useLayoutEffect(() => (fallback ? undefined : registerConfirm()), [fallback, registerConfirm]);
        if (!erasure.confirming)
            return null;
        return {
            state: { scope: erasure.confirmation.scope },
            children: props.children ?? _jsx(ConfirmDialog, {}),
        };
    },
});
const ConfirmDialog = part("confirm-dialog", {
    tag: "div",
    displayName: "ConfirmDialog",
    className: "app-modal",
    use: (erasure, props) => erasure.confirming && {
        ref: erasure.dialogRef,
        props: {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": erasure.ids.title,
            tabIndex: -1,
        },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ConfirmTitle, {}), _jsx(ConfirmHelp, {}), _jsx(ConfirmLabel, {}), _jsx(ConfirmInput, {}), _jsx(ConfirmError, {}), _jsxs("div", { className: "app-modal__actions", children: [_jsx(CancelButton, {}), _jsx(ConfirmButton, {})] })] })),
    },
});
const ConfirmTitle = part("confirm-title", {
    tag: "h3",
    displayName: "ConfirmTitle",
    className: "app-modal__title",
    use: ({ confirmation, copy, ids }, props) => ({
        props: { id: ids.title },
        children: props.children ??
            (confirmation.scope === "customer"
                ? copy.confirmOrganizationTitle
                : copy.confirmSelfTitle),
    }),
});
const ConfirmHelp = part("confirm-help", {
    tag: "p",
    displayName: "ConfirmHelp",
    use: ({ data, copy, ids }, props) => ({
        props: { id: ids.help },
        children: props.children ?? copy.confirmHelp(data.siteName),
    }),
});
const ConfirmLabel = part("confirm-label", {
    tag: "label",
    displayName: "ConfirmLabel",
    use: ({ copy, ids }, props) => ({
        props: { htmlFor: ids.name },
        children: props.children ?? copy.confirmLabel,
    }),
});
/** Where the customer types the site's name. */
const ConfirmInput = part("confirm-input", {
    tag: "input",
    displayName: "ConfirmInput",
    className: "app-input",
    use: ({ confirmation, errors, actions, ids }) => {
        const failed = errors.action !== null;
        const invalid = failed || (confirmation.value !== "" && !confirmation.matches);
        return {
            state: { invalid },
            props: {
                id: ids.name,
                value: confirmation.value,
                onChange: (event) => void actions.updateConfirmation({ value: event.target.value }),
                "aria-invalid": invalid,
                "aria-describedby": failed ? `${ids.help} ${ids.error}` : ids.help,
                autoComplete: "off",
            },
        };
    },
});
const ConfirmError = part("confirm-error", {
    tag: "p",
    displayName: "ConfirmError",
    use: ({ errors, confirming, copy, ids }, props) => errors.action && confirming
        ? {
            state: { code: errors.action.code },
            props: { id: ids.error, role: "alert" },
            children: props.children ?? message(copy, errors.action),
        }
        : null,
});
/** Backs out of the confirm step. */
const CancelButton = part("cancel-button", {
    tag: "button",
    displayName: "CancelButton",
    className: "app-modal__keep",
    use: (erasure, props) => {
        const disabled = !erasure.can.cancel;
        return {
            state: { disabled },
            props: { disabled, onClick: () => void erasure.actions.cancel() },
            children: props.children ?? erasure.copy.cancel,
        };
    },
});
/** Sends the request. Enabled once the typed name matches. */
const ConfirmButton = part("confirm-button", {
    tag: "button",
    displayName: "ConfirmButton",
    className: "app-modal__confirm",
    use: (erasure, props) => {
        const disabled = !erasure.can.confirm;
        return {
            state: { disabled, destructive: true },
            props: { disabled, onClick: () => void erasure.actions.confirm() },
            children: props.children ?? erasure.copy.confirm,
        };
    },
});
/** The card `<Account.Erasure.Root />` renders with no children. */
function DefaultArrangement() {
    return (_jsxs(_Fragment, { children: [_jsx(Title, {}), _jsx(Description, {}), _jsx(Status, {}), _jsx(ReadError, {}), _jsx(Refusal, {}), _jsx(Attention, {}), _jsx(EraseButton, {}), _jsx(EraseButton, { scope: "customer" }), _jsx(Confirm, {}), _jsx(ErrorPart, {})] }));
}
export const DataErasure = {
    Root,
    Title,
    Description,
    Status,
    ReadError,
    Refusal,
    Attention,
    EraseButton,
    Confirm,
    ConfirmDialog,
    ConfirmTitle,
    ConfirmHelp,
    ConfirmLabel,
    ConfirmInput,
    ConfirmError,
    CancelButton,
    ConfirmButton,
    Error: ErrorPart,
};
