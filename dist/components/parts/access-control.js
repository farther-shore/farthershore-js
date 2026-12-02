"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// AccessControl.* — the role editor as named parts over one flow.
//
//   <AccessControl.Root>
//     <AccessControl.LoadError />
//     <AccessControl.Header />          (Title, Description, EnableButton)
//     <AccessControl.ActionError />
//     <AccessControl.Body>
//       <AccessControl.DefaultRole />
//       <AccessControl.RolesHeading />
//       <AccessControl.NewRoleButton />
//       <AccessControl.Empty />
//       <AccessControl.RoleList />      (one AccessControl.Role per role)
//       <AccessControl.Editor />        (the create / edit form)
//     </AccessControl.Body>
//   </AccessControl.Root>
//
// Each part shows itself only when it applies (`Editor` while a role is open,
// `DeleteRoleConfirm` while a delete waits for confirmation, `EnableButton`
// only to a viewer who may manage roles), so an arrangement lists them all
// and never branches. `<FsRoleEditor>` is exactly such an arrangement. The
// Owner role never offers an edit or a delete. HEADLESS: stable `.fs-*`
// classes, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useCallback, useContext, useId, useLayoutEffect, useMemo, useState, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { accessControlParts, } from "../../flows/access-control.js";
import { useAccessControlFlow, } from "../../react/use-access-control-flow.js";
import { SafeBoundary } from "../safe.js";
import { focusOnArrival, pendingButtonProps, refocusAfterRemoval, useConfirmFocus, useConfirmFocusContext, } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "AccessControl", definition: accessControlParts });
const { part } = family;
/** The editor has loaded and applies. */
const ready = (ac) => ac.status !== "closed" &&
    ac.status !== "loading" &&
    ac.status !== "hidden" &&
    ac.status !== "error";
/** Any write is in flight. */
const busy = (ac) => ac.pending !== null;
const errorText = (ac, code, message) => ac.copy.errors[code] ?? message;
/* ── Root ──────────────────────────────────────────────────────── */
/** One id per Root, shared by SaveHint and what it describes, so two editors
 *  on a page never describe each other's Save. The hint is an optional part:
 *  `id` is set only while a SaveHint is mounted, so nothing points at a hint
 *  an arrangement left out. */
