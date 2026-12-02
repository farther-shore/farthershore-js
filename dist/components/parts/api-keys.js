"use client";
import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// ApiKeys.* — the API keys surface as named parts over one flow.
//
//   <ApiKeys.Root>
//     <ApiKeys.Reveal />
//     <ApiKeys.ActionError />
//     <ApiKeys.Section>
//       <ApiKeys.Heading />
//       <ApiKeys.CreateButton />
//       <ApiKeys.Loading />
//       <ApiKeys.Error />
//       <ApiKeys.List>{(key) => <ApiKeys.Row keyId={key.id} />}</ApiKeys.List>
//       <ApiKeys.Empty />
//     </ApiKeys.Section>
//     <ApiKeys.ServiceAccounts>
//       <ApiKeys.ServiceAccountsHeading />
//       <ApiKeys.Notice />
//       <ApiKeys.ServiceAccountForm />
//       <ApiKeys.ServiceAccountsError />
//       <ApiKeys.ServiceAccountsLoading />
//       <ApiKeys.ServiceAccountsEmpty />
//       <ApiKeys.ServiceAccountsList />
//       <ApiKeys.Approvals />
//     </ApiKeys.ServiceAccounts>
//   </ApiKeys.Root>
//
// Arrange them, drop one, or swap one's element with `render`. Each part shows
// itself only when it applies (`Reveal` while a new secret is on screen,
// `Empty` when there are no keys, `RevokeConfirm` while confirming), so an
// arrangement lists them all and never branches. `<ApiKeysPanel>` is exactly
// such an arrangement. HEADLESS: stable `.fs-*` classes, `data-slot` and
// `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useCallback, useContext, useState, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { apiKeysParts, } from "../../flows/api-keys.js";
import { useApiKeysFlow, } from "../../react/use-api-keys-flow.js";
import { PersonalKeyIcon, ServiceKeyIcon } from "../_internal.js";
import { FsChoosePlanPrompt } from "../choose-plan-prompt.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { refocusAfterRemoval, useConfirmFocus, useConfirmFocusContext, } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "ApiKeys",
    definition: apiKeysParts,
});
const { part } = family;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "div",
    displayName: "Root",
    className: "fs-keys",
    use: (keys, props) => ({
        state: { status: keys.status, access: keys.access },
        children: props.children,
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, noPlan, ...rest }, ref) {
    const keys = useApiKeysFlow({ flow, copy });
    const withFocus = useConfirmFocus({
        // A refetch after the action hides the list for a moment: still busy.
        busy: keys.pending !== null || keys.loading,
        failed: keys.errors.action !== null,
    });
    if (keys.access === "noPlan") {
        return noPlan !== undefined ? (_jsx(_Fragment, { children: noPlan })) : (_jsx(FsChoosePlanPrompt, { action: "create API keys" }));
    }
    // Still loading, or not allowed: nothing, as the managed panel always has.
    if (keys.access === "denied")
        return null;
    return (_jsx(family.Provider, { value: keys, children: withFocus(_jsx(RootElement, { ref: ref, ...rest })) }));
});
/**
 * The top of an `ApiKeys` arrangement. It runs the keys flow (or takes one),
 * and provides it to every part below. It also carries the three outer
 * guards of the managed panel — a contained notice if a part throws, the
 * `api_keys_panel` access check, and the plan prompt for a customer without a
 * plan. Each can be replaced (`crashed`, `denied`, `noPlan`); none can be
 * removed.
 */
