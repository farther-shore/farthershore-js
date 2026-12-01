"use client";
import { useEffect, useRef } from "react";
const stack = [];
// Capture original attributes once, before the first modal changes them.
const background = new Map();
function restoreBackground() {
    for (const [element, previous] of background) {
        if (previous === null)
            element.removeAttribute("inert");
        else
            element.setAttribute("inert", previous);
    }
}
function reconcileBackground() {
    restoreBackground();
    const top = stack.at(-1);
    if (!top) {
        background.clear();
        return;
    }
    for (let node = top.dialog; node?.parentElement; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
            if (sibling === node)
                continue;
            if (!background.has(sibling))
                background.set(sibling, sibling.getAttribute("inert"));
            sibling.setAttribute("inert", "");
        }
        if (node.parentElement === document.body)
            break;
    }
}
/** Whether another modal currently owns keyboard interaction. */
export function hasOtherOpenDialog(dialog) {
    return stack.some((modal) => modal.dialog !== dialog);
}
/** Shared modal keyboard custody and restoration, based on CancelSubscription. */
export function useDialogFocus(open, ref, dismiss) {
    const dismissRef = useRef(dismiss);
    dismissRef.current = dismiss;
    useEffect(() => {
        if (!open)
            return;
        const dialog = ref.current;
        if (!dialog)
            return;
        const opener = document.activeElement;
        const controls = () => Array.from(dialog.querySelectorAll("button, a[href], input, select, textarea, [tabindex]")).filter((element) => {
            if (element.tabIndex < 0 || element.matches(":disabled"))
                return false;
            for (let node = element; node; node = node.parentElement) {
                if (node.hidden ||
                    node.hasAttribute("inert") ||
                    node.getAttribute("aria-hidden") === "true")
                    return false;
                const style = window.getComputedStyle(node);
                if (style.display === "none" || style.visibility === "hidden")
                    return false;
                if (node === dialog)
                    break;
            }
            return true;
        });
        const focusFirst = () => (controls()[0] ?? dialog).focus();
        const modal = { dialog };
        stack.push(modal);
        reconcileBackground();
        focusFirst();
        const onFocus = (event) => {
            if (stack.at(-1) !== modal)
                return;
            if (event.target instanceof Node && !dialog.contains(event.target))
                focusFirst();
        };
        const onKey = (event) => {
            if (stack.at(-1) !== modal)
                return;
            if (event.key === "Escape") {
                // Blocking dialogs consume Escape without dismissing.
                event.preventDefault();
                event.stopImmediatePropagation();
                dismissRef.current?.();
            }
            else if (event.key === "Tab") {
                const elements = controls();
                const first = elements[0];
                const last = elements[elements.length - 1];
                const active = document.activeElement;
                if (!first || !last) {
                    event.preventDefault();
                    dialog.focus();
                }
                else if (!dialog.contains(active) ||
                    active === dialog ||
                    (event.shiftKey ? active === first : active === last)) {
                    event.preventDefault();
                    (event.shiftKey ? last : first).focus();
                }
            }
        };
        document.addEventListener("keydown", onKey, true);
        document.addEventListener("focusin", onFocus);
        return () => {
            document.removeEventListener("keydown", onKey, true);
            document.removeEventListener("focusin", onFocus);
            const index = stack.indexOf(modal);
            if (index >= 0)
                stack.splice(index, 1);
            reconcileBackground();
            if (opener instanceof HTMLElement &&
                opener.isConnected &&
                !opener.closest("[inert]"))
                opener.focus();
        };
    }, [open, ref]);
}
