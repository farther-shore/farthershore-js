"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// AccessDenial.* — telling a signed-in member their role lacks a permission,
// as named parts.
//
//   <AccessDenial.Root requiredPermission="audit_log:read"
//                      onRequestAccess={…}>  // no children: all of these
//     <AccessDenial.Title />
//     <AccessDenial.Body />            // what is missing and who can grant it
//     <AccessDenial.Denied />          // when the last request was denied
//     <AccessDenial.Actions>           // only while a request can be sent
//       <AccessDenial.RequestButton /> // only with onRequestAccess
//       <AccessDenial.Error />         // when it did not go through
//     </AccessDenial.Actions>
//     <AccessDenial.Sent />            // after the request went through
//   </AccessDenial.Root>
//
// The permission axis never upsells: the member's plan allows the surface,
// their role does not. For plan limits use `UpgradePrompt`.
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, } from "react";
import { defineParts } from "../../flows/kit/index.js";
import { SafeBoundary } from "../safe.js";
import { landIfLost, pendingButtonProps, watchMovedOn, } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
export const accessDenialParts = defineParts("access-denial", {
    root: ["page", "request"],
    title: [],
    body: [],
    permission: [],
    denied: [],
    actions: [],
    requestButton: ["pending"],
    sent: [],
    error: [],
});
export const accessDenialCopy = Object.freeze({
    title: "You don't have access to this",
    bodyBefore: "Your role doesn't include the ",
    bodyAfter: " permission. An organization owner or admin can grant it.",
    bodyUnknown: "Your role doesn't allow this. An organization owner or admin can grant access.",
    request: "Request access",
    requesting: "Sending…",
    sent: "Request sent — an owner will review it.",
    denied: "Your request was denied.",
    askAgain: "Ask again",
    error: "Couldn't send the request — try again.",
});
const family = createPartFamily({ displayName: "AccessDenial", definition: accessDenialParts });
const { part } = family;
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card fs-access-denied",
    own: ["variant"],
    use: ({ canRequest }, props) => {
        const page = (props.variant ?? "page") === "page";
        return {
            state: { page, request: canRequest },
            className: page ? "fs-access-denied--page" : undefined,
            props: { role: "alert" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Title, {}), _jsx(Body, {}), _jsx(Denied, {}), _jsxs(Actions, { children: [_jsx(RequestButton, {}), _jsx(ErrorPart, {})] }), _jsx(Sent, {})] })),
        };
    },
});
const RootInner = forwardRef(function RootInner({ requiredPermission, onRequestAccess, requested = false, denied = false, copy, ...rest }, ref) {
    const [request, setRequest] = useState("idle");
    // A second press before the first settles sends nothing more.
    const inFlight = useRef(false);
    // The section the request was made from: the button leaves once the
    // request goes through, so focus moves to the confirmation (WCAG 2.4.3).
    const from = useRef(null);
    // Whether the customer moved on while the request was out: then the
    // confirmation does not pull them back.
    const watch = useRef(null);
    useEffect(() => () => watch.current?.stop(), []);
    useLayoutEffect(() => {
        if (request !== "sent")
            return;
        const root = from.current;
        from.current = null;
        const moved = watch.current;
        watch.current = null;
        moved?.stop();
        if (moved?.movedOn())
            return;
        landIfLost(root?.querySelector('[data-slot="access-denial-sent"]') ??
            root?.querySelector('[data-slot="access-denial-title"]'));
    }, [request]);
    // Once `requested` reports the request, it decides what shows: a later
    // denial must not stay hidden behind this one's confirmation.
    useEffect(() => {
        if (requested && request === "sent")
            setRequest("idle");
    }, [requested, request]);
    const requestAccess = (event) => {
        if (!onRequestAccess || inFlight.current)
            return;
        const button = event?.currentTarget;
        from.current =
            button instanceof Element
                ? button.closest('[data-slot="access-denial-root"]')
                : null;
        watch.current?.stop();
        watch.current = watchMovedOn(button instanceof Element ? button : null);
        inFlight.current = true;
        setRequest("sending");
        Promise.resolve()
            .then(() => onRequestAccess())
            .then(() => setRequest("sent"), () => setRequest("error"))
            .finally(() => {
            inFlight.current = false;
        });
    };
    return (_jsx(family.Provider, { value: {
            requiredPermission: requiredPermission ?? null,
            canRequest: onRequestAccess !== undefined,
            request: requested ? "sent" : request,
            denied: denied && !requested && request !== "sent",
            requestAccess,
            copy: { ...accessDenialCopy, ...copy },
        }, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Access", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "AccessDenial.Root";
const Title = part("title", {
    tag: "h2",
    displayName: "Title",
    className: "fs-access-denied__title",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
/** What is missing and who can grant it. */
const Body = part("body", {
    tag: "p",
    displayName: "Body",
    className: "fs-muted fs-access-denied__body",
    use: ({ requiredPermission, copy }, props) => ({
        children: props.children ??
            (requiredPermission ? (_jsxs(_Fragment, { children: [copy.bodyBefore, _jsx(Permission, {}), copy.bodyAfter] })) : (copy.bodyUnknown)),
    }),
});
/** The missing permission's name. */
const Permission = part("permission", {
    tag: "code",
    displayName: "Permission",
    className: "fs-access-denied__permission",
    use: ({ requiredPermission }, props) => requiredPermission
        ? { children: props.children ?? requiredPermission }
        : null,
});
/** That the last request was denied. */
const Denied = part("denied", {
    tag: "p",
    displayName: "Denied",
    className: "fs-access-denied__denied",
    use: ({ denied, copy }, props) => denied ? { children: props.children ?? copy.denied } : null,
});
/** Holds the request button and its error. Renders nothing without
 *  `onRequestAccess` or once the request went through, so no empty box is
 *  left behind. */
const Actions = part("actions", {
    tag: "div",
    displayName: "Actions",
    className: "fs-access-denied__actions",
    use: ({ canRequest, request }, props) => canRequest && request !== "sent" ? { children: props.children } : null,
});
/** Asks for access. Renders nothing without `onRequestAccess` or once sent. */
const RequestButton = part("requestButton", {
    tag: "button",
    displayName: "RequestButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: ({ canRequest, request, denied, requestAccess, copy }, props) => canRequest && request !== "sent"
        ? {
            state: { pending: request === "sending" },
            props: {
                ...pendingButtonProps(request === "sending", false, requestAccess),
                "aria-busy": request === "sending" || undefined,
            },
            children: props.children ??
                (request === "sending"
                    ? copy.requesting
                    : denied
                        ? copy.askAgain
                        : copy.request),
        }
        : null,
});
/** The confirmation once the request went through. */
const Sent = part("sent", {
    tag: "p",
    displayName: "Sent",
    className: "fs-access-denied__sent",
    use: ({ request, copy }, props) => request === "sent" ? { children: props.children ?? copy.sent } : null,
});
/** A retryable error when the request did not go through. */
const ErrorPart = part("error", {
    tag: "span",
    displayName: "Error",
    className: "fs-access-denied__error",
    use: ({ request, copy }, props) => request === "error" ? { children: props.children ?? copy.error } : null,
});
/**
 * Telling a signed-in member their role lacks a permission, as parts you
 * arrange yourself: a title, what is missing and who can grant it, and an
 * optional request-access button with its confirmation and error.
 * `<AccessDenial.Root />` with no children renders them all. Every part takes
 * `className`, DOM props, a ref and `render`, and carries its `data-slot`.
 *
 * @category Access
 * @example A short inline denial
 * ```tsx
 * import { AccessDenial } from "@farthershore/farthershore-js/components";
 *
 * export function ReportsDenied() {
 *   return (
 *     <AccessDenial.Root variant="inline" requiredPermission="reports:read">
 *       <AccessDenial.Body />
 *     </AccessDenial.Root>
 *   );
 * }
 * ```
 */
export const AccessDenial = {
    Root,
    Title,
    Body,
    Permission,
    Denied,
    Actions,
    RequestButton,
    Sent,
    Error: ErrorPart,
};
