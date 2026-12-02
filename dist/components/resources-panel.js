"use client";
import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// ResourcesPanel — a standalone card over a product-declared, quota-counted
// resource. Lists the subscriber's records, creates one, deletes one, and when
// a create hits the plan cap it renders the <UpgradePrompt> inline (the whole
// quota → upgrade loop, zero host glue). Built on useResourcesList(); drop it
// under <FartherShoreRoot>.
import { useState } from "react";
import { useResourcesList } from "../react/index.js";
import { useResourceCap } from "../react/use-upgrade.js";
import { FartherShoreConfigError, LimitExceededError, toPublicMessage, } from "../errors/index.js";
import { cx } from "./_internal.js";
import { makeSafe } from "./safe.js";
import { UpgradePrompt } from "./upgrade-prompt.js";
import { FsSkeletonGroup } from "./skeleton.js";
import { useConfirmFocus, useConfirmFocusContext, } from "./parts/confirm-focus.js";
/** Hands the confirm-focus API (provided by the wrapper) to its render. */
function WithFocus({ children, }) {
    const focus = useConfirmFocusContext();
    if (!focus)
        throw new FartherShoreConfigError("WithFocus needs useConfirmFocus above it.");
    return _jsx(_Fragment, { children: children(focus) });
}
/** @param props The resource to manage and optional rendering overrides. */
function ResourcesPanelImpl({ resourceName, makePayload, renderItem, className, }) {
    const { data, isLoading, error, create, remove } = useResourcesList(resourceName);
    const cap = useResourceCap(resourceName);
    const count = data?.length ?? 0;
    const atCap = cap !== null && count >= cap;
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState(null);
    const [limitError, setLimitError] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const wrap = useConfirmFocus({
        busy: deleting,
        failed: actionError !== null,
    });
    async function onCreate() {
        setBusy(true);
        setActionError(null);
        setLimitError(null);
        try {
            await create(makePayload ? makePayload() : {});
        }
        catch (err) {
            if (err instanceof LimitExceededError) {
                setLimitError(err);
            }
            else {
                setActionError(toPublicMessage(err, "We couldn't create it. Please try again."));
            }
        }
        finally {
            setBusy(false);
        }
    }
    async function onDelete(id) {
        setActionError(null);
        setDeleting(true);
        try {
            await remove(id);
            return { ok: true };
        }
        catch (err) {
            // A failed delete must surface, not vanish as an unhandled rejection.
            setActionError(toPublicMessage(err, "We couldn't delete it. Please try again."));
            return { ok: false };
        }
        finally {
            setConfirming(null);
            setDeleting(false);
        }
    }
    return wrap(_jsx(WithFocus, { children: (focus) => (_jsxs("section", { className: cx("fs-card", className), children: [_jsxs("div", { className: "fs-card__head", children: [_jsxs("h3", { className: "fs-card__title", tabIndex: -1, ref: focus.list, children: [resourceName, cap !== null && (_jsxs("span", { className: "fs-muted fs-card__subtitle", children: [" ", count, " / ", cap] }))] }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", disabled: busy || atCap, onClick: () => void onCreate(), children: busy ? "Creating…" : "New" })] }), actionError && (_jsx("p", { className: "fs-error fs-card__note", role: "alert", children: actionError })), limitError && _jsx(UpgradePrompt, { error: limitError }), isLoading ? (_jsx(FsSkeletonGroup, { lines: 2 })) : error ? (_jsx("p", { className: "fs-error", children: toPublicMessage(error, "We couldn't load this list. Please try again.") })) : data && data.length > 0 ? (_jsx("ul", { className: "fs-rows", children: data.map((record) => {
                        const label = renderItem ? renderItem(record) : record.id;
                        return (_jsxs("li", { className: "fs-row", tabIndex: -1, ref: focus.row(record.id), children: [_jsx("span", { className: "fs-row__main", children: label }), confirming === record.id ? (_jsxs("span", { className: "fs-row__actions", role: "group", "aria-label": `Confirm deleting ${label}`, "data-slot": "resources-delete-confirm", children: [_jsxs("span", { children: ["Delete ", label, "?"] }), _jsx("button", { type: "button", className: "fs-linkbtn fs-linkbtn--danger", "data-slot": "resources-delete-confirm-button", "aria-disabled": deleting || undefined, onClick: (event) => {
                                                if (deleting)
                                                    return;
                                                focus.done(record.id, `${label} deleted`, event.currentTarget, onDelete(record.id));
                                            }, children: "Confirm" }), _jsx("button", { type: "button", className: "fs-linkbtn", "data-slot": "resources-delete-cancel", "aria-disabled": deleting || undefined, onClick: (event) => {
                                                // The delete is already on its way: backing out
                                                // now would only pretend it was cancelled.
                                                if (deleting)
                                                    return;
                                                focus.cancelled(record.id, event.currentTarget);
                                                setConfirming(null);
                                            }, children: "Cancel" })] })) : (_jsx("span", { className: "fs-row__actions", children: _jsx("button", { type: "button", className: "fs-linkbtn fs-linkbtn--danger", "data-slot": "resources-delete", "aria-label": `Delete ${label}`, onClick: (event) => {
                                            focus.opened(record.id, event.currentTarget);
                                            setConfirming(record.id);
                                        }, children: "Delete" }) }))] }, record.id));
                    }) })) : (_jsxs("p", { className: "fs-muted", children: ["No ", resourceName, " yet."] }))] })) }));
}
/**
 * Lists the customer's records of one resource you declare, with buttons to
 * create and delete records. When a create is refused by the plan's limit,
 * an upgrade prompt appears inline, and once the cap is reached the create
 * button is disabled.
 *
 * @example
 * ```tsx
 * import { ResourcesPanel } from "@farthershore/farthershore-js/components";
 *
 * export function ProjectsPage() {
 *   return (
 *     <ResourcesPanel
 *       resourceName="projects"
 *       makePayload={() => ({ name: "Untitled project" })}
 *       renderItem={(record) => `Project ${record.id}`}
 *     />
 *   );
 * }
 * ```
 * @category Usage
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page. Wrapped in
// THIS module rather than the barrel so `export { ResourcesPanel }` stays a pure
// re-export and the components barrel remains tree-shakeable.
export const ResourcesPanel = makeSafe("Resources", ResourcesPanelImpl);
