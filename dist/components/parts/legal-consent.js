"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// LegalConsent.* — the consent dialog as named parts over one flow.
//
//   <LegalConsent.Root>
//     <LegalConsent.Dialog>
//       <LegalConsent.Form>
//         <LegalConsent.Title />
//         <LegalConsent.Progress />
//         <LegalConsent.Error />
//         <LegalConsent.Documents>
//           <LegalConsent.Document />
//         </LegalConsent.Documents>
//         <LegalConsent.BackButton />
//         <LegalConsent.SubmitButton />
//       </LegalConsent.Form>
//     </LegalConsent.Dialog>
//   </LegalConsent.Root>
//
// The Root renders nothing outside production or when nothing is
// outstanding, and keeps keyboard focus inside the dialog while it is open.
// `<LegalConsentGate>` is exactly such an arrangement. HEADLESS: stable
// `.fs-*` classes, `data-slot` and `data-*` state, no CSS.
import { forwardRef, useMemo, useRef, } from "react";
import { legalConsentParts, } from "../../flows/legal-consent.js";
import { LegalDocument, useLegalDocument } from "../legal-document.js";
import { useBoot } from "../root.js";
import { SafeBoundary } from "../safe.js";
import { useDialogFocus } from "../use-dialog-focus.js";
import { useLegalConsentFlow, } from "../use-legal-consent-flow.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "LegalConsent", definition: legalConsentParts });
const { part } = family;
/** The id the dialog is labelled by. */
const TITLE_ID = "fs-legal-consent-title";
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-legal-overlay",
    use: (consent, props) => ({
        state: { status: consent.status },
        children: props.children ?? _jsx(DefaultArrangement, {}),
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, ...rest }, ref) {
    const boot = useBoot();
    const consent = useLegalConsentFlow({ flow, copy });
    // The controls of a step wait for its document to be on screen: a reader
    // can only agree to what they can see, and a tick that lands while the
    // document is still loading could be lost to the load's re-render.
    const current = consent.data.current;
    const document = useLegalDocument(current?.kind ?? "");
    const documentLoading = current != null && document.loading;
    // Production ⟺ no resolved environment (as the platform decides it): the
    // consent gate never shows on a preview.
    const open = boot.environment == null && consent.status !== "closed";
    const dialogRef = useRef(null);
    useDialogFocus(open, dialogRef);
    const value = useMemo(() => ({ ...consent, documentLoading, dialogRef }), [consent, documentLoading]);
    if (!open)
        return null;
    return (_jsx(family.Provider, { value: value, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a `LegalConsent` arrangement. It runs the consent flow (or takes
 * one) and renders only in production while a document is outstanding. With
 * no children it renders the default dialog.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Legal terms", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "LegalConsent.Root";
/* ── The dialog ────────────────────────────────────────────────── */
const Dialog = part("dialog", {
    tag: "div",
    displayName: "Dialog",
    className: "fs-legal-overlay__dialog",
    use: (consent, props) => ({
        ref: consent.dialogRef,
        props: {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": TITLE_ID,
            tabIndex: -1,
        },
        children: props.children,
    }),
});
const Form = part("form", {
    tag: "form",
    displayName: "Form",
    className: "fs-legal-consent",
    use: (consent, props) => ({
        state: {
            step: consent.data.index + 1,
            steps: consent.data.steps.length,
            action: consent.data.primaryAction,
        },
        props: {
            onSubmit: (event) => {
                event.preventDefault();
                void consent.actions.advance();
            },
        },
        children: props.children,
    }),
});
const Title = part("title", {
    tag: "h2",
    displayName: "Title",
    use: (consent, props) => ({
        props: { id: TITLE_ID },
        children: props.children ?? consent.copy.title,
    }),
});
const Progress = part("progress", {
    tag: "p",
    displayName: "Progress",
    className: "fs-legal-consent__progress",
    use: (consent, props) => ({
        // Mounted from the first step, so "Step 2 of 3" is announced when the
        // next document loads (WCAG 4.1.3).
        props: { role: "status" },
        children: props.children ??
            consent.copy.progress(consent.data.index + 1, consent.data.steps.length),
    }),
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-legal-consent__error",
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
const Documents = part("documents", {
    tag: "div",
    displayName: "Documents",
    className: "fs-legal-consent__documents",
    use: (consent, props) => ({
        state: { direction: consent.data.direction },
        children: props.children ??
            (consent.data.current ? (_jsx(Document, {}, consent.data.current.kind)) : null),
    }),
});
/* ── The current step ──────────────────────────────────────────── */
/** The current step's document. Key it by kind (`key={doc.kind}`) so it
 *  remounts on every step and a host's enter animation replays. */
const Document = part("document", {
    tag: "section",
    displayName: "Document",
    className: "fs-legal-consent__document",
    use: ({ data }, props) => data.current && {
        state: { kind: data.current.kind },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(LegalDocument, { kind: data.current.kind }), _jsx(ChangeNote, {}), _jsx(AgreeControl, {})] })),
    },
});
const ChangeNote = part("change-note", {
    tag: "p",
    displayName: "ChangeNote",
    className: "fs-legal-consent__change-note",
    use: ({ data }, props) => data.current?.changeNote
        ? { children: props.children ?? data.current.changeNote }
        : null,
});
function consentLabel(doc, copy) {
    return doc.consentLabel ?? copy.agreeTo(doc.title);
}
/** The checkbox of a document that needs agreeing to. A document that only
 *  needs acknowledging has none: moving past it is the acknowledgement. */
const AgreeControl = part("agree-control", {
    tag: "label",
    displayName: "AgreeControl",
    className: "fs-legal-consent__control",
    use: (consent, props) => {
        const doc = consent.data.current;
        if (!doc || doc.acceptanceMode !== "agree")
            return null;
        const checked = consent.data.agreed[doc.kind] === true;
        const disabled = !consent.can.setAgreed || consent.documentLoading;
        return {
            state: { checked, disabled },
            children: (_jsxs(_Fragment, { children: [_jsx("input", { type: "checkbox", checked: checked, disabled: disabled, onChange: (event) => void consent.actions.setAgreed({
                            kind: doc.kind,
                            value: event.target.checked,
                        }) }), _jsx("span", { children: props.children ?? consentLabel(doc, consent.copy) })] })),
        };
    },
});
/* ── Actions ───────────────────────────────────────────────────── */
const BackButton = part("back-button", {
    tag: "button",
    displayName: "BackButton",
    className: "fs-btn fs-legal-consent__back",
    use: (consent, props) => {
        if (consent.data.index === 0)
            return null;
        const disabled = !consent.can.back;
        return {
            state: { disabled },
            props: { disabled, onClick: () => void consent.actions.back() },
            children: props.children ?? consent.copy.back,
        };
    },
});
const SubmitButton = part("submit-button", {
    tag: "button",
    displayName: "SubmitButton",
    className: "fs-btn fs-btn--cta fs-legal-consent__submit",
    use: (consent, props) => {
        const pending = consent.status === "submitting";
        const disabled = !consent.can.advance || consent.documentLoading;
        const { copy } = consent;
        const label = consent.data.primaryAction === "submit"
            ? copy.submit
            : consent.data.primaryAction === "acknowledge"
                ? copy.acknowledge
                : copy.next;
        return {
            state: { disabled, pending, action: consent.data.primaryAction },
            className: pending ? "fs-btn--loading" : undefined,
            // Submits the form, which moves on (or accepts on the last step).
            props: { type: "submit", disabled },
            children: props.children ?? (pending ? copy.saving : label),
        };
    },
});
/** The dialog `<LegalConsent.Root />` renders with no children. */
function DefaultArrangement() {
    return (_jsx(Dialog, { children: _jsxs(Form, { children: [_jsxs("header", { className: "fs-legal-consent__header", children: [_jsx(Title, {}), _jsx(Progress, {})] }), _jsx(ErrorPart, {}), _jsx(Documents, {}), _jsxs("div", { className: "fs-legal-consent__actions", children: [_jsx(BackButton, {}), _jsx(SubmitButton, {})] })] }) }));
}
/**
 * The legal consent dialog as parts you arrange yourself. Put any of them
 * under `LegalConsent.Root`; each takes `className`, DOM props, a ref and
 * `render`, and always carries `data-slot="legal-consent-<part>"` plus its
 * state as `data-*` attributes. The platform still refuses to record a
 * consent that skips a document, whatever the arrangement.
 *
 * @category Docs
 * @example Consent dialog without the step counter
 * ```tsx
 * import { LegalConsent } from "@farthershore/farthershore-js/components";
 *
 * export function ConsentDialog() {
 *   return (
 *     <LegalConsent.Root>
 *       <LegalConsent.Dialog>
 *         <LegalConsent.Form>
 *           <LegalConsent.Title />
 *           <LegalConsent.Error />
 *           <LegalConsent.Documents />
 *           <LegalConsent.BackButton />
 *           <LegalConsent.SubmitButton />
 *         </LegalConsent.Form>
 *       </LegalConsent.Dialog>
 *     </LegalConsent.Root>
 *   );
 * }
 * ```
 */
export const LegalConsent = {
    Root,
    Dialog,
    Form,
    Title,
    Progress,
    Error: ErrorPart,
    Documents,
    Document,
    ChangeNote,
    AgreeControl,
    BackButton,
    SubmitButton,
};
