"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Cancel.* — cancelling the customer's subscription as named parts over one
// flow.
//
//   <Cancel.Root>
//     <Cancel.Trigger />
//     <Cancel.Overlay>
//       <Cancel.Dialog>
//         <Cancel.Title />
//         <Cancel.Consequence />
//         <Cancel.ActionError />
//         <Cancel.Result />
//         <div className="app-modal__actions">
//           <Cancel.KeepButton />
//           <Cancel.ConfirmButton />
//         </div>
//       </Cancel.Dialog>
//     </Cancel.Overlay>
//   </Cancel.Root>
//
// The root renders nothing when there is nothing to cancel. The trigger is
// the required cancel entry: it registers itself while rendered.
//
// THE CONSEQUENCE TRAVELS WITH THE CONFIRM. `Cancel.Consequence` (what
// cancelling does) is a normal part: place it anywhere in the dialog. When
// none is mounted, `Cancel.ConfirmButton` renders it just before itself. The
// only way to drop it is `consequence="shown-elsewhere"` on the button.
//
// HEADLESS: stable `app-*` class hooks, `data-slot` and `data-*` state, no
// CSS. The dialog takes focus, traps Tab, closes on Escape and on an overlay
// click, and gives focus back to the trigger.
import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { cancelParts, } from "../../flows/cancel.js";
import { formatDate } from "../../format/catalog-display.js";
// The billing read comes through the public barrel, as every default's does.
import { useBilling } from "../../react/index.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { useCancelFlowFor, } from "../../react/use-cancel-flow.js";
import { SafeBoundary } from "../safe.js";
import { useDialogFocus } from "../use-dialog-focus.js";
import { createPartFamily, mergeRefs, } from "./part.js";
const family = createPartFamily({
    displayName: "Cancel",
    definition: cancelParts,
});
const { part } = family;
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
function RootInner({ billing, flow, copy, onCancelled, children, }) {
    const cancel = useCancelFlowFor(billing, { flow, copy });
    const [consequences, setConsequences] = useState(0);
    const [committed, setCommitted] = useState(false);
    const seen = useRef(false);
    useBeforePaint(() => setCommitted(true), []);
    const mountConsequence = useCallback(() => {
        setConsequences((n) => n + 1);
        return () => setConsequences((n) => n - 1);
    }, []);
    const titleId = useId();
    // Fire `onCancelled` once per finished cancel.
    const outcome = cancel.outcome;
    const notified = useRef(outcome);
    const latest = useRef(onCancelled);
    latest.current = onCancelled;
    useEffect(() => {
        if (outcome && notified.current !== outcome)
            latest.current?.();
        notified.current = outcome;
    }, [outcome]);
    const value = useMemo(() => ({
        ...cancel,
        dialog: { titleId, consequences, committed, seen, mountConsequence },
    }), [cancel, titleId, consequences, committed, mountConsequence]);
    // Nothing to cancel: nothing at all.
    if (!cancel.data.available)
        return null;
    return _jsx(family.Provider, { value: value, children: children });
}
function OwnBillingRoot(props) {
    return _jsx(RootInner, { ...props, billing: useBilling() });
}
/**
 * The top of a cancel arrangement. It runs the cancel flow over the page's
 * subscription read and provides it to every part below, behind a contained
 * error notice. It renders no element of its own, and nothing at all when
 * there is no subscription the customer can cancel.
 */
function Root({ crashed, ...rest }) {
    return (_jsx(SafeBoundary, { label: "Cancel subscription", renderError: crashed, children: _jsx(OwnBillingRoot, { ...rest }) }));
}
Root.displayName = "Cancel.Root";
/* ── Parts ─────────────────────────────────────────────────────── */
const TriggerElement = part("trigger", {
    tag: "button",
    displayName: "Trigger",
    className: "app-cancelbtn",
    use: (cancel, props) => {
        // Nothing to ask while the cancellation is being sent: the flow answers
        // "busy".
        const disabled = cancel.pending !== null || !cancel.can.cancelSubscription;
        return {
            state: { disabled, destructive: true, confirm: true },
            props: {
                disabled,
                onClick: () => void cancel.actions.cancelSubscription(),
            },
            children: props.children ?? cancel.copy.trigger,
        };
    },
});
/**
 * Opens the confirm step. Disabled for members without the
 * `subscription:cancel` permission. This is the required cancel entry: it
 * registers itself while rendered.
 */