const Root = forwardRef(function Root({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "API keys", renderError: crashed, children: _jsx(PermissionGate, { component: "api_keys_panel", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(RootInner, { ref: ref, ...rest }) }) }));
});
Root.displayName = "ApiKeys.Root";
/* ── The one-time secret ───────────────────────────────────────── */
const Reveal = part("reveal", {
    tag: "div",
    displayName: "Reveal",
    className: "fs-secret",
    use: ({ revealed, copy }, props) => revealed && {
        // Announced when it appears: this value is never shown again.
        props: { role: "status", "aria-live": "polite" },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-secret__label", children: [copy.revealIntro, " ", _jsxs("code", { className: "fs-secret__prefix", children: [revealed.keyPrefix, "\u2026"] }), revealed.label ? ` (${revealed.label})` : "", " ", copy.revealWarning] }), _jsxs("div", { className: "fs-secret__row", children: [_jsx(RevealValue, {}), _jsx(RevealCopyButton, {})] }), _jsx(RevealDismissButton, {})] })),
    },
});
const RevealValue = part("reveal-value", {
    tag: "code",
    displayName: "RevealValue",
    className: "fs-secret__value",
    use: ({ revealed }, props) => revealed && { children: props.children ?? revealed.secret },
});
const RevealCopyButton = part("reveal-copy-button", {
    tag: "button",
    displayName: "RevealCopyButton",
    className: "fs-btn fs-btn--outline fs-btn--sm fs-secret__copy",
    use: ({ revealed, copy }, props) => {
        const [copied, setCopied] = useState(false);
        const focus = useConfirmFocusContext();
        // A new callback per secret: React may keep this button for the next
        // one, and the result must register again to be landed on.
        const resultRef = useCallback((node) => focus?.result(node), [focus, revealed]);
        if (!revealed)
            return null;
        return {
            // A rotate lands focus here: copying the new secret is the next step,
            // and focusing the button does not read the secret aloud.
            ref: resultRef,
            state: { copied },
            props: {
                onClick: () => {
                    void (async () => {
                        try {
                            // No Clipboard API on an insecure page and in some embedded
                            // views; where there is one it may still refuse.
                            if (typeof navigator === "undefined" ||
                                !navigator.clipboard?.writeText)
                                return;
                            await navigator.clipboard.writeText(revealed.secret);
                        }
                        catch {
                            // Not copied: the value stays on screen, selectable.
                            return;
                        }
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 2000);
                    })();
                },
            },
            children: props.children ?? (copied ? copy.copied : copy.copy),
        };
    },
});
const RevealDismissButton = part("reveal-dismiss-button", {
    tag: "button",
    displayName: "RevealDismissButton",
    className: "fs-linkbtn fs-secret__dismiss",
    use: ({ revealed, actions, copy }, props) => revealed && {
        props: {
            onClick: (event) => {
                refocusAfterRemoval(event.currentTarget);
                void actions.dismissReveal();
            },
        },
        children: props.children ?? copy.done,
    },
});
/* ── Errors ────────────────────────────────────────────────────── */
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-keys__note",
    use: ({ errors, copy }, props) => errors.action && {
        state: { code: errors.action.code },
        props: { role: "alert", "aria-live": "polite" },
        children: props.children ??
            copy.errors[errors.action.code] ??
            errors.action.message,
    },
});
/* ── The personal keys section ─────────────────────────────────── */
const Section = part("section", {
    tag: "section",
    displayName: "Section",
    className: "fs-card fs-keys-section fs-keys-section--personal",
    use: ({ loading }, props) => ({
        state: { loading },
        props: {},
        children: props.children,
    }),
});
const Heading = part("heading", {
    tag: "div",
    displayName: "Heading",
    className: "fs-keys-section__heading",
    use: ({ copy }, props) => ({
        // Where focus lands once the last key in the list is gone.
        ref: useConfirmFocusContext()?.list,
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(PersonalKeyIcon, { className: "fs-keys-section__kind" }), _jsxs("div", { children: [_jsx("h3", { className: "fs-card__title", children: copy.title }), _jsx("span", { className: "fs-keys-section__kicker", children: copy.kicker })] })] })),
    }),
});
const Hint = part("hint", {
    tag: "p",
    displayName: "Hint",
    className: "fs-muted fs-keys-section__hint",
    use: ({ copy }, props) => ({ children: props.children ?? copy.hint }),
});
const CreateButton = part("create-button", {
    tag: "button",
    displayName: "CreateButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: ({ can, pending, createForm, actions, copy }, props) => {
        const creating = pending?.action === "create";
        // One action at a time: while any is in flight the flow answers "busy".
        const disabled = pending !== null || !can.create;
        return {
            state: { disabled, pending: creating },
            props: { disabled, onClick: () => void actions.create() },
            children: props.children ??
                (creating
                    ? copy.creating
                    : createForm.memberId
                        ? copy.createForMember
                        : copy.newKey),
        };
    },
});
const MintFor = part("mint-for", {
    tag: "div",
    displayName: "MintFor",
    className: "fs-field fs-keys-section__mintfor",
    use: ({ data, pending, createForm, actions, copy }, props) => {
        if (data.mintForMembers.length === 0)
            return null;
        const disabled = pending?.action === "create";
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-keys-mintfor", children: copy.mintFor }), _jsxs("select", { id: "fs-keys-mintfor", className: "fs-select fs-select--sm", value: createForm.memberId, disabled: disabled, onChange: (event) => void actions.updateCreateForm({ memberId: event.target.value }), children: [_jsx("option", { value: "", children: copy.mintForSelf }), data.mintForMembers.map((member) => (_jsx("option", { value: member.id, children: member.label }, member.id)))] })] })),
        };
    },
});
const PermissionPicker = part("permission-picker", {
    tag: "div",
    displayName: "PermissionPicker",
    className: "fs-keygrant",
    use: ({ data, pending, createForm, actions, copy }, props) => {
        const { enabled, groups } = data.permissionOptions;
        if (!enabled)
            return null;
        const disabled = pending?.action === "create";
        const selected = new Set(createForm.restrictedPermissions);
        const toggle = (permission) => {
            const next = new Set(selected);
            if (next.has(permission))
                next.delete(permission);
            else
                next.add(permission);
            void actions.updateCreateForm({ restrictedPermissions: [...next] });
        };
        return {
            state: { disabled, selected: selected.size },
            children: props.children ??
                (groups.length > 0 && (_jsxs("details", { className: "fs-keygrant__restrict", children: [_jsxs("summary", { className: "fs-keygrant__legend", children: [copy.restrictPermissions, selected.size > 0 ? copy.selectedCount(selected.size) : ""] }), _jsx("p", { className: "fs-muted fs-keygrant__hint", children: copy.restrictPermissionsHint }), groups.map((group) => (_jsxs("fieldset", { className: "fs-keygrant__group", children: [_jsx("legend", { className: "fs-keygrant__legend", children: group.title }), _jsx("div", { className: "fs-keygrant__opts", children: group.permissions.map((permission) => (_jsxs("label", { className: "fs-keygrant__opt", children: [_jsx("input", { type: "checkbox", checked: selected.has(permission), disabled: disabled, onChange: () => toggle(permission) }), _jsx("span", { className: "fs-code-inline", children: permission.split(":")[1] ?? permission })] }, permission))) })] }, group.key)))] }))),
        };
    },
});
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: ({ loading, copy }, props) => loading
        ? {
            props: {
                role: "status",
                "aria-label": copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: ({ loading, error, copy }, props) => !loading && error
        ? {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ??
                copy.errors[error.code] ??
                error.message,
        }
        : null,
});
const scopedKeys = (keys, scope) => scope === "all" ? keys.data.allKeys : keys.data.keys;
const ListElement = part("list", {
    tag: "ul",
    displayName: "List",
    className: "fs-rows",
    own: ["keys"],
    use: (flow, props) => {
        const entries = scopedKeys(flow, props.keys);
        if (flow.loading || flow.error || entries.length === 0)
            return null;
        const renderKey = props.children;
        return {
            children: entries.map((key) => (_jsx(Fragment, { children: renderKey ? renderKey(key) : _jsx(Row, { keyId: key.id }) }, key.id))),
        };
    },
});
const List = ListElement;
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted fs-keys-section__empty",
    own: ["keys"],
    use: (flow, props) => flow.loading || flow.error || scopedKeys(flow, props.keys).length > 0
        ? null
        : { children: props.children ?? flow.copy.empty },
});
const ServiceAccountsNote = part("service-accounts-note", {
    tag: "p",
    displayName: "ServiceAccountsNote",
    className: "fs-muted fs-keys-section__adminnote",
    use: ({ data, copy }, props) => data.serviceAccountsVisible
        ? null
        : { children: props.children ?? copy.serviceAccountsNote },
});
/* ── One key ───────────────────────────────────────────────────── */
const RowContext = createContext(null);
/** The key of the surrounding `<ApiKeys.Row>`, for a row-level part. */
function useRowKey(keys, partName) {
    const keyId = useContext(RowContext);
    if (keyId === null) {
        throw new FartherShoreConfigError(`<ApiKeys.${partName}> must be used inside <ApiKeys.Row>.`);
    }
    return keys.data.allKeys.find((key) => key.id === keyId) ?? null;
}
const confirmingRevoke = (keys, key) => keys.confirming?.action === "revoke" && keys.confirming.id === key.id;
const confirmingRotate = (keys, key) => keys.confirming?.action === "rotateWithConfirm" &&
    keys.confirming.id === key.id;