const SaveHintId = createContext({ own: "fs-rbac-save-hint", id: undefined, mounted: () => { } });
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (ac, props) => {
        // Loading and hidden render nothing: the editor appears only when it
        // applies.
        if (!ready(ac) && ac.status !== "error")
            return null;
        return {
            state: { status: ac.status, access: ac.access },
            className: ac.status === "error" ? undefined : "fs-rbac",
            props: ac.status === "error" ? {} : { "aria-busy": busy(ac) },
            children: props.children,
        };
    },
});
const RootInner = forwardRef(function RootInner({ flow, copy, canManage, onRolesChanged, ...rest }, ref) {
    const ac = useAccessControlFlow({ flow, copy, canManage, onRolesChanged });
    const hintId = `${useId()}-save-hint`;
    const [hints, setHints] = useState(0);
    const mounted = useCallback((on) => setHints((n) => n + (on ? 1 : -1)), []);
    const saveHint = useMemo(() => ({ own: hintId, id: hints > 0 ? hintId : undefined, mounted }), [hints, hintId, mounted]);
    const withFocus = useConfirmFocus({
        busy: busy(ac) || ac.loading,
        failed: ac.errors.action !== null,
    });
    return (_jsx(family.Provider, { value: ac, children: _jsx(SaveHintId.Provider, { value: saveHint, children: withFocus(_jsx(RootElement, { ref: ref, ...rest })) }) }));
});
/**
 * The top of an `AccessControl` arrangement. It runs the roles flow (or
 * takes one) and provides it to every part below, inside a boundary that
 * contains a part that throws (`crashed` replaces its notice). It renders
 * nothing while loading, or when your business does not use roles and the
 * organization has no account roles, or when the viewer may not see them.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Access control", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "AccessControl.Root";
/* ── Head ──────────────────────────────────────────────────────── */
const LoadError = part("load-error", {
    tag: "p",
    displayName: "LoadError",
    className: "fs-error",
    use: (ac, props) => ac.status === "error"
        ? {
            state: { code: ac.error?.code ?? "load_failed" },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            // Always the editor's own words: a failed read says nothing about
            // why.
            children: props.children ?? errorText(ac, "load_failed", ac.copy.loadError),
        }
        : null,
});
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (ac, props) => ready(ac) ? { children: props.children ?? ac.copy.title } : null,
});
const Description = part("description", {
    tag: "p",
    displayName: "Description",
    className: "fs-card__note fs-muted",
    use: (ac, props) => ready(ac) ? { children: props.children ?? ac.copy.description } : null,
});
const EnableButton = part("enable-button", {
    tag: "button",
    displayName: "EnableButton",
    className: "fs-btn fs-btn--sm",
    use: (ac, props) => {
        // Only for a viewer who may manage roles, and never in the account-only
        // view (there is no switch to flip there).
        if (!ready(ac) || !ac.can.setEnabled || ac.data.accountOnly)
            return null;
        const enabled = ac.data.settings.enabled;
        const disabled = busy(ac);
        return {
            state: {
                disabled,
                pending: ac.pending?.action === "setEnabled",
                enabled,
            },
            className: enabled ? "fs-btn--outline" : "fs-btn--cta",
            props: {
                type: "button",
                disabled,
                onClick: () => void ac.actions.setEnabled({ enabled: !enabled }),
            },
            children: props.children ?? (enabled ? ac.copy.disable : ac.copy.enable),
        };
    },
});
const Header = part("header", {
    tag: "div",
    displayName: "Header",
    className: "fs-card__head",
    use: (ac, props) => ready(ac)
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { children: [_jsx(Title, {}), _jsx(Description, {})] }), _jsx(EnableButton, {})] })),
        }
        : null,
});
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: (ac, props) => ac.errors.action
        ? {
            state: { code: ac.errors.action.code },
            props: { "aria-live": "polite" },
            children: props.children ??
                errorText(ac, ac.errors.action.code, ac.errors.action.message),
        }
        : null,
});
/* ── Body ──────────────────────────────────────────────────────── */
const Body = part("body", {
    tag: "div",
    displayName: "Body",
    className: "fs-rbac__body",
    use: (ac, props) => ready(ac) && (ac.data.settings.enabled || ac.data.roles.length > 0)
        ? { children: props.children }
        : null,
});
const DefaultRole = part("default-role", {
    tag: "div",
    displayName: "DefaultRole",
    className: "fs-rbac__block",
    use: (ac, props) => {
        // Product-role machinery: only while enforcement is on.
        if (!ready(ac) || !ac.data.fullEditor)
            return null;
        const disabled = !ac.can.setDefaultRole || busy(ac);
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-rbac-default", children: ac.copy.defaultRole }), _jsxs("select", { id: "fs-rbac-default", className: "fs-select", value: ac.data.settings.defaultRoleKey ?? "", disabled: disabled, onChange: (event) => void ac.actions.setDefaultRole({ roleKey: event.target.value }), children: [_jsx("option", { value: "", children: ac.copy.noDefaultRole }), ac.data.defaultRoleOptions.map((role) => (_jsx("option", { value: role.roleKey, children: role.name }, role.roleKey)))] })] })),
        };
    },
});
const RolesHeading = part("roles-heading", {
    tag: "h4",
    displayName: "RolesHeading",
    className: "fs-rbac__subtitle",
    use: (ac, props) => {
        // Where focus lands once the last role it can reach is gone.
        const focus = useConfirmFocusContext();
        return ready(ac)
            ? { ref: focus?.list, children: props.children ?? ac.copy.roles }
            : null;
    },
});
const NewRoleButton = part("new-role-button", {
    tag: "button",
    displayName: "NewRoleButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: (ac, props) => {
        if (!ready(ac) || !ac.can.newRole || ac.draft || !ac.data.fullEditor)
            return null;
        const disabled = busy(ac);
        return {
            state: { disabled },
            props: {
                type: "button",
                disabled,
                onClick: () => void ac.actions.newRole(),
            },
            children: props.children ?? ac.copy.newRole,
        };
    },
});
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: (ac, props) => ready(ac) && ac.data.roles.length === 0
        ? { children: props.children ?? ac.copy.empty }
        : null,
});
const RoleListElement = part("role-list", {
    tag: "ul",
    displayName: "RoleList",
    className: "fs-rows",
    use: (ac, props) => {
        if (!ready(ac) || ac.data.roles.length === 0)
            return null;
        const renderRole = props.children;
        return {
            children: ac.data.roles.map((role) => (_jsx(Fragment, { children: renderRole ? renderRole(role) : _jsx(Role, { roleKey: role.roleKey }) }, role.roleKey))),
        };
    },
});
const RoleList = RoleListElement;
/* ── One role ──────────────────────────────────────────────────── */
const RoleContext = createContext(null);
/** The role of the surrounding `<AccessControl.Role>`. */
function useRole(ac, partName) {
    const roleKey = useContext(RoleContext);
    if (roleKey === null) {
        throw new FartherShoreConfigError(`<AccessControl.${partName}> must be used inside <AccessControl.Role>.`);
    }
    return ac.data.roles.find((role) => role.roleKey === roleKey) ?? null;
}
const confirmingDelete = (ac, role) => ac.confirming?.action === "deleteRole" && ac.confirming.id === role.roleKey;
const Role = part("role", {
    tag: "li",
    displayName: "Role",
    className: "fs-row",
    own: ["roleKey"],
    use: (ac, props) => {
        const focus = useConfirmFocusContext();
        const role = ac.data.roles.find((entry) => entry.roleKey === props.roleKey);
        if (!role)
            return null;
        return {
            ref: focus?.row(role.roleKey),
            state: {
                kind: role.kind,
                confirming: confirmingDelete(ac, role),
                pending: ac.pending?.id === role.roleKey,
            },
            children: (_jsx(RoleContext.Provider, { value: role.roleKey, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RoleSummary, {}), _jsx(RoleOwnerNote, {}), _jsx(RoleActions, {})] })) })),
        };
    },
});
const RoleSummary = part("role-summary", {
    tag: "span",
    displayName: "RoleSummary",
    className: "fs-row__main",
    use: (ac, props) => {
        const role = useRole(ac, "RoleSummary");
        return (role && {
            children: props.children ?? (_jsxs(_Fragment, { children: [role.name, " ", _jsx("code", { className: "fs-code-inline", children: role.roleKey }), _jsx("span", { className: "fs-muted fs-row__label", children: role.fullAccess
                            ? ac.copy.fullAccessSummary
                            : role.permissions.join(", ") || ac.copy.noPermissions })] })),
        });
    },
});
const RoleOwnerNote = part("role-owner-note", {
    tag: "span",
    displayName: "RoleOwnerNote",
    className: "fs-muted fs-row__label",
    use: (ac, props) => {
        const role = useRole(ac, "RoleOwnerNote");
        // Owners always hold every permission: the role is never editable.
        return role?.kind === "owner"
            ? { children: props.children ?? ac.copy.ownerNote }
            : null;
    },
});
const RoleActions = part("role-actions", {
    tag: "span",
    displayName: "RoleActions",
    className: "fs-row__actions",
    use: (ac, props) => {
        const role = useRole(ac, "RoleActions");
        if (!role || role.kind === "owner" || !ac.can.editRole)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RoleKind, {}), _jsx(EditRoleButton, {}), _jsx(DeleteRoleButton, {}), _jsx(DeleteRoleConfirm, {})] })),
        };
    },
});
const RoleKind = part("role-kind", {
    tag: "span",
    displayName: "RoleKind",
    className: "fs-muted fs-row__label",
    use: (ac, props) => {
        const role = useRole(ac, "RoleKind");
        // Account roles: permissions editable, identity fixed.
        return role?.kind === "account"
            ? { children: props.children ?? ac.copy.accountRole }
            : null;
    },
});
const EditRoleButton = part("edit-role-button", {
    tag: "button",
    displayName: "EditRoleButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: (ac, props) => {
        const role = useRole(ac, "EditRoleButton");
        if (!role || role.kind === "owner" || !ac.can.editRole)
            return null;
        const disabled = busy(ac) || !role.canEdit;
        return {
            state: { disabled },
            props: {
                type: "button",
                disabled,
                onClick: () => void ac.actions.editRole({ roleKey: role.roleKey }),
            },
            children: props.children ?? ac.copy.edit,
        };
    },
});
const DeleteRoleButton = part("delete-role-button", {
    tag: "button",
    displayName: "DeleteRoleButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (ac, props) => {
        const focus = useConfirmFocusContext();
        const role = useRole(ac, "DeleteRoleButton");
        // Never for Owner or an account role.
        if (!role ||
            role.kind !== "custom" ||
            !ac.can.deleteRole ||
            confirmingDelete(ac, role))
            return null;
        const disabled = busy(ac) || !role.canDelete;
        return {
            state: { disabled, destructive: true, confirm: true },
            props: {
                type: "button",
                disabled,
                // Asks first: the flow moves to its confirm step.
                onClick: (event) => {
                    focus?.opened(role.roleKey, event.currentTarget);
                    void ac.actions.deleteRole({ roleKey: role.roleKey });
                },
            },
            children: props.children ?? ac.copy.delete,
        };
    },
});
const DeleteRoleConfirm = part("delete-role-confirm", {
    tag: "span",
    displayName: "DeleteRoleConfirm",
    className: "fs-rbac__confirm",
    use: (ac, props) => {
        const role = useRole(ac, "DeleteRoleConfirm");
        if (!role || !confirmingDelete(ac, role))
            return null;
        return {
            props: { role: "group", "aria-label": ac.copy.confirmDeleteGroup },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted fs-rbac__confirm-q", children: ac.copy.deleteQuestion(role.roleKey) }), _jsx(DeleteRoleConfirmButton, {}), _jsx(DeleteRoleCancelButton, {})] })),
        };
    },
});
const DeleteRoleConfirmButton = part("delete-role-confirm-button", {
    tag: "button",
    displayName: "DeleteRoleConfirmButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (ac, props) => {
        const focus = useConfirmFocusContext();
        const role = useRole(ac, "DeleteRoleConfirmButton");
        if (!role || !confirmingDelete(ac, role))
            return null;
        return {
            state: { destructive: true },
            props: {
                disabled: busy(ac) || !ac.can.confirm,
                "aria-label": ac.copy.confirmDeleteRole(role.name),
                onClick: (event) => {
                    const outcome = ac.actions.confirm();
                    focus?.done(role.roleKey, ac.copy.roleDeleted(role.name), event.currentTarget, outcome);
                },
            },
            children: props.children ?? ac.copy.confirm,
        };
    },
});
const DeleteRoleCancelButton = part("delete-role-cancel-button", {
    tag: "button",
    displayName: "DeleteRoleCancelButton",
    className: "fs-linkbtn",
    use: (ac, props) => {
        const focus = useConfirmFocusContext();
        const role = useRole(ac, "DeleteRoleCancelButton");
        if (!role || !confirmingDelete(ac, role))
            return null;
        return {
            props: {
                onClick: (event) => {
                    focus?.cancelled(role.roleKey, event.currentTarget);
                    void ac.actions.cancel();
                },
            },
            children: props.children ?? ac.copy.cancel,
        };
    },
});
/* ── The role editor ───────────────────────────────────────────── */
/** The open draft, when the editor applies. */
const openDraft = (ac) => (ready(ac) && ac.can.saveRole ? ac.draft : null);
/** Opening the editor moves focus to its title (WCAG 2.4.3). */
const landOnEditor = focusOnArrival([
    "access-control-new-role-button",
    "access-control-edit-role-button",
]);
const EditorTitle = part("editor-title", {
    tag: "h4",
    displayName: "EditorTitle",
    className: "fs-rbac__subtitle",
    use: (ac, props) => {
        const draft = openDraft(ac);
        return (draft && {
            ref: landOnEditor,
            children: props.children ??
                (draft.mode === "create"
                    ? ac.copy.newRoleTitle
                    : ac.copy.editRoleTitle(draft.roleKey)),
        });
    },
});
const RoleKeyField = part("role-key-field", {
    tag: "div",
    displayName: "RoleKeyField",
    className: "fs-rbac__field",
    use: (ac, props) => {
        const hintId = useContext(SaveHintId).id;
        const draft = openDraft(ac);
        // A role's key is chosen once, when it is created.
        if (!draft || draft.mode !== "create")
            return null;
        const problem = draft.problem === "role_key";
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-rbac-rolekey", children: ac.copy.roleKey }), _jsx("input", { id: "fs-rbac-rolekey", className: "fs-input", placeholder: ac.copy.roleKeyPlaceholder, value: draft.roleKey, "aria-describedby": problem ? hintId : undefined, "aria-invalid": problem && draft.roleKey !== "" ? true : undefined, onChange: (event) => void ac.actions.updateDraft({ roleKey: event.target.value }) }), _jsx("p", { className: "fs-muted", children: ac.copy.roleKeyHint })] })),
        };
    },
});
const RoleNameField = part("role-name-field", {
    tag: "div",
    displayName: "RoleNameField",
    className: "fs-rbac__field",
    use: (ac, props) => {
        const hintId = useContext(SaveHintId).id;
        const draft = openDraft(ac);
        if (!draft)
            return null;
        const problem = draft.problem === "name";
        return {
            // An account role keeps its name.
            state: { disabled: draft.account },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-rbac-name", children: ac.copy.roleName }), _jsx("input", { id: "fs-rbac-name", className: "fs-input", placeholder: ac.copy.roleNamePlaceholder, value: draft.name, disabled: draft.account, "aria-describedby": problem ? hintId : undefined, "aria-invalid": problem && draft.mode === "edit" ? true : undefined, onChange: (event) => void ac.actions.updateDraft({ name: event.target.value }) }), draft.account && (_jsx("p", { className: "fs-muted", children: ac.copy.accountRoleNameHint }))] })),
        };
    },
});
const FullAccess = part("full-access", {
    tag: "label",
    displayName: "FullAccess",
    className: "fs-rbac__fullaccess",
    use: (ac, props) => {
        const draft = openDraft(ac);
        if (!draft || draft.account)
            return null;
        return {
            state: { checked: draft.fullAccess },
            children: (_jsxs(_Fragment, { children: [_jsx("input", { type: "checkbox", checked: draft.fullAccess, onChange: (event) => void ac.actions.updateDraft({ fullAccess: event.target.checked }) }), " ", props.children ?? ac.copy.fullAccess] })),
        };
    },
});
const AccountPermissions = part("account-permissions", {
    tag: "fieldset",
    displayName: "AccountPermissions",
    className: "fs-rbac__group",
    use: (ac, props) => {
        const draft = openDraft(ac);
        // Account roles hold account permissions, not the business's catalog.
        // The full set is offered so a removed one can be restored.
        if (!draft || !draft.account)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("legend", { className: "fs-label", children: ac.copy.accountPermissions }), draft.accountOptions.map((option) => (_jsxs("label", { className: "fs-rbac__perm", children: [_jsx("input", { type: "checkbox", checked: option.checked, disabled: busy(ac) || option.locked, onChange: () => void ac.actions.toggleDraftPermission({
                                    permission: option.permission,
                                }) }), " ", option.permission] }, option.permission)))] })),
        };
    },
});
const PermissionGroup = part("permission-group", {
    tag: "fieldset",
    displayName: "PermissionGroup",
    className: "fs-keygrant__group",
    own: ["subject"],
    use: (ac, props) => {
        const draft = openDraft(ac);
        if (!draft || draft.fullAccess || draft.account)
            return null;
        const entry = ac.data.catalog.find((e) => e.subject === props.subject);
        if (!entry)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("legend", { className: "fs-keygrant__legend", children: entry.title }), _jsx("div", { className: "fs-keygrant__opts", children: entry.permissions.map((permission) => (_jsxs("label", { className: "fs-keygrant__opt", children: [_jsx("input", { type: "checkbox", checked: draft.permissions.includes(permission), onChange: () => void ac.actions.toggleDraftPermission({ permission }) }), " ", _jsx("span", { className: "fs-code-inline", children: permission })] }, permission))) })] })),
        };
    },
});
const SaveButton = part("save-button", {
    tag: "button",
    displayName: "SaveButton",
    className: "fs-btn fs-btn--cta fs-btn--sm",
    use: (ac, props) => {
        const hintId = useContext(SaveHintId).id;
        const draft = openDraft(ac);
        if (!draft)
            return null;
        const disabled = busy(ac) || !draft.valid;
        const pending = ac.pending?.action === "saveRole";
        return {
            state: { disabled, pending },
            props: {
                type: "button",
                // Say why Save is unavailable instead of leaving a silent disabled
                // button (WCAG 3.3.1).
                "aria-describedby": draft.problem ? hintId : undefined,
                ...pendingButtonProps(pending, disabled, (event) => {
                    // A saved role closes the editor: focus goes to what remains.
                    refocusAfterRemoval(event.currentTarget, ac.actions.saveRole());
                }),
            },
            children: props.children ??
                (busy(ac)
                    ? ac.copy.saving
                    : draft.mode === "create"
                        ? ac.copy.createRole
                        : ac.copy.saveChanges),
        };
    },
});
const SaveHint = part("save-hint", {
    tag: "p",
    displayName: "SaveHint",
    className: "fs-muted fs-rbac__savehint",
    use: (ac, props) => {
        const hint = useContext(SaveHintId);
        const { mounted } = hint;
        useLayoutEffect(() => {
            mounted(true);
            return () => mounted(false);
        }, [mounted]);
        const draft = openDraft(ac);
        if (!draft)
            return null;
        // On the page for as long as the editor is open, so each new problem is
        // a change to a live region and is spoken (WCAG 4.1.3).
        return {
            state: { problem: draft.problem },
            props: { id: hint.own, role: "status" },
            children: draft.problem
                ? (props.children ?? ac.copy.draftProblems[draft.problem])
                : null,
        };
    },
});
const CancelEditButton = part("cancel-edit-button", {
    tag: "button",
    displayName: "CancelEditButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: (ac, props) => {
        if (!openDraft(ac))
            return null;
        const disabled = busy(ac);
        return {
            state: { disabled },
            props: {
                type: "button",
                disabled,
                onClick: (event) => {
                    refocusAfterRemoval(event.currentTarget);
                    void ac.actions.cancelEdit();
                },
            },
            children: props.children ?? ac.copy.cancel,
        };
    },
});
const Editor = part("editor", {
    tag: "div",
    displayName: "Editor",
    className: "fs-rbac__block fs-rbac__editor",
    use: (ac, props) => {
        const draft = openDraft(ac);
        if (!draft)
            return null;
        return {
            state: { mode: draft.mode, kind: draft.account ? "account" : "custom" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(EditorTitle, {}), _jsxs("div", { className: "fs-card__actions", children: [_jsx(RoleKeyField, {}), _jsx(RoleNameField, {})] }), _jsx(FullAccess, {}), _jsx(AccountPermissions, {}), ac.data.catalog.map((entry) => (_jsx(PermissionGroup, { subject: entry.subject }, entry.subject))), _jsxs("div", { className: "fs-card__actions", children: [_jsx(SaveButton, {}), _jsx(CancelEditButton, {})] }), _jsx(SaveHint, {})] })),
        };
    },
});
/**
 * The role editor as parts you arrange yourself. Put any of them under
 * `AccessControl.Root`; leave one out and that piece is simply absent. Every
 * part takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="access-control-<part>"` plus its state as `data-*` attributes.
 *
 * A control the viewer may not use is hidden or disabled exactly as in
 * `<FsRoleEditor>`, which is itself an arrangement of these parts. The Owner
 * role never offers an edit or a delete, and deleting a role waits for
 * `DeleteRoleConfirm`.
 *
 * @category Access
 * @example Roles without the default-role picker
 * ```tsx
 * import { AccessControl } from "@farthershore/farthershore-js/components";
 *
 * export function CompactRoles() {
 *   return (
 *     <AccessControl.Root>
 *       <AccessControl.LoadError />
 *       <AccessControl.Header />
 *       <AccessControl.ActionError />
 *       <AccessControl.Body>
 *         <AccessControl.NewRoleButton>Add a role</AccessControl.NewRoleButton>
 *         <AccessControl.Empty />
 *         <AccessControl.RoleList />
 *         <AccessControl.Editor />
 *       </AccessControl.Body>
 *     </AccessControl.Root>
 *   );
 * }
 * ```
 */
export const AccessControl = {
    Root,
    LoadError,
    Header,
    Title,
    Description,
    EnableButton,
    ActionError,
    Body,
    DefaultRole,
    RolesHeading,
    NewRoleButton,
    Empty,
    RoleList,
    Role,
    RoleSummary,
    RoleOwnerNote,
    RoleActions,
    RoleKind,
    EditRoleButton,
    DeleteRoleButton,
    DeleteRoleConfirm,
    DeleteRoleConfirmButton,
    DeleteRoleCancelButton,
    Editor,
    EditorTitle,
    RoleKeyField,
    RoleNameField,
    FullAccess,
    AccountPermissions,
    PermissionGroup,
    SaveButton,
    SaveHint,
    CancelEditButton,
};