const Trigger = forwardRef(function Trigger(props, ref) {
    family.useFamily("Trigger");
    useRequiredSurface("cancel-entry");
    return _jsx(TriggerElement, { ref: ref, ...props });
});
Trigger.displayName = "Cancel.Trigger";
const dialogStatus = (cancel) => cancel.status === "cancelled" || cancel.status === "cancelling"
    ? cancel.status
    : "confirming";
/** The backdrop of the confirm step. A click on it (not on the dialog)
 *  closes the step. Renders only while the step is open. */
const Overlay = part("overlay", {
    tag: "div",
    displayName: "Overlay",
    className: "app-modal-overlay",
    use: (cancel, props) => cancel.confirming
        ? {
            state: { status: dialogStatus(cancel) },
            props: {
                role: "presentation",
                onClick: (event) => {
                    if (event.target === event.currentTarget)
                        void cancel.actions.cancel();
                },
            },
            children: props.children,
        }
        : null,
});
const DialogElement = part("dialog", {
    tag: "div",
    displayName: "Dialog",
    className: "app-modal",
    use: (cancel, props) => ({
        state: { status: dialogStatus(cancel) },
        props: {
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": cancel.dialog.titleId,
            tabIndex: -1,
        },
        // The status region is part of the dialog's own content, so it is there
        // however the dialog is composed (children or `render`), and mounted
        // with it: a screen reader is already listening when the result is
        // written into it (WCAG 4.1.3). A region that appears with its text
        // already inside is often not read.
        children: (_jsxs(_Fragment, { children: [props.children, _jsx("span", { className: "fs-sr-only", role: "status", "data-fs-cancel-status": "", children: cancel.outcome ? resultText(cancel) : null })] })),
    }),
});
/**
 * The confirm dialog. It takes focus, keeps Tab inside, closes on Escape and
 * gives focus back when it closes. Renders only while the step is open.
 */
const Dialog = forwardRef(function Dialog(props, ref) {
    const cancel = family.useFamily("Dialog");
    const node = useRef(null);
    const open = cancel.confirming !== null;
    const close = useCallback(() => void cancel.actions.cancel(), [cancel.actions]);
    useDialogFocus(open, node, close);
    // The focus trap's ref and the caller's, through the shared helper: it
    // honors a callback ref's cleanup and stays the same while they do.
    const setNode = useMemo(() => mergeRefs([node, ref]), [ref]);
    if (!open)
        return null;
    return _jsx(DialogElement, { ref: setNode, ...props });
});
Dialog.displayName = "Cancel.Dialog";
/** The dialog's title; names the dialog for assistive technology. */
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "app-modal__title",
    use: (cancel, props) => ({
        props: { id: cancel.dialog.titleId },
        children: props.children ?? cancel.copy.title,
    }),
});
const ConsequenceElement = part("consequence", {
    tag: "p",
    displayName: "Consequence",
    className: "app-modal__body",
    own: ["auto"],
    use: (cancel, props) => ({
        state: { auto: props.auto === true },
        children: props.children ?? cancel.notices.cancellation,
    }),
});
/**
 * What cancelling does: when it takes effect and what happens to the
 * customer's keys. Required before the confirm; when it is left out,
 * `Cancel.ConfirmButton` shows it instead.
 */
const Consequence = forwardRef(function Consequence(props, ref) {
    const cancel = family.useFamily("Consequence");
    cancel.dialog.seen.current = true;
    const { mountConsequence } = cancel.dialog;
    useBeforePaint(() => mountConsequence(), [mountConsequence]);
    useRequiredSurface("cancellation-notice");
    return _jsx(ConsequenceElement, { ref: ref, ...props });
});
Consequence.displayName = "Cancel.Consequence";
/** The failure of the last confirm, in words. */
const ActionError = part("action-error", {
    tag: "div",
    displayName: "ActionError",
    className: "app-modal__note",
    use: (cancel, props) => {
        const error = cancel.errors.action;
        if (!error)
            return null;
        return {
            state: { code: error.code },
            props: { role: "alert" },
            children: (_jsx("div", { className: "app-error-banner", children: props.children ??
                    cancel.copy.errors[error.code] ??
                    // public-vocabulary-allow(*.message): the cancel flow's error message is toPublicMessage(error, CANCEL_FAILED), fixed outcome copy
                    error.message })),
        };
    },
});
/** The result appears as "Yes, cancel" goes away. Focus was on that button,
 *  so it would fall to the page behind the dialog (WCAG 2.4.3): it moves to
 *  Close, or to the dialog when it has no Close button. Not to the result
 *  itself: the dialog's status region already reads it, and focusing it
 *  would read it twice. Only when focus was lost. */
