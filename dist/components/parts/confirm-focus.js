"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Keyboard focus through an inline confirm step (WCAG 2.4.3, 4.1.3).
//
// A row's destructive action (Revoke, Rotate, Remove, Delete) swaps its
// buttons for a confirm group, then back, then often removes the row. Each
// swap unmounts the focused button, which drops focus on the page. A Root
// calls `useConfirmFocus()` and wraps its element in what it returns; the row
// and button parts report what happened, and focus goes somewhere sensible
// once the DOM has changed:
//
//   opened    → the confirm group's question (or its first button)
//   cancelled → the button that opened it
//   done      → the action's result (e.g. a new secret), the row itself while
//               it stays, else the next row, the previous one, or the list's
//               heading. The action's own answer decides the announcement: a
//               polite status region says it is done only when it succeeded.
//
// Focus only moves when it was lost (it fell to the page) or is still on the
// control that asked, so a customer who moved on is never pulled back.
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, } from "react";
const ConfirmFocusContext = createContext(null);
/** The surrounding Root's confirm focus, or null outside one. */
export function useConfirmFocusContext() {
    return useContext(ConfirmFocusContext);
}
const asElement = (target) => target instanceof Element ? target : null;
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
/** Focus `el`, making a non-control focusable from script only until focus
 *  leaves it again. */
function land(el) {
    if (!el.matches(FOCUSABLE) && !el.hasAttribute("tabindex")) {
        el.setAttribute("tabindex", "-1");
        el.addEventListener("blur", () => el.removeAttribute("tabindex"), {
            once: true,
        });
    }
    el.focus();
}
function focusLost() {
    const active = document.activeElement;
    return !active || active === document.body;
}
/**
 * Run confirm-step focus for one Root. Returns a wrapper for the Root's
 * element: it provides the focus API to the parts and renders the status
 * region beside the element.
 *
 * @param flow `busy` while an action is out; `failed` when the last one
 *   failed (focus then skips the result: there is no new one).
 */
export function useConfirmFocus(flow) {
    const rows = useRef(new Map());
    const rowRefs = useRef(new Map());
    const listNode = useRef(null);
    const resultNode = useRef(null);
    /** Counts result registrations, so a reused element still reads as new. */
    const results = useRef(0);
    const want = useRef(null);
    /** The data-slot of the button that last opened each row's confirm step. */
    const openers = useRef(new Map());
    const [announcement, setAnnouncement] = useState({ text: "", n: 0 });
    const api = useMemo(() => {
        /** The ids of the rows in the same list as `row`, in document order. */
        const ordered = (row) => [...rows.current.entries()]
            .filter(([, node]) => node.isConnected && node.parentElement === row?.parentElement)
            .sort(([, a], [, b]) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1)
            .map(([id]) => id);
        return {
            row(id) {
                let ref = rowRefs.current.get(id);
                if (!ref) {
                    ref = (node) => {
                        if (node)
                            rows.current.set(id, node);
                        else if (rows.current.get(id)?.isConnected === false)
                            rows.current.delete(id);
                    };
                    rowRefs.current.set(id, ref);
                }
                return ref;
            },
            list(node) {
                listNode.current = node;
            },
            result(node) {
                resultNode.current = node;
                if (node)
                    results.current += 1;
            },
            opened(id, trigger) {
                const source = asElement(trigger);
                openers.current.set(id, source?.getAttribute("data-slot") ?? null);
                want.current = {
                    step: "confirm",
                    id,
                    from: source?.getAttribute("data-slot") ?? null,
                    source,
                };
            },
            cancelled(id, button) {
                want.current = {
                    step: "trigger",
                    id,
                    from: openers.current.get(id) ?? null,
                    source: asElement(button),
                };
            },
            done(id, message, button, outcome) {
                const ids = ordered(rows.current.get(id));
                const at = ids.indexOf(id);
                // Only the action knows whether it worked: an ended run (access
                // withdrawn, another organization) answers not-ok, like a failure.
                void outcome.then((result) => {
                    if (result.ok)
                        setAnnouncement((a) => ({ text: message, n: a.n + 1 }));
                });
                want.current = {
                    step: "done",
                    id,
                    source: asElement(button),
                    next: at >= 0 ? (ids[at + 1] ?? null) : null,
                    prev: at > 0 ? (ids[at - 1] ?? null) : null,
                    resultsSeen: results.current,
                };
            },
        };
    }, []);
    // After every commit: settle a pending request once the DOM has moved on.
    useLayoutEffect(() => {
        const w = want.current;
        if (!w)
            return;
        const neighbour = (next, prev) => [
            next ? rows.current.get(next) : null,
            prev ? rows.current.get(prev) : null,
            listNode.current,
        ].find((node) => node?.isConnected) ?? null;
        if (w.step === "follow") {
            if (w.node.isConnected) {
                if (document.activeElement !== w.node && !focusLost())
                    want.current = null;
                return;
            }
            // The customer moved on, or the list is still reloading: leave it.
            if (!focusLost()) {
                want.current = null;
                return;
            }
            if (flow.busy)
                return;
            // The list came back with the row redrawn: stay on it.
            const again = rows.current.get(w.id);
            if (again?.isConnected) {
                land(again);
                want.current = { ...w, node: again };
                return;
            }
            want.current = null;
            const target = neighbour(w.next, w.prev);
            if (target)
                land(target);
            return;
        }
        const row = rows.current.get(w.id);
        if (w.step === "done") {
            // Still confirming, or waiting for the platform: not done yet.
            if (w.source?.isConnected || flow.busy)
                return;
            want.current = null;
            if (!focusLost())
                return;
            const result = resultNode.current;
            if (!flow.failed &&
                result?.isConnected &&
                results.current !== w.resultsSeen) {
                land(result);
                return;
            }
            if (row?.isConnected) {
                land(row);
                want.current = {
                    step: "follow",
                    id: w.id,
                    node: row,
                    next: w.next,
                    prev: w.prev,
                };
                return;
            }
            const target = neighbour(w.next, w.prev);
            if (target)
                land(target);
            return;
        }
        const free = focusLost() || document.activeElement === w.source;
        if (!free) {
            want.current = null;
            return;
        }
        if (!row?.isConnected)
            return;
        if (w.step === "confirm") {
            const group = row.querySelector('[role="group"][data-slot$="-confirm"]');
            if (!group)
                return;
            want.current = null;
            const question = [...group.children].find((child) => child instanceof HTMLElement &&
                !child.matches("button") &&
                Boolean(child.textContent?.trim()));
            land(question ??
                group.querySelector("button:not(:disabled)") ??
                group);
            return;
        }
        // Cancelled: back to the button that opened it, else the row.
        if (w.source?.isConnected)
            return;
        want.current = null;
        land((w.from &&
            row.querySelector(`[data-slot="${w.from}"]:not(:disabled)`)) ||
            row.querySelector("button:not(:disabled)") ||
            row);
    });
    return (children) => (_jsxs(ConfirmFocusContext.Provider, { value: api, children: [children, _jsx("span", { className: "fs-sr-only", role: "status", "data-fs-confirm-status": "", children: announcement.text ? (_jsx("span", { children: announcement.text }, announcement.n)) : null })] }));
}
