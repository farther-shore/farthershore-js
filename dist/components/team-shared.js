"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { PrivacyPolicyNotice } from "./legal-document.js";
// Shared pieces of the Team page (internal — see ./team.tsx for the public
// entry points): small formatting helpers, the action toast, the grouped
// permission editor (toggle chips, changed-dots, Select all / Clear all), the
// role card (coverage bar + per-resource chips), the edit and create panels,
// and the two-step confirm.
import { useCallback, useEffect, useId, useMemo, useRef, useState, } from "react";
import { useAsync, useReadScope } from "../react/index.js";
import { permissionSatisfies } from "../permissions.js";
import { deriveRoleKey, KEY_PATTERN, plural, setDiff, UNGRANTABLE_HINT, } from "../flows/team-rules.js";
/* ── team rules (framework-free; shared with the team flow) ────── */
export { ADMIN_TEAM_ROLE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, dateLabel, deriveRoleKey, EMAIL_PATTERN, initialsFor, isHiddenError, KEY_PATTERN, MEMBER_TEAM_ROLE, OWNER_TEAM_ROLE, plural, SEAT_LOCK_REASONS, seatActions, setDiff, TEAM_ROLE_ERROR_CODES, teamRoleErrorMessage, teamRoleOf, UNGRANTABLE_HINT, } from "../flows/team-rules.js";
/** Shared live role read for the standalone roster/invitation components. */
export function useCallerTeamRoles(refreshSignal) {
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => fs.team.roles.list({ signal }), [fs, businessId, organizationId, refreshSignal], ["teamRoles", businessId, organizationId]);
}
export function LockIcon() {
    return (_jsxs("svg", { className: "fs-team__lock", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": "true", focusable: "false", children: [_jsx("rect", { x: "3.5", y: "7", width: "9", height: "6.5", rx: "1.5" }), _jsx("path", { d: "M5.5 7V5a2.5 2.5 0 0 1 5 0v2" })] }));
}
/* ── toast ─────────────────────────────────────────────────────── */
export function useToast() {
    const [message, setMessage] = useState(null);
    const timer = useRef(null);
    useEffect(() => () => {
        if (timer.current)
            clearTimeout(timer.current);
    }, []);
    const show = useCallback((next) => {
        if (timer.current)
            clearTimeout(timer.current);
        setMessage(next);
        timer.current = setTimeout(() => setMessage(null), 3200);
    }, []);
    const node = (_jsx("div", { className: "fs-team__toastregion", role: "status", "aria-live": "polite", children: message && _jsx("div", { className: "fs-team__toast", children: message }) }));
    return { node, show };
}
function verbOf(permission) {
    const i = permission.indexOf(":");
    return i >= 0 ? permission.slice(i + 1) : permission;
}
/** The resource wildcard (`widgets:*`) that grants a whole group. */
function groupWildcard(group) {
    const first = group.permissions[0] ?? "";
    const i = first.indexOf(":");
    return `${i > 0 ? first.slice(0, i) : group.id}:*`;
}
/** Whether a granted set holds `permission` — exactly, or through a wildcard
 *  (`widgets:*`, `*`). Coverage and chips use the EFFECTIVE grant, so a
 *  wildcard role never reads as "no permissions". */
export function grantsPermission(granted, permission) {
    return permissionSatisfies(permission, [...granted]);
}
export function PermissionGroups({ groups, saved, draft, onChange, disabled, grantable, }) {
    const mayGrant = grantable ?? (() => true);
    function toggle(permission) {
        const next = new Set(draft);
        if (next.has(permission))
            next.delete(permission);
        else
            next.add(permission);
        onChange(next);
    }
    function setGroup(group, on) {
        const next = new Set(draft);
        for (const permission of group.permissions) {
            if (on && mayGrant(permission))
                next.add(permission);
            else if (!on)
                next.delete(permission);
        }
        // Clearing a group clears its wildcard too — otherwise the role keeps
        // the whole group while every chip reads off.
        if (!on)
            next.delete(groupWildcard(group));
        onChange(next);
    }
    return (_jsx("div", { className: "fs-team__groups", children: groups.map((group) => {
            const wildcard = groupWildcard(group);
            const wildOn = draft.has(wildcard);
            const effective = (p) => wildOn || draft.has(p);
            const granted = group.permissions.filter(effective).length;
            const selectable = group.permissions.filter(mayGrant);
            // "All" = everything the caller could select is on.
            const all = granted > 0 && selectable.every(effective);
            return (_jsxs("fieldset", { className: "fs-team__group", children: [_jsxs("div", { className: "fs-team__grouphead", children: [_jsx("legend", { className: "fs-team__groupname", children: group.title }), _jsxs("span", { className: "fs-team__groupcount", children: [granted, "/", group.permissions.length] }), _jsx("button", { type: "button", className: "fs-team__linkbtn", disabled: disabled || (!all && selectable.length === 0), "aria-label": `${all ? "Clear all" : "Select all"} ${group.title}`, onClick: () => setGroup(group, !all), children: all ? "Clear all" : "Select all" })] }), _jsxs("div", { className: "fs-team__chips", children: [(wildOn || saved.has(wildcard)) && (_jsxs("button", { type: "button", className: "fs-team__chip fs-team__chip--wild", "aria-pressed": wildOn, "aria-label": wildcard, title: `Every ${group.title} permission, including ones added later`, "data-on": wildOn ? "true" : undefined, "data-changed": wildOn !== saved.has(wildcard) ? "true" : undefined, disabled: disabled || (!wildOn && !mayGrant(wildcard)), onClick: () => toggle(wildcard), children: [_jsx("span", { className: "fs-team__check", "aria-hidden": "true", children: wildOn ? "✓" : "" }), "all, incl. future", wildOn !== saved.has(wildcard) && (_jsx("span", { className: "fs-team__dot", "aria-hidden": "true" }))] })), group.permissions.map((permission) => {
                                const implied = wildOn && !draft.has(permission);
                                const on = implied || draft.has(permission);
                                const changed = draft.has(permission) !== saved.has(permission);
                                const locked = !on && !mayGrant(permission);
                                return (_jsxs("button", { type: "button", className: "fs-team__chip", "aria-pressed": on, "aria-label": permission, title: locked
                                        ? UNGRANTABLE_HINT
                                        : implied
                                            ? `Included by ${wildcard}`
                                            : permission, "data-on": on ? "true" : undefined, "data-changed": changed ? "true" : undefined, "data-locked": locked ? "true" : undefined, "data-implied": implied ? "true" : undefined, disabled: disabled || locked || implied, onClick: () => toggle(permission), children: [_jsx("span", { className: "fs-team__check", "aria-hidden": "true", children: on ? "✓" : "" }), verbOf(permission), changed && (_jsx("span", { className: "fs-team__dot", "aria-hidden": "true" }))] }, permission));
                            })] })] }, group.id));
        }) }));
}
/* ── role card ─────────────────────────────────────────────────── */
export function RoleCard({ name, roleKey, typeLabel, groups, permissions, fullAccess, memberCount, actions, actionsSlot, children, }) {
    const total = groups.reduce((n, g) => n + g.permissions.length, 0);
    const holds = (p) => grantsPermission(permissions, p);
    const granted = fullAccess
        ? total
        : groups.reduce((n, g) => n + g.permissions.filter(holds).length, 0);
    const pct = total > 0 ? Math.round((granted / total) * 100) : 0;
    return (_jsxs("article", { className: "fs-team__rolecard", "aria-label": `${name} role`, children: [_jsxs("div", { className: "fs-team__rolehead", children: [_jsxs("div", { className: "fs-team__roleid", children: [_jsx("h3", { className: "fs-team__rolename", children: name }), _jsx("code", { className: "fs-team__key", children: roleKey }), _jsx("span", { className: "fs-team__roletype", children: typeLabel }), memberCount !== undefined && (_jsx("span", { className: "fs-team__rolecount", children: plural(memberCount, "member", "members") }))] }), actionsSlot, actions && _jsx("div", { className: "fs-team__roleactions", children: actions })] }), _jsxs("div", { className: "fs-team__coverage", children: [_jsx("div", { className: "fs-team__bar", role: "meter", "aria-label": `${name} permission coverage`, "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": granted, children: _jsx("span", { className: "fs-team__barfill", style: { "--fs-bar-pct": `${pct}%` } }) }), _jsx("span", { className: "fs-team__coveragetext", children: fullAccess && total === 0
                            ? "Full access"
                            : `${granted} of ${plural(total, "permission", "permissions")}` })] }), _jsxs("ul", { className: "fs-team__reschips", "aria-label": `${name} access by area`, children: [groups.map((group) => {
                        const n = fullAccess
                            ? group.permissions.length
                            : group.permissions.filter(holds).length;
                        if (n === 0)
                            return null;
                        return (_jsxs("li", { className: "fs-team__reschip", children: [_jsx("span", { className: "fs-team__resname", children: group.title }), _jsx("span", { className: "fs-team__resval", children: n === group.permissions.length
                                        ? "all"
                                        : `${n}/${group.permissions.length}` })] }, group.id));
                    }), !fullAccess && granted === 0 && (_jsx("li", { className: "fs-team__resnone", children: "No permissions" }))] }), children] }));
}
/** The inside of the role editor (the `Team.RoleEditor` part supplies the
 *  surrounding element). Holds the draft; the opening data is immutable. */
export function EditPanelBody({ groups, saved, savedFullAccess = false, allowFullAccess = false, nameEditable, savedName, note, requireOne, busy, grantable, defaults, onCancel, onSave, }) {
    const uid = useId();
    // The parent supplies immutable opening data from the action intent.
    const [draft, setDraft] = useState(() => new Set(saved));
    const [fullAccess, setFullAccess] = useState(savedFullAccess);
    const [name, setName] = useState(savedName);
    const changes = (fullAccess ? 0 : setDiff(saved, draft)) +
        (fullAccess !== savedFullAccess ? 1 : 0) +
        (nameEditable && name.trim() !== savedName ? 1 : 0);
    const empty = !fullAccess && draft.size === 0;
    const nameMissing = nameEditable && name.trim().length === 0;
    const blocked = (requireOne && empty) || nameMissing;
    return (_jsxs(_Fragment, { children: [note && _jsx("p", { className: "fs-team__editornote", children: note }), nameEditable && (_jsxs("div", { className: "fs-team__field", children: [_jsx("label", { className: "fs-team__label", htmlFor: `${uid}-edit-name`, children: "Name" }), _jsx("input", { id: `${uid}-edit-name`, className: "fs-team__input", value: name, disabled: busy, onChange: (e) => setName(e.target.value) })] })), allowFullAccess && (_jsxs("label", { className: "fs-team__fullaccess", children: [_jsx("input", { type: "checkbox", checked: fullAccess, disabled: busy, onChange: (e) => setFullAccess(e.target.checked) }), " ", "Full access (every route, including future ones)"] })), !fullAccess && (_jsx(PermissionGroups, { groups: groups, saved: saved, draft: draft, onChange: setDraft, disabled: busy, grantable: grantable })), _jsxs("div", { className: "fs-team__editorfoot", children: [_jsx("span", { className: "fs-team__unsaved", "aria-live": "polite", children: changes === 0
                            ? "No unsaved changes"
                            : plural(changes, "unsaved change", "unsaved changes") }), requireOne && empty && (_jsx("span", { className: "fs-team__fielderror", children: "Pick at least one permission." })), defaults && (_jsx("button", { type: "button", className: "fs-team__linkbtn", disabled: busy ||
                            setDiff(defaults, draft) === 0 ||
                            (grantable !== undefined && ![...defaults].every(grantable)), onClick: () => setDraft(new Set(defaults)), children: "Restore defaults" })), _jsxs("span", { className: "fs-team__footactions", children: [_jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--ghost", disabled: busy, onClick: onCancel, children: "Cancel" }), _jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--primary", disabled: busy || changes === 0 || blocked, onClick: () => onSave({
                                    permissions: draft,
                                    fullAccess,
                                    name: name.trim(),
                                    nameChanged: nameEditable && name.trim() !== savedName,
                                    permissionsChanged: setDiff(saved, draft) > 0,
                                }), children: busy ? "Saving…" : "Save" })] })] })] }));
}
/** The role editor in its own element (see {@link EditPanelBody}). */
export function EditPanel(props) {
    return (_jsx("div", { className: "fs-team__editor", children: _jsx(EditPanelBody, { ...props }) }));
}
/** Product-role key rule for {@link CreatePanel}: a derived key that can't
 *  name a role reads as a name problem. */
function productKeyProblem(key) {
    return KEY_PATTERN.test(key)
        ? null
        : "Use at least one letter or number in the name.";
}
/** The inside of the new-role form (the `Team.RoleCreateForm` part supplies
 *  the surrounding form element). */
export function CreatePanelBody({ heading, createLabel, groups, startFrom, takenNames, takenKeys, allowFullAccess = false, requireOne = true, busy, deriveKey = deriveRoleKey, keyProblem = productKeyProblem, grantable, onCancel, onCreate, submitRef, }) {
    const uid = useId();
    const [name, setName] = useState("");
    const [base, setBase] = useState("");
    const [draft, setDraft] = useState(() => new Set());
    const [fullAccess, setFullAccess] = useState(false);
    const [attempted, setAttempted] = useState(false);
    const key = deriveKey(name);
    const seedOf = useCallback((role) => new Set([...(role?.permissions ?? [])].filter((permission) => grantable?.(permission) ?? true)), [grantable]);
    const seed = startFrom.find((role) => role.key === base);
    const saved = useMemo(() => seedOf(seed), [seed, seedOf]);
    function pickBase(next) {
        setBase(next);
        const picked = startFrom.find((role) => role.key === next);
        setDraft(seedOf(picked));
        setFullAccess(picked?.fullAccess ?? false);
    }
    const trimmed = name.trim();
    const nameError = trimmed.length === 0
        ? "Give the role a name."
        : takenNames.has(trimmed.toLowerCase()) || takenKeys.has(key)
            ? "A role with this name already exists."
            : keyProblem(key);
    const permsError = requireOne && !fullAccess && draft.size === 0
        ? "Pick at least one permission."
        : null;
    function submit(event) {
        event.preventDefault();
        setAttempted(true);
        if (nameError || permsError)
            return;
        onCreate({
            name: trimmed,
            key,
            permissions: draft,
            fullAccess,
        });
    }
    useEffect(() => {
        submitRef.current = submit;
    });
    return (_jsxs(_Fragment, { children: [_jsx(PrivacyPolicyNotice, {}), _jsx("h3", { className: "fs-team__createtitle", children: heading }), _jsxs("div", { className: "fs-team__createfields", children: [_jsxs("div", { className: "fs-team__field", children: [_jsx("label", { className: "fs-team__label", htmlFor: `${uid}-new-name`, children: "Name" }), _jsx("input", { id: `${uid}-new-name`, className: "fs-team__input", placeholder: "e.g. Billing manager", value: name, disabled: busy, "aria-invalid": attempted && nameError ? true : undefined, "aria-describedby": attempted && nameError ? `${uid}-new-name-error` : undefined, onChange: (e) => setName(e.target.value) }), attempted && nameError && (_jsx("span", { id: `${uid}-new-name-error`, className: "fs-team__fielderror", role: "alert", children: nameError }))] }), _jsxs("div", { className: "fs-team__field", children: [_jsx("span", { className: "fs-team__label", id: `${uid}-new-key`, children: "Key" }), _jsx("code", { className: "fs-team__keyreadout", "aria-labelledby": `${uid}-new-key`, children: key || "—" })] }), _jsxs("div", { className: "fs-team__field", children: [_jsx("label", { className: "fs-team__label", htmlFor: `${uid}-new-base`, children: "Start from" }), _jsxs("select", { id: `${uid}-new-base`, className: "fs-team__select", value: base, disabled: busy, onChange: (e) => pickBase(e.target.value), children: [_jsx("option", { value: "", children: "Blank" }), startFrom.map((role) => (_jsx("option", { value: role.key, children: role.name }, role.key)))] })] })] }), allowFullAccess && (_jsxs("label", { className: "fs-team__fullaccess", children: [_jsx("input", { type: "checkbox", checked: fullAccess, disabled: busy, onChange: (e) => setFullAccess(e.target.checked) }), " ", "Full access (every route, including future ones)"] })), !fullAccess && (_jsx("div", { role: "group", "aria-label": "Permissions", "aria-describedby": attempted && permsError ? `${uid}-new-perms-error` : undefined, children: _jsx(PermissionGroups, { groups: groups, saved: saved, draft: draft, onChange: setDraft, disabled: busy, grantable: grantable }) })), _jsxs("div", { className: "fs-team__editorfoot", children: [_jsx("span", { className: "fs-team__unsaved", children: fullAccess
                            ? "Full access"
                            : plural(draft.size, "permission selected", "permissions selected") }), attempted && permsError && (_jsx("span", { id: `${uid}-new-perms-error`, className: "fs-team__fielderror", role: "alert", children: permsError })), _jsxs("span", { className: "fs-team__footactions", children: [_jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--ghost", disabled: busy, onClick: onCancel, children: "Cancel" }), _jsx("button", { type: "submit", className: "fs-team__btn fs-team__btn--primary", disabled: busy, "aria-describedby": attempted && permsError ? `${uid}-new-perms-error` : undefined, children: busy ? "Creating…" : createLabel })] })] })] }));
}
/** The new-role form in its own element (see {@link CreatePanelBody}). */
export function CreatePanel(props) {
    const submitRef = useRef(null);
    return (_jsx("form", { className: "fs-team__create", "aria-label": props.heading, noValidate: true, onSubmit: (event) => submitRef.current?.(event), children: _jsx(CreatePanelBody, { ...props, submitRef: submitRef }) }));
}
/* ── two-step confirm ──────────────────────────────────────────── */
export function ConfirmPair({ confirmLabel, confirmAria, busy, onConfirm, onKeep, }) {
    return (_jsxs("span", { className: "fs-team__confirm", children: [_jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--danger", "aria-label": confirmAria, disabled: busy, onClick: onConfirm, children: busy ? "Working…" : confirmLabel }), _jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--ghost", disabled: busy, onClick: onKeep, children: "Keep" })] }));
}
