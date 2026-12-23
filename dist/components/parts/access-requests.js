"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// AccessRequests.* — the access-requests inbox as named parts over one flow.
//
//   <AccessRequests.Root canManage>
//     <AccessRequests.LoadError />
//     <AccessRequests.Header />
//     <AccessRequests.ActionError />
//     <AccessRequests.Empty />
//     <AccessRequests.List />
//   </AccessRequests.Root>
//
// Each part shows itself only when it applies, so an arrangement lists them
// all and never branches. `<FsAccessRequestsInbox>` is exactly such an
// arrangement. HEADLESS: stable `.fs-*` classes, `data-slot` and `data-*`
// state, no CSS.
import { createContext, forwardRef, Fragment, useContext, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { accessRequestsInboxParts, } from "../../flows/access-requests-inbox.js";
import { useAccessRequestsInboxFlow, } from "../../react/use-access-requests-inbox-flow.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "AccessRequests", definition: accessRequestsInboxParts });
const { part } = family;
const shown = (x) => x.status === "ready" || x.status === "resolving";
const errorText = (x, code, message) => x.copy.errors[code] ?? message;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (x, props) => shown(x) || x.status === "error"
        ? {
            state: { status: x.status, access: x.access },
            className: x.status === "error" ? undefined : "fs-request-inbox",
            children: props.children,
        }
        : null,
});
const RootInner = forwardRef(function RootInner({ flow, canManage, copy, ...rest }, ref) {
    const inbox = useAccessRequestsInboxFlow({ flow, canManage, copy });
    return (_jsx(family.Provider, { value: inbox, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of an `AccessRequests` arrangement. It runs the inbox flow (or
 * takes one) and provides it to every part below, inside a boundary that
 * contains a part that throws (`crashed` replaces its notice). It renders
 * nothing unless `canManage` is passed, while loading, or when the inbox
 * does not apply.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Access requests", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "AccessRequests.Root";
/* ── Parts ─────────────────────────────────────────────────────── */
const LoadError = part("load-error", {
    tag: "p",
    displayName: "LoadError",
    className: "fs-error",
    use: (x, props) => x.status === "error" && x.error
        ? {
            state: { code: x.error.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ?? errorText(x, x.error.code, x.copy.loadError),
        }
        : null,
});
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (x, props) => shown(x) ? { children: props.children ?? x.copy.title } : null,
});
const Header = part("header", {
    tag: "div",
    displayName: "Header",
    className: "fs-card__head",
    use: (x, props) => shown(x) ? { children: props.children ?? _jsx(Title, {}) } : null,
});
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: (x, props) => shown(x) && x.errors.action
        ? {
            state: { code: x.errors.action.code },
            props: { "aria-live": "polite" },
            children: props.children ??
                errorText(x, x.errors.action.code, x.errors.action.message),
        }
        : null,
});
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: (x, props) => shown(x) && x.data.pending.length === 0
        ? { children: props.children ?? x.copy.empty }
        : null,
});
const ListElement = part("list", {
    tag: "ul",
    displayName: "List",
    className: "fs-rows",
    use: (x, props) => {
        if (!shown(x) || x.data.pending.length === 0)
            return null;
        const renderRequest = props.children;
        return {
            children: x.data.pending.map((request) => (_jsx(Fragment, { children: renderRequest ? (renderRequest(request)) : (_jsx(Request, { requestId: request.id })) }, request.id))),
        };
    },
});
const List = ListElement;
/* ── One request ───────────────────────────────────────────────── */
const RequestContext = createContext(null);
function useRowRequest(x, partName) {
    const id = useContext(RequestContext);
    if (id === null) {
        throw new FartherShoreConfigError(`<AccessRequests.${partName}> must be used inside <AccessRequests.Request>.`);
    }
    return x.data.pending.find((request) => request.id === id) ?? null;
}
const rowPending = (x, id) => x.pending?.id === id;
const Request = part("request", {
    tag: "li",
    displayName: "Request",
    className: "fs-row",
    own: ["requestId"],
    use: (x, props) => {
        const request = x.data.pending.find((r) => r.id === props.requestId);
        if (!request)
            return null;
        return {
            state: { pending: rowPending(x, request.id) },
            children: (_jsx(RequestContext.Provider, { value: request.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RequestSummary, {}), _jsx(RequestActions, {})] })) })),
        };
    },
});
const RequestSummary = part("request-summary", {
    tag: "span",
    displayName: "RequestSummary",
    className: "fs-row__main",
    use: (x, props) => {
        const request = useRowRequest(x, "RequestSummary");
        return (request && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("strong", { children: request.requesterLabel }), request.requesterEmail &&
                        request.requesterEmail !== request.requesterLabel
                        ? ` (${request.requesterEmail})`
                        : null, " ", x.copy.wants, " ", _jsx("code", { className: "fs-code-inline", children: request.permission }), request.note ? (_jsx("span", { className: "fs-muted fs-row__label", children: request.note })) : null] })),
        });
    },
});
const RequestActions = part("request-actions", {
    tag: "span",
    displayName: "RequestActions",
    className: "fs-row__actions",
    use: (x, props) => {
        const request = useRowRequest(x, "RequestActions");
        return (request && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ApproveButton, {}), _jsx(DenyButton, {})] })),
        });
    },
});
const ApproveButton = part("approve-button", {
    tag: "button",
    displayName: "ApproveButton",
    className: "fs-btn fs-btn--cta fs-btn--sm",
    use: (x, props) => {
        const request = useRowRequest(x, "ApproveButton");
        if (!request)
            return null;
        const pending = rowPending(x, request.id);
        // One decision at a time: the flow answers "busy" while another
        // request's is being sent.
        const disabled = !x.can.approve || x.pending !== null;
        return {
            state: { disabled, pending: pending && x.pending?.action === "approve" },
            props: {
                type: "button",
                disabled,
                onClick: () => void x.actions.approve({ requestId: request.id }),
            },
            children: props.children ?? x.copy.approve,
        };
    },
});
const DenyButton = part("deny-button", {
    tag: "button",
    displayName: "DenyButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (x, props) => {
        const request = useRowRequest(x, "DenyButton");
        if (!request)
            return null;
        const pending = rowPending(x, request.id);
        const disabled = !x.can.deny || x.pending !== null;
        return {
            state: {
                disabled,
                pending: pending && x.pending?.action === "deny",
                destructive: true,
            },
            props: {
                type: "button",
                disabled,
                onClick: () => void x.actions.deny({ requestId: request.id }),
            },
            children: props.children ?? x.copy.deny,
        };
    },
});
/**
 * The access-requests inbox as parts you arrange yourself. Put any of them
 * under `AccessRequests.Root`; leave one out and that piece is simply
 * absent. Every part takes `className`, DOM props, a ref and `render`, and
 * always carries `data-slot="access-requests-<part>"` plus its state as
 * `data-*`.
 *
 * Inside a read-only gate the buttons are disabled, exactly as in
 * `<FsAccessRequestsInbox>`, which is itself an arrangement of these parts.
 *
 * @category Access
 * @example Approve only
 * ```tsx
 * import { AccessRequests } from "@farthershore/farthershore-js/components";
 *
 * export function ApproveRequests() {
 *   return (
 *     <AccessRequests.Root canManage>
 *       <AccessRequests.Header />
 *       <AccessRequests.Empty />
 *       <AccessRequests.List>
 *         {(request) => (
 *           <AccessRequests.Request requestId={request.id}>
 *             <AccessRequests.RequestSummary />
 *             <AccessRequests.ApproveButton />
 *           </AccessRequests.Request>
 *         )}
 *       </AccessRequests.List>
 *     </AccessRequests.Root>
 *   );
 * }
 * ```
 */
export const AccessRequests = {
    Root,
    LoadError,
    Header,
    Title,
    ActionError,
    Empty,
    List,
    Request,
    RequestSummary,
    RequestActions,
    ApproveButton,
    DenyButton,
};