const focusWhenLost = (node) => {
    if (!node)
        return;
    const active = node.ownerDocument.activeElement;
    if (active && active !== node.ownerDocument.body)
        return;
    const dialog = node.closest('[role="dialog"]');
    const close = dialog?.querySelector('[data-slot="cancel-keep-button"]:not([disabled])');
    (close ?? dialog)?.focus();
};
/** The default words for what the finished cancel did. */
function resultText(cancel) {
    const { outcome, copy } = cancel;
    return outcome?.cancelsAt
        ? copy.endsOn(formatDate(outcome.cancelsAt))
        : cancel.data.hasBillingPeriod
            ? copy.scheduled
            : copy.cancelled;
}
/** What the finished cancel did: the end date the platform confirmed, or
 *  that it is scheduled or done. Never an invented date. The dialog's own
 *  status region reads it out; this is what the eye sees. */
const Result = part("result", {
    tag: "div",
    displayName: "Result",
    className: "app-modal__note app-modal__success",
    use: (cancel, props) => {
        if (!cancel.outcome)
            return null;
        return {
            ref: focusWhenLost,
            children: props.children ?? resultText(cancel),
        };
    },
});
/** Backs out of the confirm step ("Keep subscription"), or closes it once
 *  the cancel is done ("Close"). */
const KeepButton = part("keep-button", {
    tag: "button",
    displayName: "KeepButton",
    className: "app-modal__keep",
    use: (cancel, props) => {
        const disabled = cancel.pending !== null;
        return {
            state: { disabled },
            props: { disabled, onClick: () => void cancel.actions.cancel() },
            children: props.children ??
                (cancel.outcome ? cancel.copy.close : cancel.copy.keep),
        };
    },
});
const ConfirmElement = part("confirm-button", {
    tag: "button",
    displayName: "ConfirmButton",
    className: "app-modal__confirm",
    use: (cancel, props) => {
        // Nothing left to confirm once the cancel is done.
        if (cancel.outcome)
            return null;
        const pending = cancel.pending?.action === "confirm";
        const disabled = pending || !cancel.can.confirm;
        return {
            state: { disabled, pending, destructive: true },
            props: { disabled, onClick: () => void cancel.actions.confirm() },
            children: props.children ??
                (pending ? cancel.copy.cancelling : cancel.copy.confirm),
        };
    },
});
/** The consequence the confirm button carries when none is placed. */
function CarriedConsequence({ mode }) {
    const cancel = family.useFamily("ConfirmButton");
    const { dialog } = cancel;
    const placed = dialog.committed
        ? dialog.consequences > 0
        : dialog.seen.current;
    const optedOut = mode === "shown-elsewhere";
    const carry = !optedOut && !placed && !cancel.outcome;
    useRequiredSurface("cancellation-notice", optedOut ? "opted-out" : carry ? "present" : null);
    if (!carry)
        return null;
    return _jsx(ConsequenceElement, { auto: true });
}
/**
 * Carries out the cancel. Disabled for members without the
 * `subscription:cancel` permission and while the cancel runs; gone once it
 * is done. Carries the consequence when none is placed.
 */
const ConfirmButton = forwardRef(function ConfirmButton({ consequence, ...rest }, ref) {
    return (_jsxs(_Fragment, { children: [_jsx(CarriedConsequence, { mode: consequence }), _jsx(ConfirmElement, { ref: ref, ...rest })] }));
});
ConfirmButton.displayName = "Cancel.ConfirmButton";
/**
 * Cancelling the subscription as parts you arrange yourself. Every part
 * takes `className`, DOM props, a ref and `render` to swap its element, and
 * carries `data-slot="cancel-<part>"` plus its state as `data-*` attributes.
 * `<CancelSubscription>` is the default arrangement.
 *
 * @category Billing
 * @example A cancel link in your own danger zone
 * ```tsx
 * import { Cancel } from "@farthershore/farthershore-js/components";
 *
 * export function DangerZone() {
 *   return (
 *     <Cancel.Root>
 *       <Cancel.Trigger className="danger-link">End my plan</Cancel.Trigger>
 *       <Cancel.Overlay>
 *         <Cancel.Dialog className="my-dialog">
 *           <Cancel.Title />
 *           <Cancel.ActionError />
 *           <Cancel.Result />
 *           <Cancel.KeepButton />
 *           <Cancel.ConfirmButton />
 *         </Cancel.Dialog>
 *       </Cancel.Overlay>
 *     </Cancel.Root>
 *   );
 * }
 * ```
 */
export const Cancel = {
    Root,
    Trigger,
    Overlay,
    Dialog,
    Title,
    Consequence,
    ActionError,
    Result,
    KeepButton,
    ConfirmButton,
};