/** The row is in a confirm step, so its Rotate / Revoke buttons step aside. */
const confirmingKey = (keys, key) => confirmingRevoke(keys, key) || confirmingRotate(keys, key);
const Row = part("row", {
    tag: "li",
    displayName: "Row",
    className: "fs-row fs-key-row",
    own: ["keyId"],
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = keys.data.allKeys.find((entry) => entry.id === props.keyId);
        if (!key)
            return null;
        const kind = key.kind.toLowerCase();
        return {
            ref: focus?.row(key.id),
            state: {
                kind,
                status: key.status,
                confirming: confirmingKey(keys, key),
                pending: keys.pending?.id === key.id,
            },
            className: `fs-key-row--${kind}`,
            children: (_jsx(RowContext.Provider, { value: key.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "fs-row__main", children: [_jsx(Prefix, {}), _jsx(Label, {}), _jsx(Meta, {})] }), _jsxs("span", { className: "fs-row__actions", children: [_jsx(Status, {}), _jsx(RotateButton, {}), _jsx(RevokeButton, {}), _jsx(RotateConfirm, {}), _jsx(RevokeConfirm, {})] })] })) })),
        };
    },
});
const Prefix = part("prefix", {
    tag: "code",
    displayName: "Prefix",
    className: "fs-code-inline",
    use: (keys, props) => {
        const key = useRowKey(keys, "Prefix");
        return key && { children: props.children ?? _jsxs(_Fragment, { children: [key.keyPrefix, "\u2026"] }) };
    },
});
const Label = part("label", {
    tag: "span",
    displayName: "Label",
    className: "fs-muted fs-row__label",
    use: (keys, props) => {
        const key = useRowKey(keys, "Label");
        return key?.label ? { children: props.children ?? key.label } : null;
    },
});
const Meta = part("meta", {
    tag: "span",
    displayName: "Meta",
    className: "fs-key-row__meta",
    use: (keys, props) => {
        const key = useRowKey(keys, "Meta");
        return (key && {
            children: props.children ?? (_jsxs(_Fragment, { children: [key.forOther && key.boundLabel && (_jsx("span", { className: "fs-tag fs-tag--info fs-key-row__for", children: keys.copy.forMember(key.boundLabel) })), key.minterLabel && (_jsx("span", { className: "fs-muted fs-key-row__creator", children: keys.copy.addedBy(key.minterLabel) }))] })),
        });
    },
});
const Status = part("status", {
    tag: "span",
    displayName: "Status",
    className: "fs-tag",
    use: (keys, props) => {
        const key = useRowKey(keys, "Status");
        return (key && {
            state: { status: key.status },
            className: key.active ? "fs-tag--ok" : "fs-tag--muted",
            children: props.children ?? key.status,
        });
    },
});
/** Another action is in flight. The flow runs one at a time and answers
 *  "busy" to the rest, so a button that would start one is disabled. */
