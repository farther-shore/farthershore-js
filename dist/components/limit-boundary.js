"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsLimitBoundary + useLimitHandler — an OPT-IN global limit surface. Mount the
// boundary once under <FartherShoreRoot> and any descendant can `report(err)` a
// caught limit block; the boundary renders the right prompt in an
// accessible dialog (UpgradePrompt for an actionable plan limit). If you never mount the boundary,
// `useLimitHandler().report()` is a no-op — nothing changes for a dev who
// doesn't opt in.
import { createContext, useCallback, useContext, useMemo, useRef, useState, } from "react";
import { useDialogFocus } from "./use-dialog-focus.js";
import { cx } from "./_internal.js";
import { UpgradePrompt } from "./upgrade-prompt.js";
const NOOP_HANDLER = { report: () => { } };
const LimitBoundaryContext = createContext(null);
/**
 * The global limit handler. `report(err)` surfaces the boundary's prompt; with
 * no boundary mounted it's a no-op, so wiring a `catch` to it is always safe:
 *
 * @example
 * ```ts
 * const limits = useLimitHandler();
 * try { await fs.route.post("/jobs", payload); }
 * catch (err) {
 *   if (err instanceof LimitExceededError) limits.report(err);
 *   else throw err;
 * }
 * ```
 */
export function useLimitHandler() {
    return useContext(LimitBoundaryContext) ?? NOOP_HANDLER;
}
/**
 * Shows an upgrade prompt in a dialog whenever code inside it reports a
 * plan limit. Mount it once around your app; nothing changes until a limit
 * is reported. The dialog takes focus and closes on Escape, a backdrop
 * click, or a successful upgrade.
 *
 * Report a caught `LimitExceededError` through the limit handler hook. With
 * no boundary mounted, reporting does nothing, so it is always safe to call.
 *
 * @param props - Your app and an optional dialog class name.
 * @category Usage
 * @example Mount once around the portal
 * ```tsx
 * import type { ReactNode } from "react";
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import {
 *   FartherShoreRoot,
 *   FsLimitBoundary,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function Portal({ children }: { children: ReactNode }) {
 *   return (
 *     <FartherShoreRoot client={client}>
 *       <FsLimitBoundary>{children}</FsLimitBoundary>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 */
export function FsLimitBoundary({ children, className }) {
    const [active, setActive] = useState(null);
    const dialogRef = useRef(null);
    const handler = useMemo(() => ({ report: (error) => setActive(error) }), []);
    const dismiss = useCallback(() => setActive(null), []);
    useDialogFocus(active !== null, dialogRef, dismiss);
    return (_jsxs(LimitBoundaryContext.Provider, { value: handler, children: [children, active && (_jsx("div", { className: cx("fs-limit-overlay", className), 
                // Only a click directly on the backdrop dismisses the dialog.
                role: "presentation", onClick: (e) => {
                    if (e.target === e.currentTarget)
                        dismiss();
                }, children: _jsxs("div", { ref: dialogRef, className: "fs-limit-overlay__dialog", role: "dialog", "aria-modal": "true", "aria-label": "Plan limit reached", tabIndex: -1, children: [_jsx("button", { type: "button", className: "fs-btn fs-btn--ghost fs-btn--sm fs-limit-overlay__close", "aria-label": "Dismiss", onClick: dismiss, children: "\u2715" }), _jsx(UpgradePrompt, { error: active, onUpgraded: dismiss })] }) }))] }));
}
