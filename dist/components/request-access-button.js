"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// RequestAccessButton — one press asks for one missing permission. The small
// form of <AccessDenied>, for beside a control the member cannot use.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePermissionRequest } from "../react/use-permission-request.js";
import { accessDenialCopy } from "./parts/access-denial.js";
import { landIfLost, pendingButtonProps, watchMovedOn, } from "./parts/confirm-focus.js";
/**
 * A button that asks the organization's owners and admins for one permission
 * the signed-in member lacks. Once a request is open it says so instead, also
 * after a reload. If the last request was denied, it says that and offers to ask
 * again. It renders nothing when the member holds the permission or the
 * business does not use roles.
 *
 * @param props - The permission, and optional text.
 * @category Access
 * @example Beside a disabled control
 * ```tsx
 * import {
 *   RequestAccessButton,
 *   usePermissionAction,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function ExportReports() {
 *   const { disabled } = usePermissionAction("reports:export");
 *   return (
 *     <>
 *       <button type="button" disabled={disabled}>
 *         Export
 *       </button>
 *       <RequestAccessButton permission="reports:export" />
 *     </>
 *   );
 * }
 * ```
 */
export function RequestAccessButton({ permission, label, className, }) {
    const access = usePermissionRequest(permission);
    const [sending, setSending] = useState(false);
    const [failed, setFailed] = useState(false);
    // The button leaves once its request is open, so focus moves to the
    // confirmation, unless the member moved on meanwhile (WCAG 2.4.3).
    const confirmation = useRef(null);
    const watch = useRef(null);
    const stopWatching = () => {
        const pressed = watch.current;
        watch.current = null;
        pressed?.stop();
        return pressed;
    };
    useEffect(() => () => void stopWatching(), []);
    useLayoutEffect(() => {
        if (access.status !== "requested")
            return;
        const pressed = stopWatching();
        if (pressed && !pressed.movedOn())
            landIfLost(confirmation.current);
    }, [access.status]);
    if (access.status === "requested")
        return (_jsx("p", { ref: confirmation, role: "status", className: "fs-access-denied__sent", children: accessDenialCopy.sent }));
    const denied = access.status === "denied";
    if (access.status !== "available" && !denied)
        return null;
    const ask = async (button) => {
        stopWatching();
        watch.current = watchMovedOn(button);
        setSending(true);
        setFailed(false);
        try {
            await access.request();
        }
        catch {
            stopWatching();
            setFailed(true);
        }
        finally {
            setSending(false);
        }
    };
    return (_jsxs("span", { className: "fs-access-denied__actions", children: [denied ? (_jsx("span", { role: "status", className: "fs-access-denied__denied", children: accessDenialCopy.denied })) : null, _jsx("button", { type: "button", className: `fs-btn fs-btn--outline fs-btn--sm ${className ?? ""}`, ...pendingButtonProps(sending, false, (event) => void ask(event.currentTarget)), "aria-busy": sending || undefined, children: sending
                    ? accessDenialCopy.requesting
                    : (label ??
                        (denied ? accessDenialCopy.askAgain : accessDenialCopy.request)) }), failed ? (_jsx("span", { role: "alert", className: "fs-access-denied__error", children: accessDenialCopy.error })) : null] }));
}