const held = (keys) => keys.pending !== null;
const RotateButton = part("rotate-button", {
    tag: "button",
    displayName: "RotateButton",
    className: "fs-linkbtn",
    own: ["confirm"],
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RotateButton");
        if (!key || !key.active || confirmingKey(keys, key))
            return null;
        const asks = props.confirm === true;
        const disabled = held(keys) || (asks ? !keys.can.rotateWithConfirm : !keys.can.rotate);
        return {
            state: {
                disabled,
                pending: keys.pending?.action === "rotate" && keys.pending.id === key.id,
                destructive: true,
                confirm: asks,
            },
            props: {
                disabled,
                "aria-label": keys.copy.rotateKey(key.displayLabel),
                onClick: (event) => {
                    if (asks) {
                        focus?.opened(key.id, event.currentTarget);
                        void keys.actions.rotateWithConfirm({ keyId: key.id });
                    }
                    else {
                        const outcome = keys.actions.rotate({ keyId: key.id });
                        focus?.done(key.id, keys.copy.keyRotated(key.displayLabel), null, outcome);
                    }
                },
            },
            children: props.children ?? keys.copy.rotate,
        };
    },
});
const RevokeButton = part("revoke-button", {
    tag: "button",
    displayName: "RevokeButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RevokeButton");
        if (!key || !key.active || confirmingKey(keys, key))
            return null;
        const disabled = held(keys) || !keys.can.revoke;
        return {
            state: { disabled, destructive: true, confirm: true },
            props: {
                disabled,
                "aria-label": keys.copy.revokeKey(key.displayLabel),
                // Asks first: the flow moves to its confirm step.
                onClick: (event) => {
                    focus?.opened(key.id, event.currentTarget);
                    void keys.actions.revoke({ keyId: key.id });
                },
            },
            children: props.children ?? keys.copy.revoke,
        };
    },
});
/** A confirm button is disabled exactly when `confirm` would be refused:
 *  the viewer may no longer do what was asked, or another action is out. */
const confirmRefused = (keys) => !keys.can.confirm || keys.pending !== null;
const RevokeConfirm = part("revoke-confirm", {
    tag: "span",
    displayName: "RevokeConfirm",
    className: "fs-key-row__confirm",
    use: (keys, props) => {
        const key = useRowKey(keys, "RevokeConfirm");
        if (!key || !key.active || !confirmingRevoke(keys, key))
            return null;
        return {
            props: { role: "group", "aria-label": keys.copy.confirmRevokeGroup },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted fs-key-row__confirm-q", children: keys.copy.revokeQuestion }), _jsx(RevokeConfirmButton, {}), _jsx(RevokeCancelButton, {})] })),
        };
    },
});
const RevokeConfirmButton = part("revoke-confirm-button", {
    tag: "button",
    displayName: "RevokeConfirmButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RevokeConfirmButton");
        if (!key || !confirmingRevoke(keys, key))
            return null;
        return {
            state: { destructive: true },
            props: {
                disabled: confirmRefused(keys),
                "aria-label": keys.copy.confirmRevokeKey(key.displayLabel),
                onClick: (event) => {
                    const outcome = keys.actions.confirm();
                    focus?.done(key.id, keys.copy.keyRevoked(key.displayLabel), event.currentTarget, outcome);
                },
            },
            children: props.children ?? keys.copy.confirm,
        };
    },
});
const RevokeCancelButton = part("revoke-cancel-button", {
    tag: "button",
    displayName: "RevokeCancelButton",
    className: "fs-linkbtn",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RevokeCancelButton");
        if (!key || !confirmingRevoke(keys, key))
            return null;
        return {
            props: {
                onClick: (event) => {
                    focus?.cancelled(key.id, event.currentTarget);
                    void keys.actions.cancel();
                },
            },
            children: props.children ?? keys.copy.cancel,
        };
    },
});
/* ── Rotate behind a confirm step (`<ApiKeys.RotateButton confirm>`) ── */
const RotateConfirm = part("rotate-confirm", {
    tag: "span",
    displayName: "RotateConfirm",
    className: "fs-key-row__confirm",
    use: (keys, props) => {
        const key = useRowKey(keys, "RotateConfirm");
        if (!key || !key.active || !confirmingRotate(keys, key))
            return null;
        return {
            props: { role: "group", "aria-label": keys.copy.confirmRotateGroup },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted fs-key-row__confirm-q", children: keys.copy.rotateQuestion }), _jsx(RotateConfirmButton, {}), _jsx(RotateCancelButton, {})] })),
        };
    },
});
const RotateConfirmButton = part("rotate-confirm-button", {
    tag: "button",
    displayName: "RotateConfirmButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RotateConfirmButton");
        if (!key || !confirmingRotate(keys, key))
            return null;
        return {
            state: { destructive: true },
            props: {
                disabled: confirmRefused(keys),
                "aria-label": keys.copy.confirmRotateKey(key.displayLabel),
                onClick: (event) => {
                    const outcome = keys.actions.confirm();
                    focus?.done(key.id, keys.copy.keyRotated(key.displayLabel), event.currentTarget, outcome);
                },
            },
            children: props.children ?? keys.copy.confirm,
        };
    },
});
const RotateCancelButton = part("rotate-cancel-button", {
    tag: "button",
    displayName: "RotateCancelButton",
    className: "fs-linkbtn",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const key = useRowKey(keys, "RotateCancelButton");
        if (!key || !confirmingRotate(keys, key))
            return null;
        return {
            props: {
                onClick: (event) => {
                    focus?.cancelled(key.id, event.currentTarget);
                    void keys.actions.cancel();
                },
            },
            children: props.children ?? keys.copy.cancel,
        };
    },
});
/* ── Service accounts ──────────────────────────────────────────── */
/** The organization's service accounts are busy with a change of their own:
 *  the section's controls wait, as they always have. */
const serviceAccountsBusy = (keys) => keys.pending?.action === "createServiceAccount" ||
    keys.pending?.action === "rotateServiceAccount" ||
    keys.pending?.action === "revokeServiceAccount";
const Notice = part("notice", {
    tag: "p",
    displayName: "Notice",
    className: "fs-muted fs-keys-section__notice",
    use: ({ notice, copy }, props) => notice && {
        state: { code: notice.code },
        props: { role: "status" },
        children: props.children ?? copy.notices[notice.code](notice.serviceAccountName),
    },
});
const ServiceAccounts = part("service-accounts", {
    tag: "section",
    displayName: "ServiceAccounts",
    className: "fs-card fs-keys-section fs-keys-section--service",
    use: ({ data }, props) => data.serviceAccountsVisible
        ? {
            state: { loading: data.serviceAccountsLoading },
            children: props.children,
        }
        : null,
});
const ServiceAccountsHeading = part("service-accounts-heading", {
    tag: "div",
    displayName: "ServiceAccountsHeading",
    className: "fs-keys-section__heading",
    use: ({ copy }, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ServiceKeyIcon, { className: "fs-keys-section__kind" }), _jsxs("div", { children: [_jsx("h3", { className: "fs-card__title", children: copy.serviceAccountsTitle }), _jsx("span", { className: "fs-keys-section__kicker", children: copy.serviceAccountsKicker })] })] })),
    }),
});
const ServiceAccountsHint = part("service-accounts-hint", {
    tag: "p",
    displayName: "ServiceAccountsHint",
    className: "fs-muted fs-keys-section__hint",
    use: ({ copy }, props) => ({
        children: props.children ?? copy.serviceAccountsHint,
    }),
});
const ServiceAccountForm = part("service-account-form", {
    tag: "div",
    displayName: "ServiceAccountForm",
    className: "fs-keys-section__create",
    use: (_keys, props) => ({
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ServiceAccountNameField, {}), _jsx(ServiceAccountPermissionPicker, {}), _jsx(ServiceAccountCreateButton, {})] })),
    }),
});
const ServiceAccountNameField = part("service-account-name-field", {
    tag: "div",
    displayName: "ServiceAccountNameField",
    className: "fs-field",
    use: (keys, props) => {
        const disabled = serviceAccountsBusy(keys);
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-svc-acct-name", children: keys.copy.newServiceAccount }), _jsx("input", { id: "fs-svc-acct-name", className: "fs-input", type: "text", placeholder: keys.copy.serviceAccountNamePlaceholder, value: keys.serviceAccountForm.name, disabled: disabled, onChange: (event) => void keys.actions.updateServiceAccountForm({
                            name: event.target.value,
                        }) })] })),
        };
    },
});
const ServiceAccountPermissionPicker = part("service-account-permission-picker", {
    tag: "div",
    displayName: "ServiceAccountPermissionPicker",
    className: "fs-keygrant",
    use: (keys, props) => {
        const { enabled, groups } = keys.data.permissionOptions;
        if (!enabled)
            return null;
        const { copy } = keys;
        const disabled = serviceAccountsBusy(keys);
        const selected = new Set(keys.serviceAccountForm.requestedPermissions);
        const toggle = (permission) => {
            const next = new Set(selected);
            if (next.has(permission))
                next.delete(permission);
            else
                next.add(permission);
            void keys.actions.updateServiceAccountForm({
                requestedPermissions: [...next],
            });
        };
        return {
            state: { disabled, selected: selected.size },
            children: props.children ??
                (groups.length > 0 && (_jsxs("details", { className: "fs-keygrant__restrict", children: [_jsxs("summary", { className: "fs-keygrant__legend", children: [copy.requestedPermissions, selected.size > 0 ? copy.selectedCount(selected.size) : ""] }), _jsx("p", { className: "fs-muted fs-keygrant__hint", children: copy.requestedPermissionsHint }), groups.map((group) => (_jsxs("fieldset", { className: "fs-keygrant__group", children: [_jsx("legend", { className: "fs-keygrant__legend", children: group.title }), _jsx("div", { className: "fs-keygrant__opts", children: group.permissions.map((permission) => (_jsxs("label", { className: "fs-keygrant__opt", children: [_jsx("input", { type: "checkbox", checked: selected.has(permission), disabled: disabled, onChange: () => toggle(permission) }), _jsx("span", { className: "fs-code-inline", children: permission.split(":")[1] ?? permission })] }, permission))) })] }, group.key)))] }))),
        };
    },
});
const ServiceAccountCreateButton = part("service-account-create-button", {
    tag: "button",
    displayName: "ServiceAccountCreateButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: (keys, props) => {
        const busy = serviceAccountsBusy(keys);
        const disabled = held(keys) ||
            !keys.can.createServiceAccount ||
            !keys.serviceAccountForm.ready;
        return {
            state: {
                disabled,
                pending: keys.pending?.action === "createServiceAccount",
            },
            props: {
                disabled,
                onClick: () => void keys.actions.createServiceAccount(),
            },
            children: props.children ??
                (busy ? keys.copy.creating : keys.copy.createServiceAccount),
        };
    },
});
const ServiceAccountsError = part("service-accounts-error", {
    tag: "p",
    displayName: "ServiceAccountsError",
    className: "fs-error fs-keys-section__empty",
    use: ({ data, copy }, props) => {
        const error = data.serviceAccountsError;
        return (error && {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ??
                copy.errors[error.code] ??
                error.message,
        });
    },
});
const ServiceAccountsLoading = part("service-accounts-loading", {
    tag: "div",
    displayName: "ServiceAccountsLoading",
    className: "fs-skeleton-group",
    use: ({ data, copy }, props) => data.serviceAccountsLoading
        ? {
            props: {
                role: "status",
                "aria-label": copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ServiceAccountsEmpty = part("service-accounts-empty", {
    tag: "p",
    displayName: "ServiceAccountsEmpty",
    className: "fs-muted fs-keys-section__empty",
    use: ({ data, copy }, props) => data.serviceAccountsLoading || data.serviceAccounts.length > 0
        ? null
        : { children: props.children ?? copy.serviceAccountsEmpty },
});
const ServiceAccountsListElement = part("service-accounts-list", {
    tag: "ul",
    displayName: "ServiceAccountsList",
    className: "fs-svc-accts",
    use: ({ data }, props) => {
        if (data.serviceAccountsLoading || data.serviceAccounts.length === 0)
            return null;
        const renderAccount = props.children;
        return {
            children: data.serviceAccounts.map((account) => (_jsx(Fragment, { children: renderAccount ? (renderAccount(account)) : (_jsx(ServiceAccount, { serviceAccountId: account.id })) }, account.id))),
        };
    },
});
/** Its `children`, when given, render one account. Defaults to
 *  `<ApiKeys.ServiceAccount serviceAccountId={account.id} />`. */
const ServiceAccountsList = ServiceAccountsListElement;
/* ── One service account ───────────────────────────────────────── */
const ServiceAccountContext = createContext(null);
/** The account of the surrounding `<ApiKeys.ServiceAccount>`. */
function useAccount(keys, partName) {
    const id = useContext(ServiceAccountContext);
    if (id === null) {
        throw new FartherShoreConfigError(`<ApiKeys.${partName}> must be used inside <ApiKeys.ServiceAccount>.`);
    }
    return keys.data.serviceAccounts.find((account) => account.id === id) ?? null;
}
/** A service account's id among the rows confirm focus tracks, apart from
 *  key ids. */
const serviceAccountFocusId = (id) => `service-account:${id}`;
const confirmingAccount = (keys, account) => keys.confirming?.action === "revokeServiceAccount" &&
    keys.confirming.id === account.id;
/** The permission chips of an account or a request. */
function permissionChips(permissions, copy, children) {
    return {
        className: permissions.length === 0 ? "fs-muted" : "fs-svc-acct__permissions",
        children: children ??
            (permissions.length === 0
                ? copy.noPermissions
                : permissions.map((permission) => (_jsx("code", { className: "fs-code-inline", children: permission }, permission)))),
    };
}
const ServiceAccount = part("service-account", {
    tag: "li",
    displayName: "ServiceAccount",
    className: "fs-svc-acct",
    own: ["serviceAccountId"],
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const account = keys.data.serviceAccounts.find((entry) => entry.id === props.serviceAccountId);
        if (!account)
            return null;
        return {
            ref: focus?.row(serviceAccountFocusId(account.id)),
            state: {
                state: account.displayState.toLowerCase(),
                confirming: confirmingAccount(keys, account),
                pending: keys.pending?.id === account.id,
            },
            children: (_jsx(ServiceAccountContext.Provider, { value: account.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-svc-acct__head", children: [_jsx(ServiceAccountName, {}), _jsx(ServiceAccountState, {})] }), _jsx(ServiceAccountPermissions, {}), _jsx(ServiceAccountPending, {}), _jsx(ServiceAccountActions, {})] })) })),
        };
    },
});
const ServiceAccountName = part("service-account-name", {
    tag: "span",
    displayName: "ServiceAccountName",
    className: "fs-svc-acct__name",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountName");
        return account && { children: props.children ?? account.name };
    },
});
const ServiceAccountState = part("service-account-state", {
    tag: "span",
    displayName: "ServiceAccountState",
    className: "fs-tag",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountState");
        return (account && {
            state: { state: account.displayState.toLowerCase() },
            className: account.displayState === "ACTIVE" ? "fs-tag--ok" : "fs-tag--muted",
            children: props.children ?? account.displayState,
        });
    },
});
const ServiceAccountPermissions = part("service-account-permissions", {
    tag: "span",
    displayName: "ServiceAccountPermissions",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountPermissions");
        return (account &&
            permissionChips(account.grantedPermissions, keys.copy, props.children));
    },
});
const ServiceAccountPending = part("service-account-pending", {
    tag: "p",
    displayName: "ServiceAccountPending",
    className: "fs-muted fs-svc-acct__pending",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountPending");
        return account?.displayState === "PENDING"
            ? { children: props.children ?? keys.copy.serviceAccountPending }
            : null;
    },
});
const ServiceAccountActions = part("service-account-actions", {
    tag: "span",
    displayName: "ServiceAccountActions",
    className: "fs-row__actions",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountActions");
        return account?.manageable
            ? {
                children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ServiceAccountRotateButton, {}), _jsx(ServiceAccountRevokeButton, {}), _jsx(ServiceAccountRevokeConfirm, {})] })),
            }
            : null;
    },
});
const ServiceAccountRotateButton = part("service-account-rotate-button", {
    tag: "button",
    displayName: "ServiceAccountRotateButton",
    className: "fs-linkbtn",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const account = useAccount(keys, "ServiceAccountRotateButton");
        if (!account?.manageable || confirmingAccount(keys, account))
            return null;
        const disabled = held(keys) || !keys.can.rotateServiceAccount;
        return {
            state: {
                disabled,
                pending: keys.pending?.action === "rotateServiceAccount" &&
                    keys.pending.id === account.id,
                destructive: true,
            },
            props: {
                disabled,
                "aria-label": keys.copy.rotateServiceAccount(account.name),
                onClick: () => {
                    const outcome = keys.actions.rotateServiceAccount({
                        serviceAccountId: account.id,
                    });
                    focus?.done(serviceAccountFocusId(account.id), keys.copy.serviceAccountRotated(account.name), null, outcome);
                },
            },
            children: props.children ?? keys.copy.rotate,
        };
    },
});
const ServiceAccountRevokeButton = part("service-account-revoke-button", {
    tag: "button",
    displayName: "ServiceAccountRevokeButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const account = useAccount(keys, "ServiceAccountRevokeButton");
        if (!account?.manageable || confirmingAccount(keys, account))
            return null;
        const disabled = held(keys) || !keys.can.revokeServiceAccount;
        return {
            state: { disabled, destructive: true, confirm: true },
            props: {
                disabled,
                "aria-label": keys.copy.revokeServiceAccount(account.name),
                // Asks first: the flow moves to its confirm step.
                onClick: (event) => {
                    focus?.opened(serviceAccountFocusId(account.id), event.currentTarget);
                    void keys.actions.revokeServiceAccount({
                        serviceAccountId: account.id,
                    });
                },
            },
            children: props.children ?? keys.copy.revoke,
        };
    },
});
const ServiceAccountRevokeConfirm = part("service-account-revoke-confirm", {
    tag: "span",
    displayName: "ServiceAccountRevokeConfirm",
    // The one element here the monolith left classless. A part always carries
    // a class attribute, so it gets a stable hook like the personal row's.
    className: "fs-svc-acct__confirm",
    use: (keys, props) => {
        const account = useAccount(keys, "ServiceAccountRevokeConfirm");
        if (!account?.manageable || !confirmingAccount(keys, account))
            return null;
        return {
            props: {
                role: "group",
                "aria-label": keys.copy.confirmRevokeServiceAccount(account.name),
            },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ServiceAccountRevokeConfirmButton, {}), _jsx(ServiceAccountRevokeCancelButton, {})] })),
        };
    },
});
const ServiceAccountRevokeConfirmButton = part("service-account-revoke-confirm-button", {
    tag: "button",
    displayName: "ServiceAccountRevokeConfirmButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const account = useAccount(keys, "ServiceAccountRevokeConfirmButton");
        if (!account || !confirmingAccount(keys, account))
            return null;
        return {
            state: { destructive: true },
            props: {
                disabled: confirmRefused(keys),
                onClick: (event) => {
                    const outcome = keys.actions.confirm();
                    focus?.done(serviceAccountFocusId(account.id), keys.copy.serviceAccountRevoked(account.name), event.currentTarget, outcome);
                },
            },
            children: props.children ?? keys.copy.confirm,
        };
    },
});
const ServiceAccountRevokeCancelButton = part("service-account-revoke-cancel-button", {
    tag: "button",
    displayName: "ServiceAccountRevokeCancelButton",
    className: "fs-linkbtn",
    use: (keys, props) => {
        const focus = useConfirmFocusContext();
        const account = useAccount(keys, "ServiceAccountRevokeCancelButton");
        if (!account || !confirmingAccount(keys, account))
            return null;
        return {
            props: {
                onClick: (event) => {
                    focus?.cancelled(serviceAccountFocusId(account.id), event.currentTarget);
                    void keys.actions.cancel();
                },
            },
            children: props.children ?? keys.copy.cancel,
        };
    },
});
/* ── Approval requests ─────────────────────────────────────────── */
const Approvals = part("approvals", {
    tag: "div",
    displayName: "Approvals",
    className: "fs-svc-approvals",
    use: ({ data, copy }, props) => data.approvals.length === 0
        ? null
        : {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("h4", { children: copy.approvalsTitle }), _jsx(ApprovalsList, {})] })),
        },
});
const ApprovalsListElement = part("approvals-list", {
    tag: "ul",
    displayName: "ApprovalsList",
    className: "fs-rows",
    use: ({ data }, props) => {
        if (data.approvals.length === 0)
            return null;
        const renderApproval = props.children;
        return {
            children: data.approvals.map((approval) => (_jsx(Fragment, { children: renderApproval ? (renderApproval(approval)) : (_jsx(Approval, { approvalId: approval.id })) }, approval.id))),
        };
    },
});
/** Its `children`, when given, render one request. Defaults to
 *  `<ApiKeys.Approval approvalId={approval.id} />`. */
const ApprovalsList = ApprovalsListElement;
const ApprovalContext = createContext(null);
/** The request of the surrounding `<ApiKeys.Approval>`. */
function useApproval(keys, partName) {
    const id = useContext(ApprovalContext);
    if (id === null) {
        throw new FartherShoreConfigError(`<ApiKeys.${partName}> must be used inside <ApiKeys.Approval>.`);
    }
    return keys.data.approvals.find((approval) => approval.id === id) ?? null;
}
/** This request is being approved or denied. */
const decidingApproval = (keys, approval) => (keys.pending?.action === "approve" || keys.pending?.action === "deny") &&
    keys.pending.id === approval.id;
const Approval = part("approval", {
    tag: "li",
    displayName: "Approval",
    className: "fs-row fs-svc-approval",
    own: ["approvalId"],
    use: (keys, props) => {
        const approval = keys.data.approvals.find((entry) => entry.id === props.approvalId);
        if (!approval)
            return null;
        const operation = approval.operation.toLowerCase();
        return {
            state: { operation, pending: decidingApproval(keys, approval) },
            children: (_jsx(ApprovalContext.Provider, { value: approval.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "fs-row__main", children: [_jsx("strong", { children: approval.serviceAccount.name }), _jsx("span", { className: "fs-muted", children: keys.copy.approvalRequest(operation) }), _jsx(ApprovalPermissions, {})] }), _jsxs("span", { className: "fs-row__actions", children: [_jsx(ApproveButton, {}), _jsx(DenyButton, {})] })] })) })),
        };
    },
});
const ApprovalPermissions = part("approval-permissions", {
    tag: "span",
    displayName: "ApprovalPermissions",
    use: (keys, props) => {
        const approval = useApproval(keys, "ApprovalPermissions");
        return (approval &&
            permissionChips(approval.requestedPermissions, keys.copy, props.children));
    },
});
const ApproveButton = part("approve-button", {
    tag: "button",
    displayName: "ApproveButton",
    className: "fs-linkbtn",
    use: (keys, props) => {
        const approval = useApproval(keys, "ApproveButton");
        if (!approval)
            return null;
        const deciding = decidingApproval(keys, approval);
        const disabled = held(keys) || !keys.can.approve;
        return {
            state: {
                disabled,
                pending: deciding && keys.pending?.action === "approve",
            },
            props: {
                disabled,
                onClick: () => void keys.actions.approve({ approvalId: approval.id }),
            },
            children: props.children ?? keys.copy.approve,
        };
    },
});
const DenyButton = part("deny-button", {
    tag: "button",
    displayName: "DenyButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (keys, props) => {
        const approval = useApproval(keys, "DenyButton");
        if (!approval)
            return null;
        const deciding = decidingApproval(keys, approval);
        const disabled = held(keys) || !keys.can.deny;
        return {
            state: {
                disabled,
                pending: deciding && keys.pending?.action === "deny",
                destructive: true,
            },
            props: {
                disabled,
                onClick: () => void keys.actions.deny({ approvalId: approval.id }),
            },
            children: props.children ?? keys.copy.deny,
        };
    },
});
/**
 * The API keys surface as parts you arrange yourself. Put any of them under
 * `ApiKeys.Root`; leave one out and that piece is simply absent. Every part
 * takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="api-keys-<part>"` plus its state as `data-*` attributes.
 *
 * A control the member may not use is disabled, exactly as in
 * `<ApiKeysPanel>`, which is itself an arrangement of these parts.
 *
 * @category Auth
 * @example Keys without the create options
 * ```tsx
 * import { ApiKeys } from "@farthershore/farthershore-js/components";
 *
 * export function CompactKeys() {
 *   return (
 *     <ApiKeys.Root>
 *       <ApiKeys.Reveal />
 *       <ApiKeys.ActionError />
 *       <ApiKeys.CreateButton>Create a key</ApiKeys.CreateButton>
 *       <ApiKeys.Loading />
 *       <ApiKeys.Error />
 *       <ApiKeys.List>
 *         {(key) => (
 *           <ApiKeys.Row keyId={key.id}>
 *             <ApiKeys.Prefix />
 *             <ApiKeys.Status />
 *             <ApiKeys.RevokeButton />
 *             <ApiKeys.RevokeConfirm />
 *           </ApiKeys.Row>
 *         )}
 *       </ApiKeys.List>
 *       <ApiKeys.Empty />
 *     </ApiKeys.Root>
 *   );
 * }
 * ```
 */
export const ApiKeys = {
    Root,
    Reveal,
    RevealValue,
    RevealCopyButton,
    RevealDismissButton,
    ActionError,
    Section,
    Heading,
    Hint,
    CreateButton,
    MintFor,
    PermissionPicker,
    Loading,
    Error: ErrorPart,
    List,
    Empty,
    Row,
    Prefix,
    Label,
    Meta,
    Status,
    RotateButton,
    RevokeButton,
    RevokeConfirm,
    RevokeConfirmButton,
    RevokeCancelButton,
    ServiceAccountsNote,
    RotateConfirm,
    RotateConfirmButton,
    RotateCancelButton,
    Notice,
    ServiceAccounts,
    ServiceAccountsHeading,
    ServiceAccountsHint,
    ServiceAccountForm,
    ServiceAccountNameField,
    ServiceAccountPermissionPicker,
    ServiceAccountCreateButton,
    ServiceAccountsError,
    ServiceAccountsLoading,
    ServiceAccountsEmpty,
    ServiceAccountsList,
    ServiceAccount,
    ServiceAccountName,
    ServiceAccountState,
    ServiceAccountPermissions,
    ServiceAccountPending,
    ServiceAccountActions,
    ServiceAccountRotateButton,
    ServiceAccountRevokeButton,
    ServiceAccountRevokeConfirm,
    ServiceAccountRevokeConfirmButton,
    ServiceAccountRevokeCancelButton,
    Approvals,
    ApprovalsList,
    Approval,
    ApprovalPermissions,
    ApproveButton,
    DenyButton,
};
