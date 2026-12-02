"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Team.* — the team surfaces as named parts over one flow.
//
//   <Team.Root>                          the flow; renders no element itself
//     <Team.Page>                        the whole team page (FsTeam)
//       <Team.ReadOnlyNotice />
//       <Team.Members>                   members + pending invitations
//         <Team.MembersTitle /> <Team.MembersDescription />
//         <Team.InviteForm />            the invite bar (keeps its notice)
//         <Team.MembersUnavailable /> <Team.MembersError />
//         <Team.StaleRolesNotice />
//         <Team.MembersTable />          caption, columns, <Team.MembersBody>
//         <Team.MembersToast />
//       </Team.Members>
//       <Team.Roles>                     roles & permissions
//         …<Team.RoleList /> <Team.ProductRoles>…</Team.ProductRoles>
//       </Team.Roles>
//     </Team.Page>
//   </Team.Root>
//
// `Team.Roster` is the compact roster (TeamPanel), `Team.Invites` the
// standalone invitations card (FsInviteMembers) and `Team.Invitation` the
// page that accepts an invitation (FsAcceptInvite); each lives under its own
// `Team.Root`. Every way to invite someone, and the one way to accept, is a
// part of this family over the one team flow.
//
// Arrange them, drop one, or swap one's element with `render`. Each part
// shows itself only when it applies (`InviteForm` to a member who may
// invite, `MemberRemoveConfirm` while a removal waits for confirmation,
// `RoleEditor` while a role is open), so an arrangement lists them all and
// never branches. The default components are exactly such arrangements.
// HEADLESS: stable `.fs-*` classes, `data-slot` and `data-*` state, no CSS.
//
// What a member may do to a seat (change its role, remove it) is decided by
// the flow from the platform's answer for the viewer. The Owner role is
// immutable: no part edits, renames or deletes it, and an owner's seat is
// only changed by another owner.
import { createContext, Fragment, useContext, useId, useMemo, useRef, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { teamParts, } from "../../flows/team.js";
import { BUILT_IN_TEAM_ROLE_NAMES, dateLabel, EMAIL_PATTERN, } from "../../flows/team-rules.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { useTeamFlow } from "../../react/use-team-flow.js";
import { customTeamRoleKeyProblem, deriveTeamRoleKey, } from "../../team-role-keys.js";
import { PrivacyPolicyNotice } from "../legal-document.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton, FsSkeletonGroup } from "../skeleton.js";
import { CreatePanelBody, EditPanelBody, LockIcon, RoleCard, } from "../team-shared.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "Team",
    definition: teamParts,
});
const { part } = family;
/** The required surface the invite form carries: the notice that the email
 *  address is collected, with the privacy policy link. */
export const TEAM_INVITE_COLLECTION_NOTICE = "collection-notice:team-invite";
/** A text for a failure: the family's copy override, else the message. */
function errorText(copy, error) {
    // public-vocabulary-allow(*.message): team flow errors are toPublicMessage/teamRoleErrorMessage or fixed validation copy
    return copy.errors[error.code] ?? error.message;
}
/** One context per part that scopes the parts below it. */
function scopeContext(name) {
    const Context = createContext(null);
    Context.displayName = `Team.${name}`;
    const use = (partName) => {
        const value = useContext(Context);
        if (value === null) {
            throw new FartherShoreConfigError(`<Team.${partName}> must be used inside <Team.${name}>.`);
        }
        return value;
    };
    return { Provider: Context.Provider, use };
}
function RootInner({ children, ...options }) {
    const team = useTeamFlow(options);
    // No access, no data: nothing, as the managed team surfaces always have.
    if (team.access === "denied" || team.access === "noPlan")
        return null;
    return _jsx(family.Provider, { value: team, children: children });
}
/**
 * The top of a `Team` arrangement. It runs the team flow (or takes one) and
 * provides it to every part below; it renders no element of its own, so the
 * section parts (`Page`, `Members`, `Roles`, `Roster`, `Invites`,
 * `Invitation`) are the outermost elements. It carries the contained notice shown if a part throws
 * (replace it with `crashed`; it cannot be removed).
 */
function Root({ crashed, ...rest }) {
    return (_jsx(SafeBoundary, { label: "Team", renderError: crashed, children: _jsx(RootInner, { ...rest }) }));
}
Root.displayName = "Team.Root";
/* ── The page ──────────────────────────────────────────────────── */
const Page = part("page", {
    tag: "div",
    displayName: "Page",
    className: "fs-team",
    use: (t, props) => ({
        state: { status: t.status, access: t.access },
        children: props.children,
    }),
});
const ReadOnlyNotice = part("read-only-notice", {
    tag: "div",
    displayName: "ReadOnlyNotice",
    className: "fs-team__readonly",
    use: (t, props) => t.data.viewerCanWrite
        ? null
        : {
            props: { role: "status" },
            children: props.children ?? t.copy.readOnlyNotice,
        },
});
/* ── Members ───────────────────────────────────────────────────── */
const MembersScope = scopeContext("Members");
const Members = part("members", {
    tag: "section",
    displayName: "Members",
    className: "fs-team__section fs-team__members",
    use: (t, props) => {
        const uid = useId();
        return {
            state: { loading: t.loading },
            props: { "aria-labelledby": `${uid}-members-title` },
            children: (_jsx(MembersScope.Provider, { value: { uid }, children: props.children })),
        };
    },
});
const MembersTitle = part("members-title", {
    tag: "h2",
    displayName: "MembersTitle",
    className: "fs-team__title",
    use: (t, props) => {
        const { uid } = MembersScope.use("MembersTitle");
        const count = t.data.members.length;
        return {
            props: { id: `${uid}-members-title` },
            // Children replace the words; the member count stays.
            children: (_jsxs(_Fragment, { children: [props.children ?? t.copy.membersTitle, count > 0 && _jsx("span", { className: "fs-team__count", children: count })] })),
        };
    },
});
const MembersDescription = part("members-description", {
    tag: "p",
    displayName: "MembersDescription",
    className: "fs-team__sub",
    use: (t, props) => ({
        children: props.children ?? t.copy.membersDescription,
    }),
});
const MembersUnavailable = part("members-unavailable", {
    tag: "p",
    displayName: "MembersUnavailable",
    className: "fs-team__alert",
    use: (t, props) => t.data.teamOk
        ? null
        : {
            props: { role: "alert" },
            children: props.children ??
                t.data.teamUnavailableReason ??
                t.copy.teamUnavailable,
        },
});
const MembersError = part("members-error", {
    tag: "p",
    displayName: "MembersError",
    className: "fs-team__alert",
    use: (t, props) => {
        const error = t.sectionErrors.members;
        return (error && {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ?? errorText(t.copy, error),
        });
    },
});
const StaleRolesNotice = part("stale-roles-notice", {
    tag: "p",
    displayName: "StaleRolesNotice",
    className: "fs-team__notice",
    use: (t, props) => t.data.staleMemberLabels.length === 0
        ? null
        : {
            props: { role: "status" },
            children: props.children ?? t.copy.staleRoles(t.data.staleMemberLabels),
        },
});
const MembersToast = part("members-toast", {
    tag: "div",
    displayName: "MembersToast",
    className: "fs-team__toastregion",
    use: (t, props) => ({
        props: { role: "status", "aria-live": "polite" },
        children: props.children ??
            (t.notices.members && (_jsx("div", { className: "fs-team__toast", children: t.notices.members.message }))),
    }),
});
/* ── The invite form ───────────────────────────────────────────── */
const InviteScope = scopeContext("InviteForm");
const inviteSending = (t) => t.lanes.invite?.action === "invite";
const InviteForm = part("invite-form", {
    tag: "form",
    displayName: "InviteForm",
    className: "fs-team__invite",
    use: (t, props) => {
        const uid = useId();
        const shown = t.can.invite;
        // The collection notice is part of the form whenever it is shown: the
        // form gathers an email address. It cannot be left out.
        useRequiredSurface(TEAM_INVITE_COLLECTION_NOTICE, shown ? "present" : null);
        if (!shown)
            return null;
        const invalid = t.errors.fields.email !== undefined;
        return {
            state: { pending: inviteSending(t), invalid },
            props: {
                "aria-label": t.copy.inviteForm,
                noValidate: true,
                onSubmit: (event) => {
                    event.preventDefault();
                    void t.actions.invite();
                },
            },
            children: (_jsxs(InviteScope.Provider, { value: { uid }, children: [_jsx("p", { className: "fs-muted fs-notice", children: t.copy.inviteNotice }), _jsx(PrivacyPolicyNotice, {}), props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-team__inviterow", children: [_jsxs("div", { className: "fs-team__field", children: [_jsx("label", { className: "fs-team__label", htmlFor: `${uid}-invite-email`, children: t.copy.emailLabel }), _jsx(InviteEmail, {})] }), _jsxs("div", { className: "fs-team__field", children: [_jsx("label", { className: "fs-team__label", htmlFor: `${uid}-invite-role`, children: t.copy.inviteRoleLabel }), _jsx(InviteRole, {})] }), _jsx(InviteSubmit, {})] }), _jsx(InviteError, {}), _jsx(InviteProductRoles, {}), _jsx(InviteHint, {}), _jsx(InviteLink, {})] }))] })),
        };
    },
});
const InviteEmail = part("invite-email", {
    tag: "input",
    displayName: "InviteEmail",
    className: "fs-team__input fs-team__inviteemail",
    use: (t) => {
        const { uid } = InviteScope.use("InviteEmail");
        const invalid = t.errors.fields.email !== undefined;
        const disabled = inviteSending(t);
        return {
            state: { invalid, disabled },
            props: {
                id: `${uid}-invite-email`,
                type: "email",
                autoComplete: "email",
                required: true,
                placeholder: t.copy.emailPlaceholder,
                "aria-label": t.copy.emailLabel,
                "aria-invalid": invalid ? true : undefined,
                "aria-describedby": invalid
                    ? `${uid}-invite-hint ${uid}-invite-error`
                    : `${uid}-invite-hint`,
                value: t.inviteForm.email,
                disabled,
                onChange: (event) => void t.actions.updateInviteForm({ email: event.target.value }),
            },
        };
    },
});
const InviteRole = part("invite-role", {
    tag: "select",
    displayName: "InviteRole",
    className: "fs-team__select",
    use: (t) => {
        const { uid } = InviteScope.use("InviteRole");
        const disabled = inviteSending(t);
        return {
            state: { disabled },
            props: {
                id: `${uid}-invite-role`,
                "aria-label": t.copy.inviteRoleLabel,
                value: t.inviteForm.teamRole,
                disabled,
                onChange: (event) => void t.actions.updateInviteForm({ teamRole: event.target.value }),
            },
            children: t.data.roleOptions.map((option) => (_jsx("option", { value: option.value, disabled: option.disabled, children: option.label }, option.value))),
        };
    },
});
const InviteSubmit = part("invite-submit", {
    tag: "button",
    displayName: "InviteSubmit",
    className: "fs-team__btn fs-team__btn--primary",
    use: (t, props) => {
        InviteScope.use("InviteSubmit");
        const sending = inviteSending(t);
        // A role the viewer may not hand out cannot be sent.
        const disabled = sending ||
            t.data.roleOptions.find((option) => option.value === t.inviteForm.teamRole)?.disabled !== false;
        return {
            state: { disabled, pending: sending },
            props: { type: "submit", disabled },
            children: props.children ?? (sending ? t.copy.sending : t.copy.sendInvite),
        };
    },
});
const InviteError = part("invite-error", {
    tag: "p",
    displayName: "InviteError",
    className: "fs-team__fielderror",
    use: (t, props) => {
        const { uid } = InviteScope.use("InviteError");
        const error = t.errors.fields.email;
        if (error === undefined)
            return null;
        return {
            state: { code: error.code },
            props: { id: `${uid}-invite-error`, role: "alert" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { children: t.copy.errorPrefix }), errorText(t.copy, error)] })),
        };
    },
});
const InviteProductRoles = part("invite-product-roles", {
    tag: "div",
    displayName: "InviteProductRoles",
    className: "fs-team__invitegrants",
    use: (t, props) => {
        InviteScope.use("InviteProductRoles");
        const options = t.data.productRoleOptions;
        if (options.length === 0)
            return null;
        const disabled = inviteSending(t);
        const granted = new Set(t.inviteForm.productRoleKeys);
        const toggle = (roleKey) => {
            const next = new Set(granted);
            if (next.has(roleKey))
                next.delete(roleKey);
            else
                next.add(roleKey);
            void t.actions.updateInviteForm({ productRoleKeys: [...next] });
        };
        return {
            state: { disabled },
            props: { role: "group", "aria-label": t.copy.inviteProductRoles },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-team__label", children: t.copy.productRoles }), _jsx("span", { className: "fs-team__chips", children: options.map((role) => {
                            const on = granted.has(role.roleKey);
                            return (_jsxs("button", { type: "button", className: "fs-team__chip fs-team__chip--sm", "aria-pressed": on, "data-on": on ? "true" : undefined, disabled: disabled, onClick: () => toggle(role.roleKey), children: [_jsx("span", { className: "fs-team__check", "aria-hidden": "true", children: on ? "✓" : "" }), role.name] }, role.roleKey));
                        }) })] })),
        };
    },
});
const InviteHint = part("invite-hint", {
    tag: "p",
    displayName: "InviteHint",
    className: "fs-team__hint",
    use: (t, props) => {
        const { uid } = InviteScope.use("InviteHint");
        return {
            props: { id: `${uid}-invite-hint` },
            children: props.children ?? t.copy.inviteHint,
        };
    },
});
/** The address an invitee opens. Shown in full so it can be copied and sent
 *  as it is: a bare path is not a link anyone else can open. */
function inviteAddress(token) {
    const path = `/accept-invite?token=${encodeURIComponent(token)}`;
    return typeof window === "undefined"
        ? path
        : `${window.location.origin}${path}`;
}
const InviteLink = part("invite-link", {
    tag: "p",
    displayName: "InviteLink",
    className: "fs-team__hint",
    use: (t, props) => {
        InviteScope.use("InviteLink");
        const link = t.inviteForm.link;
        if (!link)
            return null;
        return {
            props: { "aria-live": "polite" },
            children: props.children ?? (_jsxs(_Fragment, { children: [t.copy.inviteLinkIntro, " ", _jsx("code", { className: "fs-team__key", children: inviteAddress(link) })] })),
        };
    },
});
const showProductColumn = (t) => t.data.productRoleOptions.length > 0;
const columnCount = (t) => (showProductColumn(t) ? 5 : 4);
const MembersTable = part("members-table", {
    tag: "table",
    displayName: "MembersTable",
    className: "fs-team__table",
    use: (t, props) => ({
        state: { loading: t.loading },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("caption", { className: "fs-sr-only", children: t.copy.tableCaption }), _jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: t.copy.columnUser }), _jsx("th", { scope: "col", children: t.copy.columnRole }), showProductColumn(t) && (_jsx("th", { scope: "col", children: t.copy.columnProductRoles })), _jsx("th", { scope: "col", children: t.copy.columnJoined }), _jsx("th", { scope: "col", children: _jsx("span", { className: "fs-sr-only", children: t.copy.columnActions }) })] }) }), _jsx(MembersBody, {})] })),
    }),
});
const MembersBodyElement = part("members-body", {
    tag: "tbody",
    displayName: "MembersBody",
    use: (t, props) => {
        const renderRow = props.children;
        const rows = [
            ...t.data.members.map((member) => ({ kind: "member", member })),
            ...t.data.invitations.map((invitation) => ({
                kind: "invite",
                invitation,
            })),
        ];
        return {
            children: t.loading || t.error || rows.length === 0 ? (_jsxs(_Fragment, { children: [_jsx(MembersLoading, {}), _jsx(MembersLoadError, {}), _jsx(MembersEmpty, {})] })) : (rows.map((row) => {
                const key = row.kind === "member"
                    ? `m:${row.member.id}`
                    : `i:${row.invitation.id}`;
                return (_jsx(Fragment, { children: renderRow ? (renderRow(row)) : row.kind === "member" ? (_jsx(MemberRow, { memberId: row.member.id })) : (_jsx(InviteRow, { inviteId: row.invitation.id })) }, key));
            })),
        };
    },
});
const MembersBody = MembersBodyElement;
const MembersLoading = part("members-loading", {
    tag: "tr",
    displayName: "MembersLoading",
    use: (t, props) => t.loading
        ? {
            children: (_jsx("td", { colSpan: columnCount(t), className: "fs-team__empty", children: props.children ?? _jsx(FsSkeletonGroup, { lines: 3 }) })),
        }
        : null,
});
const MembersLoadError = part("members-load-error", {
    tag: "tr",
    displayName: "MembersLoadError",
    use: (t, props) => !t.loading && t.error
        ? {
            state: { code: t.error.code },
            children: (_jsx("td", { colSpan: columnCount(t), className: "fs-team__empty", children: _jsx("span", { role: "alert", children: props.children ?? errorText(t.copy, t.error) }) })),
        }
        : null,
});
const MembersEmpty = part("members-empty", {
    tag: "tr",
    displayName: "MembersEmpty",
    use: (t, props) => t.loading ||
        t.error ||
        t.data.members.length + t.data.invitations.length > 0
        ? null
        : {
            children: (_jsx("td", { colSpan: columnCount(t), className: "fs-team__empty", children: props.children ?? t.copy.noMembers })),
        },
});
/* ── One member ────────────────────────────────────────────────── */
const MemberScope = scopeContext("MemberRow");
function useMember(t, partName) {
    const id = MemberScope.use(partName);
    return t.data.members.find((member) => member.id === id) ?? null;
}
const memberBusy = (t, member) => t.lanes.members?.id === member.id;
const confirmingRemove = (t, member) => t.confirming?.action === "removeMember" && t.confirming.id === member.id;
const MemberRow = part("member-row", {
    tag: "tr",
    displayName: "MemberRow",
    own: ["memberId"],
    use: (t, props) => {
        const member = t.data.members.find((entry) => entry.id === props.memberId);
        if (!member)
            return null;
        return {
            state: {
                self: member.seat.isSelf,
                pending: memberBusy(t, member),
                confirming: confirmingRemove(t, member),
            },
            children: (_jsx(MemberScope.Provider, { value: member.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(MemberIdentity, {}), _jsx(MemberRole, {}), _jsx(MemberProductRoles, {}), _jsx(MemberJoined, {}), _jsx(MemberActions, {})] })) })),
        };
    },
});
const MemberIdentity = part("member-identity", {
    tag: "td",
    displayName: "MemberIdentity",
    use: (t, props) => {
        const member = useMember(t, "MemberIdentity");
        return (member && {
            children: props.children ?? (_jsxs("span", { className: "fs-team__user", children: [_jsx("span", { className: "fs-team__avatar", "aria-hidden": "true", children: member.initials }), _jsxs("span", { className: "fs-team__who", children: [_jsxs("span", { className: "fs-team__name", children: [member.label, member.seat.isSelf && (_jsx("span", { className: "fs-team__badge", children: t.copy.you }))] }), member.email && (_jsx("span", { className: "fs-team__email", children: member.email }))] })] })),
        });
    },
});
const MemberRole = part("member-role", {
    tag: "td",
    displayName: "MemberRole",
    use: (t, props) => {
        const member = useMember(t, "MemberRole");
        if (!member)
            return null;
        const { seat } = member;
        const locked = !seat.canChangeRole;
        const disabled = memberBusy(t, member);
        return {
            state: { locked, disabled: locked || disabled },
            children: props.children ??
                (seat.canChangeRole ? (_jsx("select", { className: "fs-team__select fs-team__select--inline", "aria-label": t.copy.roleFor(member.label), value: member.teamRole, disabled: disabled, onChange: (event) => void t.actions.changeMemberRole({
                        memberId: member.id,
                        teamRole: event.target.value,
                    }), children: member.roleOptions.map((option) => (_jsx("option", { value: option.value, disabled: option.disabled, children: option.label }, option.value))) })) : (_jsxs("span", { className: "fs-team__locked", title: seat.lockReason ?? undefined, children: [seat.lockReason !== null && _jsx(LockIcon, {}), member.roleName] }))),
        };
    },
});
const MemberProductRoles = part("member-product-roles", {
    tag: "td",
    displayName: "MemberProductRoles",
    use: (t, props) => {
        const member = useMember(t, "MemberProductRoles");
        if (!member || !showProductColumn(t))
            return null;
        const editable = t.can.setMemberProductRoles;
        const disabled = !editable || memberBusy(t, member);
        const toggle = (roleKey) => {
            const current = member.productRoleKeys;
            void t.actions.setMemberProductRoles({
                memberId: member.id,
                roleKeys: current.includes(roleKey)
                    ? current.filter((key) => key !== roleKey)
                    : [...current, roleKey],
            });
        };
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [editable ? (_jsx("span", { role: "group", "aria-label": t.copy.productRolesFor(member.label), className: "fs-team__chips", children: t.data.productRoleOptions.map((role) => {
                            const on = member.productRoleKeys.includes(role.roleKey);
                            return (_jsxs("button", { type: "button", className: "fs-team__chip fs-team__chip--sm", "aria-pressed": on, "data-on": on ? "true" : undefined, 
                                // One roster change at a time: the flow answers
                                // "busy" while another member's is being sent.
                                disabled: t.lanes.members !== null, onClick: () => toggle(role.roleKey), children: [_jsx("span", { className: "fs-team__check", "aria-hidden": "true", children: on ? "✓" : "" }), role.name] }, role.roleKey));
                        }) })) : (_jsx("span", { className: "fs-team__muted", children: member.productRoleNames.join(", ") || t.copy.none })), member.staleRoleKeys.map((key) => (_jsx("span", { className: "fs-team__stale", children: _jsx("s", { children: key }) }, key)))] })),
        };
    },
});
const MemberJoined = part("member-joined", {
    tag: "td",
    displayName: "MemberJoined",
    className: "fs-team__muted",
    use: (t, props) => {
        const member = useMember(t, "MemberJoined");
        return (member && {
            children: props.children ?? dateLabel(member.createdAt ?? undefined),
        });
    },
});
const MemberActions = part("member-actions", {
    tag: "td",
    displayName: "MemberActions",
    className: "fs-team__actions",
    use: (t, props) => {
        const member = useMember(t, "MemberActions");
        return (member && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(MemberLastOwner, {}), _jsx(MemberRemoveButton, {}), _jsx(MemberRemoveConfirm, {})] })),
        });
    },
});
const MemberLastOwner = part("member-last-owner", {
    tag: "span",
    displayName: "MemberLastOwner",
    className: "fs-team__locked",
    use: (t, props) => {
        const member = useMember(t, "MemberLastOwner");
        return member?.lastOwnerLocked
            ? {
                props: { title: t.copy.lastOwnerHint },
                children: props.children ?? t.copy.lastOwner,
            }
            : null;
    },
});
const MemberRemoveButton = part("member-remove-button", {
    tag: "button",
    displayName: "MemberRemoveButton",
    className: "fs-team__rowaction",
    use: (t, props) => {
        const member = useMember(t, "MemberRemoveButton");
        if (!member ||
            member.lastOwnerLocked ||
            !member.seat.canRemove ||
            confirmingRemove(t, member))
            return null;
        const disabled = memberBusy(t, member);
        return {
            state: { disabled, destructive: true, confirm: true },
            props: {
                "aria-label": t.copy.removeMember(member.label),
                disabled,
                // Asks first: the flow moves to its confirm step.
                onClick: () => void t.actions.removeMember({ memberId: member.id }),
            },
            children: props.children ?? t.copy.remove,
        };
    },
});
const MemberRemoveConfirm = part("member-remove-confirm", {
    tag: "span",
    displayName: "MemberRemoveConfirm",
    className: "fs-team__confirm",
    use: (t, props) => {
        const member = useMember(t, "MemberRemoveConfirm");
        if (!member ||
            member.lastOwnerLocked ||
            !member.seat.canRemove ||
            !confirmingRemove(t, member))
            return null;
        const busy = memberBusy(t, member);
        return {
            state: { pending: busy },
            children: props.children ?? (_jsx(ConfirmButtons, { t: t, confirmLabel: t.copy.remove, confirmAria: t.copy.confirmRemoveMember(member.label), busy: busy, laneBusy: t.lanes.members !== null })),
        };
    },
});
/** The two buttons of a confirm step (`confirm` / `cancel`). `busy` is this
 *  row's own action being sent; `laneBusy` is any action in the lane the
 *  confirm would take, where the flow answers "busy" and does nothing. */
function ConfirmButtons({ t, confirmLabel, confirmAria, busy, laneBusy, }) {
    return (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--danger", "aria-label": confirmAria, 
                // Disabled exactly when `confirm` would be refused.
                disabled: busy || laneBusy || !t.can.confirm, onClick: () => void t.actions.confirm(), children: busy ? t.copy.working : confirmLabel }), _jsx("button", { type: "button", className: "fs-team__btn fs-team__btn--ghost", disabled: busy, onClick: () => void t.actions.cancel(), children: t.copy.keep })] }));
}
/* ── One pending invitation ────────────────────────────────────── */
const InviteRowScope = scopeContext("InviteRow");
function useInvitation(t, partName) {
    const id = InviteRowScope.use(partName);
    return t.data.invitations.find((invite) => invite.id === id) ?? null;
}
const inviteBusy = (t, invite) => t.lanes.members?.id === invite.id;
const confirmingRevoke = (t, invite) => t.confirming?.action === "revokeInvite" && t.confirming.id === invite.id;
const InviteRow = part("invite-row", {
    tag: "tr",
    displayName: "InviteRow",
    className: "fs-team__row--invite",
    own: ["inviteId"],
    use: (t, props) => {
        const invite = t.data.invitations.find((entry) => entry.id === props.inviteId);
        if (!invite)
            return null;
        return {
            state: {
                pending: inviteBusy(t, invite),
                confirming: confirmingRevoke(t, invite),
            },
            children: (_jsx(InviteRowScope.Provider, { value: invite.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(InviteIdentity, {}), _jsx(InviteRoleLabel, {}), _jsx(InviteProductRoleNames, {}), _jsx(InviteSent, {}), _jsx(InviteActions, {})] })) })),
        };
    },
});
const InviteIdentity = part("invite-identity", {
    tag: "td",
    displayName: "InviteIdentity",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteIdentity");
        return (invite && {
            children: props.children ?? (_jsxs("span", { className: "fs-team__user", children: [_jsx("span", { className: "fs-team__avatar", "aria-hidden": "true", children: invite.initials }), _jsx("span", { className: "fs-team__who", children: _jsxs("span", { className: "fs-team__name", children: [invite.email, _jsx("span", { className: "fs-team__badge fs-team__badge--invited", children: t.copy.invited })] }) })] })),
        });
    },
});
const InviteRoleLabel = part("invite-role-label", {
    tag: "td",
    displayName: "InviteRoleLabel",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteRoleLabel");
        return (invite && {
            children: props.children ?? (_jsxs("span", { className: "fs-team__locked", title: t.copy.pendingInviteRoleHint, children: [_jsx(LockIcon, {}), invite.roleName] })),
        });
    },
});
const InviteProductRoleNames = part("invite-product-role-names", {
    tag: "td",
    displayName: "InviteProductRoleNames",
    className: "fs-team__muted",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteProductRoleNames");
        if (!invite || !showProductColumn(t))
            return null;
        return {
            children: props.children ??
                (invite.productRoleNames.length > 0
                    ? invite.productRoleNames.join(", ")
                    : t.copy.none),
        };
    },
});
const InviteSent = part("invite-sent", {
    tag: "td",
    displayName: "InviteSent",
    className: "fs-team__muted",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteSent");
        return (invite && {
            children: props.children ?? t.copy.sent(dateLabel(invite.createdAt)),
        });
    },
});
const InviteActions = part("invite-actions", {
    tag: "td",
    displayName: "InviteActions",
    className: "fs-team__actions",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteActions");
        return (invite && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(InviteRevokeButton, {}), _jsx(InviteRevokeConfirm, {})] })),
        });
    },
});
const InviteRevokeButton = part("invite-revoke-button", {
    tag: "button",
    displayName: "InviteRevokeButton",
    className: "fs-team__rowaction",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteRevokeButton");
        if (!invite || !t.can.revokeInvite || confirmingRevoke(t, invite))
            return null;
        return {
            state: { destructive: true, confirm: true },
            props: {
                "aria-label": t.copy.revokeInvite(invite.email),
                // Asks first: the flow moves to its confirm step.
                onClick: () => void t.actions.revokeInvite({ inviteId: invite.id }),
            },
            children: props.children ?? t.copy.revoke,
        };
    },
});
const InviteRevokeConfirm = part("invite-revoke-confirm", {
    tag: "span",
    displayName: "InviteRevokeConfirm",
    className: "fs-team__confirm",
    use: (t, props) => {
        const invite = useInvitation(t, "InviteRevokeConfirm");
        if (!invite || !t.can.revokeInvite || !confirmingRevoke(t, invite))
            return null;
        const busy = inviteBusy(t, invite);
        return {
            state: { pending: busy },
            children: props.children ?? (_jsx(ConfirmButtons, { t: t, confirmLabel: t.copy.revoke, confirmAria: t.copy.confirmRevokeInvite(invite.email), busy: busy, laneBusy: t.lanes.members !== null })),
        };
    },
});
/* ── The standalone invitations card ───────────────────────────── */
// `Team.Invites` is the invite form and the pending invitations as one card
// (FsInviteMembers), under a `Team.Root sections="invites"`. It is the same
// flow as the members table's invite bar: the same permission, the same
// grant ceiling, the same collection notice.
/** Something on the card is being sent or revoked. */
const invitesBusy = (t) => t.lanes.invite !== null || t.lanes.members !== null;
/** The failure to show: the last send's, else the last revoke's, else the
 *  pending list's read. */
const invitesError = (t) => t.errors.fields.email ?? t.sectionErrors.members ?? t.sectionErrors.invites;
/** The id the email field points at while an error is shown. */
const INVITES_ERROR_ID = "fs-invite-error";
/** The team roles the card's select offers, in the platform's order. */
function invitesRoleOptions(t) {
    return t.data.definedRoleOptions.map((option) => ({
        ...option,
        label: option.label || BUILT_IN_TEAM_ROLE_NAMES[option.value] || option.value,
    }));
}
/** The address is well formed and the chosen role may be granted. */
const invitesFormValid = (t) => EMAIL_PATTERN.test(t.inviteForm.email.trim()) &&
    invitesRoleOptions(t).find((option) => option.value === t.inviteForm.teamRole)
        ?.disabled === false;
const Invites = part("invites", {
    tag: "section",
    displayName: "Invites",
    className: "fs-card fs-invites",
    use: (t, props) => {
        const shown = t.can.invite;
        // The card gathers an email address, so it carries the collection notice
        // whenever it is shown.
        useRequiredSurface(TEAM_INVITE_COLLECTION_NOTICE, shown ? "present" : null);
        if (!shown)
            return null;
        return {
            state: { status: t.status, access: t.access },
            props: { "aria-busy": invitesBusy(t) },
            children: props.children,
        };
    },
});
const InvitesTitle = part("invites-title", {
    tag: "h3",
    displayName: "InvitesTitle",
    className: "fs-card__title",
    use: (t, props) => t.can.invite ? { children: props.children ?? t.copy.invitesTitle } : null,
});
const InvitesDescription = part("invites-description", {
    tag: "p",
    displayName: "InvitesDescription",
    className: "fs-card__note fs-muted",
    use: (t, props) => t.can.invite
        ? { children: props.children ?? t.copy.invitesDescription }
        : null,
});
const InvitesError = part("invites-error", {
    tag: "p",
    displayName: "InvitesError",
    className: "fs-error fs-card__note",
    use: (t, props) => {
        const error = t.can.invite ? invitesError(t) : null;
        if (!error)
            return null;
        return {
            state: { code: error.code },
            props: { id: INVITES_ERROR_ID, role: "alert" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { children: t.copy.errorPrefix }), errorText(t.copy, error)] })),
        };
    },
});
const InvitesForm = part("invites-form", {
    tag: "div",
    displayName: "InvitesForm",
    className: "fs-invites__form",
    use: (t, props) => t.can.invite
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(InvitesEmailField, {}), _jsx(InvitesRoleField, {}), _jsx(InvitesSendButton, {})] })),
        }
        : null,
});
const InvitesEmailField = part("invites-email-field", {
    tag: "div",
    displayName: "InvitesEmailField",
    className: "fs-rbac__field",
    use: (t, props) => {
        if (!t.can.invite)
            return null;
        const disabled = invitesBusy(t);
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("p", { className: "fs-muted fs-notice", children: t.copy.inviteNotice }), _jsx(PrivacyPolicyNotice, {}), _jsx("label", { className: "fs-label", htmlFor: "fs-invite-email", children: t.copy.invitesEmailLabel }), _jsx("input", { id: "fs-invite-email", required: true, autoComplete: "email", "aria-describedby": invitesError(t) ? INVITES_ERROR_ID : undefined, type: "email", className: "fs-input", placeholder: t.copy.invitesEmailPlaceholder, value: t.inviteForm.email, disabled: disabled, onChange: (event) => void t.actions.updateInviteForm({ email: event.target.value }) })] })),
        };
    },
});
const InvitesRoleField = part("invites-role-field", {
    tag: "div",
    displayName: "InvitesRoleField",
    className: "fs-rbac__field",
    use: (t, props) => {
        if (!t.can.invite)
            return null;
        const disabled = invitesBusy(t);
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-label", htmlFor: "fs-invite-role", children: t.copy.invitesRoleLabel }), _jsx("select", { id: "fs-invite-role", className: "fs-select", value: t.inviteForm.teamRole, disabled: disabled, onChange: (event) => void t.actions.updateInviteForm({ teamRole: event.target.value }), children: invitesRoleOptions(t).map((option) => (_jsx("option", { value: option.value, disabled: option.disabled, children: option.label }, option.value))) })] })),
        };
    },
});
const InvitesProductRoles = part("invites-product-roles", {
    tag: "fieldset",
    displayName: "InvitesProductRoles",
    className: "fs-keygrant__group",
    own: ["roles"],
    use: (t, props) => {
        const roles = props.roles ?? [];
        if (!t.can.invite || roles.length === 0)
            return null;
        const disabled = invitesBusy(t);
        const selected = new Set(t.inviteForm.productRoleKeys);
        const toggle = (roleKey) => {
            const next = new Set(selected);
            if (next.has(roleKey))
                next.delete(roleKey);
            else
                next.add(roleKey);
            void t.actions.updateInviteForm({ productRoleKeys: [...next] });
        };
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("legend", { className: "fs-keygrant__legend", children: t.copy.productRoles }), _jsx("div", { className: "fs-keygrant__opts", children: roles.map((role) => (_jsxs("label", { className: "fs-keygrant__opt", children: [_jsx("input", { type: "checkbox", checked: selected.has(role.roleKey), disabled: disabled, onChange: () => toggle(role.roleKey) }), " ", role.name] }, role.roleKey))) })] })),
        };
    },
});
const InvitesSendButton = part("invites-send-button", {
    tag: "button",
    displayName: "InvitesSendButton",
    className: "fs-btn fs-btn--cta fs-btn--sm",
    use: (t, props) => {
        if (!t.can.invite)
            return null;
        const busy = invitesBusy(t);
        // A malformed address, or a role the viewer cannot grant, is not sent.
        const disabled = busy || !invitesFormValid(t);
        return {
            state: { disabled, pending: inviteSending(t) },
            props: {
                type: "button",
                disabled,
                onClick: () => void t.actions.invite(),
            },
            children: props.children ?? (busy ? t.copy.sending : t.copy.invitesSend),
        };
    },
});
const InvitesSentNotice = part("invites-sent-notice", {
    tag: "p",
    displayName: "InvitesSentNotice",
    className: "fs-card__note fs-muted",
    use: (t, props) => t.can.invite && t.inviteForm.link
        ? {
            props: { "aria-live": "polite" },
            children: props.children ?? (_jsxs(_Fragment, { children: [t.copy.invitesSent, " ", _jsx("code", { className: "fs-code-inline", children: inviteAddress(t.inviteForm.link) })] })),
        }
        : null,
});
const InvitesPendingListElement = part("invites-pending-list", {
    tag: "ul",
    displayName: "InvitesPendingList",
    className: "fs-rows fs-invites__pending",
    use: (t, props) => {
        if (!t.can.invite || t.data.invitations.length === 0)
            return null;
        const renderInvite = props.children;
        return {
            children: t.data.invitations.map((invite) => (_jsx(Fragment, { children: renderInvite ? (renderInvite(invite)) : (_jsx(InvitesPending, { inviteId: invite.id })) }, invite.id))),
        };
    },
});
const InvitesPendingList = InvitesPendingListElement;
const InvitesPendingScope = scopeContext("InvitesPending");
function usePendingInvite(t, partName) {
    const id = InvitesPendingScope.use(partName);
    return t.data.invitations.find((invite) => invite.id === id) ?? null;
}
const InvitesPending = part("invites-pending", {
    tag: "li",
    displayName: "InvitesPending",
    className: "fs-row",
    own: ["inviteId"],
    use: (t, props) => {
        const invite = t.data.invitations.find((entry) => entry.id === props.inviteId);
        if (!invite)
            return null;
        return {
            state: { pending: inviteBusy(t, invite) },
            children: (_jsx(InvitesPendingScope.Provider, { value: invite.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(InvitesPendingSummary, {}), _jsx("span", { className: "fs-row__actions", children: _jsx(InvitesRevokeButton, {}) })] })) })),
        };
    },
});
const InvitesPendingSummary = part("invites-pending-summary", {
    tag: "span",
    displayName: "InvitesPendingSummary",
    className: "fs-row__main",
    use: (t, props) => {
        const invite = usePendingInvite(t, "InvitesPendingSummary");
        return (invite && {
            children: props.children ?? (_jsxs(_Fragment, { children: [invite.email, " ", _jsxs("span", { className: "fs-muted fs-row__label", children: [invite.roleName, invite.productRoleKeys.length > 0
                                ? ` · ${invite.productRoleKeys.join(", ")}`
                                : ""] })] })),
        });
    },
});
const InvitesRevokeButton = part("invites-revoke-button", {
    tag: "button",
    displayName: "InvitesRevokeButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (t, props) => {
        const invite = usePendingInvite(t, "InvitesRevokeButton");
        if (!invite)
            return null;
        const disabled = invitesBusy(t) || !t.can.revokeInvite;
        return {
            state: { disabled, destructive: true },
            props: {
                type: "button",
                disabled,
                // The card revokes at once, as it always has.
                onClick: () => void t.actions.revokeInvite({ inviteId: invite.id, confirmed: true }),
            },
            children: props.children ?? t.copy.revoke,
        };
    },
});
/* ── Roles & permissions ───────────────────────────────────────── */
const showTeamRoles = (t) => t.data.roles.status === "ready" && t.data.roles.list.length > 0;
const showProductRoles = (t) => t.data.productRoles.status === "ready";
const rolesBusy = (t) => t.lanes.roles !== null;
const RolesScope = scopeContext("Roles");
const Roles = part("roles", {
    tag: "section",
    displayName: "Roles",
    className: "fs-team__section fs-team__roles",
    use: (t, props) => {
        const uid = useId();
        const team = t.data.roles.status;
        const product = t.data.productRoles.status;
        if (!showTeamRoles(t) && !showProductRoles(t)) {
            // Nothing to show: an error notice once both reads settled and one
            // failed, otherwise nothing at all (still loading, or not allowed).
            if (team !== "error" && product !== "error")
                return null;
            if (team === "loading" || product === "loading")
                return null;
            return {
                state: { status: "unavailable", pending: false },
                children: (_jsx("p", { className: "fs-team__alert", role: "alert", children: t.copy.rolesUnavailable })),
            };
        }
        const busy = rolesBusy(t);
        return {
            state: { status: "ready", pending: busy },
            props: { "aria-labelledby": `${uid}-roles-title`, "aria-busy": busy },
            children: (_jsx(RolesScope.Provider, { value: { uid }, children: props.children })),
        };
    },
});
const RolesTitle = part("roles-title", {
    tag: "h2",
    displayName: "RolesTitle",
    className: "fs-team__title",
    use: (t, props) => {
        const { uid } = RolesScope.use("RolesTitle");
        return {
            props: { id: `${uid}-roles-title` },
            children: props.children ?? t.copy.rolesTitle,
        };
    },
});
const RolesDescription = part("roles-description", {
    tag: "p",
    displayName: "RolesDescription",
    className: "fs-team__sub",
    use: (t, props) => ({
        children: props.children ?? t.copy.rolesDescription,
    }),
});
const RolesViewOnly = part("roles-view-only", {
    tag: "p",
    displayName: "RolesViewOnly",
    className: "fs-team__sub fs-team__viewonly",
    use: (t, props) => showTeamRoles(t) && !t.data.roles.manage
        ? { children: props.children ?? t.copy.rolesViewOnly }
        : null,
});
const RoleCreateButton = part("role-create-button", {
    tag: "button",
    displayName: "RoleCreateButton",
    className: "fs-team__btn fs-team__btn--secondary",
    use: (t, props) => {
        if (!showTeamRoles(t) || !t.data.roles.manage || t.roleEditor !== null)
            return null;
        const { atLimit, maxCustomRoles } = t.data.roles;
        return {
            state: { disabled: atLimit },
            props: {
                disabled: atLimit,
                title: atLimit ? t.copy.roleLimit(maxCustomRoles) : undefined,
                onClick: () => void t.actions.openRoleCreate({ scope: "team" }),
            },
            children: props.children ?? t.copy.newRole,
        };
    },
});
const RolesNotice = part("roles-notice", {
    tag: "p",
    displayName: "RolesNotice",
    className: "fs-team__editornote",
    use: (t, props) => t.rolesNotice
        ? {
            props: { role: "status" },
            children: props.children ?? t.rolesNotice,
        }
        : null,
});
const RolesError = part("roles-error", {
    tag: "p",
    displayName: "RolesError",
    className: "fs-team__alert",
    use: (t, props) => {
        const error = t.sectionErrors.roles;
        return (error && {
            state: { code: error.code },
            props: { role: "alert" },
            children: props.children ?? errorText(t.copy, error),
        });
    },
});
/** The permissions the viewer may grant, as the editor's lock rule. */
function useGrantable(t) {
    const grantable = t.data.roles.grantable;
    return useMemo(() => {
        const held = grantable ? new Set(grantable) : null;
        return (permission) => held !== null && held.has(permission);
    }, [grantable]);
}
const groupsOf = (groups) => groups.map((group) => ({
    id: group.id,
    title: group.title,
    permissions: [...group.permissions],
}));
const RoleCreateForm = part("role-create-form", {
    tag: "form",
    displayName: "RoleCreateForm",
    className: "fs-team__create",
    own: ["scope"],
    use: (t, props) => {
        const submitRef = useRef(null);
        const grantable = useGrantable(t);
        const { scope } = props;
        const editor = t.roleEditor;
        const open = editor?.kind === "create" && editor.scope === scope;
        const shown = scope === "team"
            ? showTeamRoles(t) && t.data.roles.manage && open
            : showProductRoles(t) &&
                t.data.productRoles.enabled &&
                t.data.productRoles.manage &&
                open;
        if (!shown)
            return null;
        const busy = rolesBusy(t);
        const heading = scope === "team" ? t.copy.newRoleHeading : t.copy.newProductRoleHeading;
        const body = scope === "team" ? (_jsx(CreatePanelBody, { submitRef: submitRef, requireOne: false, heading: heading, createLabel: t.copy.createRole, groups: groupsOf(t.data.roles.groups), startFrom: t.data.roles.list.map((role) => ({
                key: role.key,
                name: role.name,
                permissions: new Set(role.permissions),
                fullAccess: false,
            })), takenNames: new Set(t.data.roles.list.map((role) => role.name.toLowerCase())), takenKeys: new Set(t.data.roles.list.map((role) => role.key)), deriveKey: deriveTeamRoleKey, keyProblem: customTeamRoleKeyProblem, grantable: grantable, busy: busy, onCancel: () => void t.actions.closeRoleEditor(), onCreate: (result) => void t.actions.createRole({
                scope,
                name: result.name,
                key: result.key,
                permissions: [...result.permissions],
            }) })) : (_jsx(CreatePanelBody, { submitRef: submitRef, heading: heading, createLabel: t.copy.createRole, groups: groupsOf(t.data.productRoles.groups), allowFullAccess: true, startFrom: t.data.productRoles.list.map((role) => ({
                key: role.key,
                name: role.name,
                permissions: new Set(role.permissions),
                fullAccess: role.fullAccess,
            })), takenNames: new Set(t.data.productRoles.list.map((role) => role.name.toLowerCase())), takenKeys: new Set([
                ...t.data.productRoles.list.map((role) => role.key),
                "owner",
            ]), busy: busy, onCancel: () => void t.actions.closeRoleEditor(), onCreate: (result) => void t.actions.createRole({
                scope,
                name: result.name,
                key: result.key,
                permissions: [...result.permissions],
                fullAccess: result.fullAccess,
            }) }));
        return {
            state: { scope, pending: busy },
            props: {
                "aria-label": heading,
                noValidate: true,
                onSubmit: (event) => submitRef.current?.(event),
            },
            children: props.children ?? body,
        };
    },
});
const RoleListElement = part("role-list", {
    tag: "ul",
    displayName: "RoleList",
    className: "fs-team__rolelist",
    use: (t, props) => {
        if (!showTeamRoles(t))
            return null;
        const renderRole = props.children;
        return {
            children: t.data.roles.list.map((role) => (_jsx(Fragment, { children: renderRole ? (renderRole(role)) : (_jsx(RoleCardPart, { scope: "team", roleKey: role.key })) }, role.key))),
        };
    },
});
const RoleList = RoleListElement;
/* ── One role ──────────────────────────────────────────────────── */
const RoleScope = scopeContext("RoleCard");
function roleIn(t, scope, roleKey) {
    const list = scope === "team" ? t.data.roles.list : t.data.productRoles.list;
    return list.find((role) => role.key === roleKey) ?? null;
}
function useRole(t, partName) {
    const { scope, roleKey } = RoleScope.use(partName);
    const role = roleIn(t, scope, roleKey);
    if (!role)
        return null;
    const manage = scope === "team" ? t.data.roles.manage : t.data.productRoles.manage;
    return { scope, role, manage };
}
/** What the role's action area holds right now, if anything. */
function roleActionsShown(t, role, manage) {
    if (role.kind === "owner")
        return true;
    if (!manage || role.editing)
        return false;
    return role.confirmingDelete || t.roleEditor === null;
}
function typeLabelOf(copy, role) {
    if (role.kind === "product")
        return role.fullAccess
            ? copy.productRoleFullAccessType
            : copy.productRoleType;
    return role.kind === "custom" ? copy.customRoleType : copy.builtInRoleType;
}
const RoleCardPart = part("role-card", {
    tag: "li",
    displayName: "RoleCard",
    own: ["scope", "roleKey"],
    use: (t, props) => {
        const role = roleIn(t, props.scope, props.roleKey);
        if (!role)
            return null;
        return {
            state: {
                kind: role.kind,
                editing: role.editing,
                confirming: role.confirmingDelete,
                changed: role.changed,
            },
            children: (_jsx(RoleScope.Provider, { value: { scope: props.scope, roleKey: props.roleKey }, children: props.children ?? (_jsxs(RoleCard, { name: role.name, roleKey: role.key, typeLabel: typeLabelOf(t.copy, role), groups: groupsOf(props.scope === "team"
                        ? t.data.roles.groups
                        : t.data.productRoles.groups), permissions: new Set(role.permissions), fullAccess: role.fullAccess, ...(role.memberCount !== null
                        ? { memberCount: role.memberCount }
                        : {}), actionsSlot: _jsx(RoleActions, {}), children: [_jsx(RoleChangedNotice, {}), _jsx(RoleDeleteNote, {}), _jsx(RoleEditor, {})] })) })),
        };
    },
});
const RoleActions = part("role-actions", {
    tag: "div",
    displayName: "RoleActions",
    className: "fs-team__roleactions",
    use: (t, props) => {
        const found = useRole(t, "RoleActions");
        if (!found || !roleActionsShown(t, found.role, found.manage))
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RoleOwnerLock, {}), _jsx(RoleDeleteConfirm, {}), _jsx(RoleEditButton, {}), _jsx(RoleDeleteButton, {})] })),
        };
    },
});
const RoleOwnerLock = part("role-owner-lock", {
    tag: "span",
    displayName: "RoleOwnerLock",
    className: "fs-team__locked",
    use: (t, props) => {
        const found = useRole(t, "RoleOwnerLock");
        return found?.role.kind === "owner"
            ? {
                children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(LockIcon, {}), t.copy.ownerLock] })),
            }
            : null;
    },
});
/** Edit and delete are offered on a role nobody has open, never on Owner. */
function roleIdle(t, found) {
    return (found !== null &&
        found.manage &&
        found.role.kind !== "owner" &&
        t.roleEditor === null);
}
const RoleEditButton = part("role-edit-button", {
    tag: "button",
    displayName: "RoleEditButton",
    className: "fs-team__btn fs-team__btn--secondary",
    use: (t, props) => {
        const found = useRole(t, "RoleEditButton");
        if (!roleIdle(t, found))
            return null;
        const { role } = found;
        return {
            props: {
                "aria-label": t.copy.editPermissionsFor(role.name),
                onClick: () => void t.actions.openRoleEdit({
                    scope: role.kind === "product" ? "product" : "team",
                    roleKey: role.key,
                }),
            },
            children: props.children ?? t.copy.editPermissions,
        };
    },
});
const RoleDeleteButton = part("role-delete-button", {
    tag: "button",
    displayName: "RoleDeleteButton",
    className: "fs-team__rowaction",
    use: (t, props) => {
        const found = useRole(t, "RoleDeleteButton");
        // Only a custom team role, or a product role, can be deleted.
        if (!roleIdle(t, found) || found.role.kind === "builtin")
            return null;
        const { role } = found;
        return {
            state: { destructive: true, confirm: true },
            props: {
                "aria-label": t.copy.deleteRoleNamed(role.name),
                // Asks first: the flow moves to its confirm step.
                onClick: () => void t.actions.deleteRole({
                    scope: role.kind === "product" ? "product" : "team",
                    roleKey: role.key,
                }),
            },
            children: props.children ?? t.copy.deleteRole,
        };
    },
});
const RoleDeleteConfirm = part("role-delete-confirm", {
    tag: "span",
    displayName: "RoleDeleteConfirm",
    className: "fs-team__confirm",
    use: (t, props) => {
        const found = useRole(t, "RoleDeleteConfirm");
        if (!found || !found.manage || found.role.editing)
            return null;
        if (!found.role.confirmingDelete)
            return null;
        const busy = rolesBusy(t);
        return {
            state: { pending: busy },
            children: props.children ?? (_jsx(ConfirmButtons, { t: t, confirmLabel: t.copy.confirmDeleteRole, confirmAria: t.copy.confirmDeleteRoleNamed(found.role.name), busy: busy, laneBusy: busy })),
        };
    },
});
const RoleChangedNotice = part("role-changed-notice", {
    tag: "p",
    displayName: "RoleChangedNotice",
    className: "fs-team__editornote",
    use: (t, props) => {
        const found = useRole(t, "RoleChangedNotice");
        return found?.role.changed
            ? {
                props: { role: "status" },
                children: props.children ?? t.copy.roleChanged,
            }
            : null;
    },
});
const RoleDeleteNote = part("role-delete-note", {
    tag: "p",
    displayName: "RoleDeleteNote",
    className: "fs-team__editornote",
    use: (t, props) => {
        const found = useRole(t, "RoleDeleteNote");
        if (!found?.role.confirmingDelete)
            return null;
        const { role } = found;
        return {
            children: props.children ??
                (found.scope === "team"
                    ? t.copy.teamRoleDeleteNote(role.memberCount ?? 0)
                    : t.copy.productRoleDeleteNote),
        };
    },
});
const RoleEditor = part("role-editor", {
    tag: "div",
    displayName: "RoleEditor",
    className: "fs-team__editor",
    use: (t, props) => {
        const grantable = useGrantable(t);
        const found = useRole(t, "RoleEditor");
        if (!found?.role.editing)
            return null;
        const { role, scope } = found;
        const busy = rolesBusy(t);
        const onSave = (result) => void t.actions.saveRole({
            name: result.name,
            permissions: [...result.permissions],
            fullAccess: result.fullAccess,
            nameChanged: result.nameChanged,
            permissionsChanged: result.permissionsChanged,
        });
        return {
            state: { scope, pending: busy },
            children: props.children ??
                (scope === "team" ? (_jsx(EditPanelBody, { groups: groupsOf(t.data.roles.groups), saved: new Set(role.permissions), nameEditable: role.kind === "custom", savedName: role.name, note: role.kind === "builtin" ? t.copy.builtInRoleNote : undefined, requireOne: false, grantable: grantable, defaults: role.defaultPermissions
                        ? new Set(role.defaultPermissions)
                        : undefined, busy: busy, onCancel: () => void t.actions.closeRoleEditor(), onSave: onSave })) : (_jsx(EditPanelBody, { groups: groupsOf(t.data.productRoles.groups), saved: new Set(role.permissions), savedFullAccess: role.fullAccess, allowFullAccess: true, nameEditable: true, savedName: role.name, requireOne: true, busy: busy, onCancel: () => void t.actions.closeRoleEditor(), onSave: onSave }))),
        };
    },
});
/* ── Product roles ─────────────────────────────────────────────── */
const ProductRolesScope = scopeContext("ProductRoles");
const ProductRoles = part("product-roles", {
    tag: "div",
    displayName: "ProductRoles",
    className: "fs-team__subsection",
    use: (t, props) => {
        const uid = useId();
        if (!showProductRoles(t))
            return null;
        return {
            state: { enabled: t.data.productRoles.enabled },
            props: { "aria-labelledby": `${uid}-product-title` },
            children: (_jsx(ProductRolesScope.Provider, { value: { uid }, children: props.children })),
        };
    },
});
const ProductRolesTitle = part("product-roles-title", {
    tag: "h3",
    displayName: "ProductRolesTitle",
    className: "fs-team__subtitle",
    use: (t, props) => {
        const { uid } = ProductRolesScope.use("ProductRolesTitle");
        return {
            props: { id: `${uid}-product-title` },
            children: props.children ?? t.copy.productRolesTitle,
        };
    },
});
const ProductRolesDescription = part("product-roles-description", {
    tag: "p",
    displayName: "ProductRolesDescription",
    className: "fs-team__sub",
    use: (t, props) => ({
        children: props.children ?? t.copy.productRolesDescription,
    }),
});
const ProductRolesActions = part("product-roles-actions", {
    tag: "span",
    displayName: "ProductRolesActions",
    className: "fs-team__subheadactions",
    use: (t, props) => showProductRoles(t) && t.data.productRoles.manage
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(ProductRoleCreateButton, {}), _jsx(ProductRolesToggle, {})] })),
        }
        : null,
});
const ProductRoleCreateButton = part("product-role-create-button", {
    tag: "button",
    displayName: "ProductRoleCreateButton",
    className: "fs-team__btn fs-team__btn--secondary",
    use: (t, props) => {
        const { manage, enabled } = t.data.productRoles;
        if (!showProductRoles(t) || !manage || !enabled || t.roleEditor !== null)
            return null;
        return {
            props: {
                onClick: () => void t.actions.openRoleCreate({ scope: "product" }),
            },
            children: props.children ?? t.copy.newProductRole,
        };
    },
});
const ProductRolesToggle = part("product-roles-toggle", {
    tag: "button",
    displayName: "ProductRolesToggle",
    className: "fs-team__btn",
    use: (t, props) => {
        const { manage, enabled } = t.data.productRoles;
        if (!showProductRoles(t) || !manage)
            return null;
        const disabled = rolesBusy(t);
        return {
            state: { disabled, enabled },
            className: enabled ? "fs-team__btn--ghost" : "fs-team__btn--primary",
            props: {
                disabled,
                onClick: () => void t.actions.setProductRolesEnabled({ enabled: !enabled }),
            },
            children: props.children ??
                (enabled ? t.copy.turnOffProductRoles : t.copy.turnOnProductRoles),
        };
    },
});
const ProductDefaultRole = part("product-default-role", {
    tag: "div",
    displayName: "ProductDefaultRole",
    className: "fs-team__field fs-team__defaultrole",
    use: (t, props) => {
        const { uid: id } = ProductRolesScope.use("ProductDefaultRole");
        const { manage, enabled, defaultRoleKey, list } = t.data.productRoles;
        if (!showProductRoles(t) || !enabled)
            return null;
        const disabled = !manage || rolesBusy(t);
        return {
            state: { disabled },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("label", { className: "fs-team__label", htmlFor: `${id}-default-role`, children: t.copy.defaultProductRole }), _jsxs("select", { id: `${id}-default-role`, className: "fs-team__select", value: defaultRoleKey, disabled: disabled, onChange: (event) => void t.actions.setDefaultProductRole({
                            roleKey: event.target.value,
                        }), children: [_jsx("option", { value: "", children: t.copy.noDefaultProductRole }), list.map((role) => (_jsx("option", { value: role.key, children: role.name }, role.key)))] })] })),
        };
    },
});
const ProductRoleListElement = part("product-role-list", {
    tag: "ul",
    displayName: "ProductRoleList",
    className: "fs-team__rolelist",
    use: (t, props) => {
        if (!showProductRoles(t) || !t.data.productRoles.enabled)
            return null;
        const renderRole = props.children;
        return {
            children: (_jsxs(_Fragment, { children: [_jsx(ProductRolesEmpty, {}), t.data.productRoles.list.map((role) => (_jsx(Fragment, { children: renderRole ? (renderRole(role)) : (_jsx(RoleCardPart, { scope: "product", roleKey: role.key })) }, role.key)))] })),
        };
    },
});
const ProductRoleList = ProductRoleListElement;
const ProductRolesEmpty = part("product-roles-empty", {
    tag: "li",
    displayName: "ProductRolesEmpty",
    className: "fs-team__empty",
    use: (t, props) => showProductRoles(t) &&
        t.data.productRoles.enabled &&
        t.data.productRoles.list.length === 0
        ? { children: props.children ?? t.copy.noProductRoles }
        : null,
});
const RolesToast = part("roles-toast", {
    tag: "div",
    displayName: "RolesToast",
    className: "fs-team__toastregion",
    use: (t, props) => ({
        props: { role: "status", "aria-live": "polite" },
        children: props.children ??
            (t.notices.roles && (_jsx("div", { className: "fs-team__toast", children: t.notices.roles.message }))),
    }),
});
/* ── The compact roster ────────────────────────────────────────── */
const Roster = part("roster", {
    tag: "section",
    displayName: "Roster",
    className: "fs-card",
    use: (t, props) => ({
        state: { loading: t.loading },
        props: {},
        children: props.children,
    }),
});
const RosterTitle = part("roster-title", {
    tag: "h3",
    displayName: "RosterTitle",
    className: "fs-card__title",
    use: (t, props) => ({ children: props.children ?? t.copy.rosterTitle }),
});
const RosterNote = part("roster-note", {
    tag: "p",
    displayName: "RosterNote",
    className: "fs-card__note fs-muted",
    use: (t, props) => 
    // The platform's reason, while the viewer cannot manage the roster.
    !t.can.changeMemberRole && t.data.teamUnavailableReason
        ? { children: props.children ?? t.data.teamUnavailableReason }
        : null,
});
const RosterActionError = part("roster-action-error", {
    tag: "p",
    displayName: "RosterActionError",
    className: "fs-error fs-card__note",
    use: (t, props) => {
        const error = t.sectionErrors.members;
        return (error && {
            state: { code: error.code },
            props: { "aria-live": "polite" },
            children: props.children ?? errorText(t.copy, error),
        });
    },
});
const RosterLoading = part("roster-loading", {
    tag: "div",
    displayName: "RosterLoading",
    className: "fs-skeleton-group",
    use: (t, props) => t.loading
        ? {
            props: {
                role: "status",
                "aria-label": t.copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: t.copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const RosterError = part("roster-error", {
    tag: "p",
    displayName: "RosterError",
    className: "fs-error",
    use: (t, props) => !t.loading && t.error
        ? {
            state: { code: t.error.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ?? errorText(t.copy, t.error),
        }
        : null,
});
const RosterListElement = part("roster-list", {
    tag: "ul",
    displayName: "RosterList",
    className: "fs-rows",
    use: (t, props) => {
        if (t.loading || t.error || t.data.members.length === 0)
            return null;
        const renderMember = props.children;
        return {
            children: t.data.members.map((member) => (_jsx(Fragment, { children: renderMember ? (renderMember(member)) : (_jsx(RosterRow, { memberId: member.id })) }, member.id))),
        };
    },
});
const RosterList = RosterListElement;
const RosterEmpty = part("roster-empty", {
    tag: "p",
    displayName: "RosterEmpty",
    className: "fs-muted",
    use: (t, props) => t.loading || t.error || t.data.members.length > 0
        ? null
        : { children: props.children ?? t.copy.noMembers },
});
const RosterRowScope = scopeContext("RosterRow");
function useRosterMember(t, partName) {
    const id = RosterRowScope.use(partName);
    return t.data.members.find((member) => member.id === id) ?? null;
}
const RosterRow = part("roster-row", {
    tag: "li",
    displayName: "RosterRow",
    className: "fs-row",
    own: ["memberId"],
    use: (t, props) => {
        const member = t.data.members.find((entry) => entry.id === props.memberId);
        if (!member)
            return null;
        return {
            state: { self: member.seat.isSelf, pending: memberBusy(t, member) },
            children: (_jsx(RosterRowScope.Provider, { value: member.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RosterIdentity, {}), _jsx(RosterActions, {})] })) })),
        };
    },
});
const RosterIdentity = part("roster-identity", {
    tag: "span",
    displayName: "RosterIdentity",
    className: "fs-row__main",
    use: (t, props) => {
        const member = useRosterMember(t, "RosterIdentity");
        return (member && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { children: member.label }), member.seat.isSelf && (_jsx("span", { className: "fs-tag fs-tag--muted", children: t.copy.rosterYou }))] })),
        });
    },
});
const RosterActions = part("roster-actions", {
    tag: "span",
    displayName: "RosterActions",
    className: "fs-row__actions",
    use: (t, props) => {
        const member = useRosterMember(t, "RosterActions");
        return (member && {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(RosterRoleLabel, {}), _jsx(RosterRoleSelect, {}), _jsx(RosterRole, {}), _jsx(RosterRemoveButton, {})] })),
        });
    },
});
const RosterRoleLabel = part("roster-role-label", {
    tag: "label",
    displayName: "RosterRoleLabel",
    className: "fs-sr-only",
    use: (t, props) => {
        const member = useRosterMember(t, "RosterRoleLabel");
        return member?.seat.canChangeRole
            ? {
                props: { htmlFor: `role-${member.id}` },
                children: props.children ?? t.copy.roleFor(member.label),
            }
            : null;
    },
});
const RosterRoleSelect = part("roster-role-select", {
    tag: "select",
    displayName: "RosterRoleSelect",
    className: "fs-select fs-select--sm",
    use: (t) => {
        const member = useRosterMember(t, "RosterRoleSelect");
        if (!member?.seat.canChangeRole)
            return null;
        const disabled = memberBusy(t, member);
        return {
            state: { disabled },
            props: {
                id: `role-${member.id}`,
                value: member.teamRole,
                disabled,
                onChange: (event) => void t.actions.changeMemberRole({
                    memberId: member.id,
                    teamRole: event.target.value,
                }),
            },
            children: t.data.definedRoleOptions.map((option) => (_jsx("option", { value: option.value, disabled: option.disabled, children: option.label }, option.value))),
        };
    },
});
const RosterRole = part("roster-role", {
    tag: "span",
    displayName: "RosterRole",
    className: "fs-tag fs-tag--muted",
    use: (t, props) => {
        const member = useRosterMember(t, "RosterRole");
        if (!member || member.seat.canChangeRole)
            return null;
        return {
            state: { locked: member.seat.lockReason !== null },
            props: { title: member.seat.lockReason ?? undefined },
            children: props.children ?? member.roleName,
        };
    },
});
const RosterRemoveButton = part("roster-remove-button", {
    tag: "button",
    displayName: "RosterRemoveButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (t, props) => {
        const member = useRosterMember(t, "RosterRemoveButton");
        if (!member?.seat.canRemove)
            return null;
        return {
            // The compact roster removes at once, as it always has.
            state: { destructive: true },
            props: {
                // One roster change at a time: the flow answers "busy" while
                // another is being sent.
                disabled: t.lanes.members !== null,
                "aria-label": t.copy.removeMember(member.label),
                onClick: () => void t.actions.removeMember({ memberId: member.id, confirmed: true }),
            },
            children: props.children ?? t.copy.remove,
        };
    },
});
/* ── Accepting an invitation ───────────────────────────────────── */
const InvitationScope = scopeContext("Invitation");
const accepting = (t) => t.lanes.invite?.action === "acceptInvite";
const Invitation = part("invitation", {
    tag: "section",
    displayName: "Invitation",
    className: "fs-card fs-accept-invite",
    own: ["token", "onAccepted"],
    use: (t, props) => {
        // The emailed link carries the token in its `token` query parameter.
        const token = props.token ??
            (typeof window !== "undefined"
                ? (new URLSearchParams(window.location.search).get("token") ?? "")
                : "");
        return {
            state: {
                status: t.invitation.accepted
                    ? "accepted"
                    : accepting(t)
                        ? "accepting"
                        : t.invitation.error
                            ? "error"
                            : "idle",
            },
            children: (_jsx(InvitationScope.Provider, { value: { token, onAccepted: props.onAccepted }, children: props.children })),
        };
    },
});
const InvitationTitle = part("invitation-title", {
    tag: "h3",
    displayName: "InvitationTitle",
    className: "fs-card__title",
    use: (t, props) => ({ children: props.children ?? t.copy.invitationTitle }),
});
const InvitationAccepted = part("invitation-accepted", {
    tag: "p",
    displayName: "InvitationAccepted",
    className: "fs-card__note",
    use: (t, props) => t.invitation.accepted
        ? {
            props: { "aria-live": "polite" },
            children: props.children ?? t.copy.invitationAccepted,
        }
        : null,
});
const InvitationError = part("invitation-error", {
    tag: "p",
    displayName: "InvitationError",
    className: "fs-error fs-card__note",
    use: (t, props) => {
        const error = t.invitation.error;
        return error && !t.invitation.accepted
            ? {
                state: { code: error.code },
                props: { "aria-live": "polite" },
                children: props.children ?? errorText(t.copy, error),
            }
            : null;
    },
});
const InvitationHint = part("invitation-hint", {
    tag: "p",
    displayName: "InvitationHint",
    className: "fs-card__note fs-muted",
    use: (t, props) => t.invitation.accepted
        ? null
        : { children: props.children ?? t.copy.invitationHint },
});
const InvitationAcceptButton = part("invitation-accept-button", {
    tag: "button",
    displayName: "InvitationAcceptButton",
    className: "fs-btn fs-btn--cta fs-btn--sm",
    use: (t, props) => {
        const { token, onAccepted } = InvitationScope.use("InvitationAcceptButton");
        if (t.invitation.accepted)
            return null;
        const pending = accepting(t);
        const disabled = pending || !token;
        return {
            state: { disabled, pending },
            props: {
                disabled,
                onClick: () => void t.actions.acceptInvite({ token }).then((result) => {
                    if (result.ok)
                        onAccepted?.();
                }),
            },
            children: props.children ??
                (pending ? t.copy.accepting : t.copy.acceptInvitation),
        };
    },
});
/**
 * The team surfaces as parts you arrange yourself: the members table with
 * the invite form and pending invitations, the roles and permissions, the
 * compact roster, the standalone invitations card, and accepting an
 * invitation. Put any of them under
 * `Team.Root`; leave one out and that piece is simply absent. Every part
 * takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="team-<part>"` plus its state as `data-*` attributes.
 *
 * Only what the viewer may do is offered: a seat they may not change shows
 * its role locked with the reason, the last owner cannot be removed, and the
 * Owner role can never be edited or deleted. `<FsTeam>`, `<TeamPanel>`,
 * `<FsInviteMembers>`, `<FsAcceptInvite>` and the section components are
 * themselves arrangements of these parts.
 *
 * @category Team
 * @example Members without the product roles column
 * ```tsx
 * import { Team } from "@farthershore/farthershore-js/components";
 *
 * export function People() {
 *   return (
 *     <Team.Root sections="members">
 *       <Team.Members>
 *         <Team.MembersTitle>People</Team.MembersTitle>
 *         <Team.InviteForm />
 *         <Team.MembersError />
 *         <Team.MembersTable>
 *           <Team.MembersBody>
 *             {(row) =>
 *               row.kind === "member" ? (
 *                 <Team.MemberRow memberId={row.member.id}>
 *                   <Team.MemberIdentity />
 *                   <Team.MemberRole />
 *                   <Team.MemberActions />
 *                 </Team.MemberRow>
 *               ) : (
 *                 <Team.InviteRow inviteId={row.invitation.id} />
 *               )
 *             }
 *           </Team.MembersBody>
 *         </Team.MembersTable>
 *         <Team.MembersToast />
 *       </Team.Members>
 *     </Team.Root>
 *   );
 * }
 * ```
 */
export const Team = {
    Root,
    Page,
    ReadOnlyNotice,
    Members,
    MembersTitle,
    MembersDescription,
    InviteForm,
    InviteEmail,
    InviteRole,
    InviteSubmit,
    InviteError,
    InviteProductRoles,
    InviteHint,
    InviteLink,
    MembersUnavailable,
    MembersError,
    StaleRolesNotice,
    MembersTable,
    MembersBody,
    MembersLoading,
    MembersLoadError,
    MembersEmpty,
    MemberRow,
    MemberIdentity,
    MemberRole,
    MemberProductRoles,
    MemberJoined,
    MemberActions,
    MemberLastOwner,
    MemberRemoveButton,
    MemberRemoveConfirm,
    InviteRow,
    InviteIdentity,
    InviteRoleLabel,
    InviteProductRoleNames,
    InviteSent,
    InviteActions,
    InviteRevokeButton,
    InviteRevokeConfirm,
    MembersToast,
    Invites,
    InvitesTitle,
    InvitesDescription,
    InvitesError,
    InvitesForm,
    InvitesEmailField,
    InvitesRoleField,
    InvitesProductRoles,
    InvitesSendButton,
    InvitesSentNotice,
    InvitesPendingList,
    InvitesPending,
    InvitesPendingSummary,
    InvitesRevokeButton,
    Roles,
    RolesTitle,
    RolesDescription,
    RolesViewOnly,
    RoleCreateButton,
    RolesNotice,
    RolesError,
    RoleCreateForm,
    RoleList,
    RoleCard: RoleCardPart,
    RoleActions,
    RoleOwnerLock,
    RoleEditButton,
    RoleDeleteButton,
    RoleDeleteConfirm,
    RoleChangedNotice,
    RoleDeleteNote,
    RoleEditor,
    ProductRoles,
    ProductRolesTitle,
    ProductRolesDescription,
    ProductRolesActions,
    ProductRoleCreateButton,
    ProductRolesToggle,
    ProductDefaultRole,
    ProductRoleList,
    ProductRolesEmpty,
    RolesToast,
    Roster,
    RosterTitle,
    RosterNote,
    RosterActionError,
    RosterLoading,
    RosterError,
    RosterList,
    RosterEmpty,
    RosterRow,
    RosterIdentity,
    RosterActions,
    RosterRoleLabel,
    RosterRoleSelect,
    RosterRole,
    RosterRemoveButton,
    Invitation,
    InvitationTitle,
    InvitationAccepted,
    InvitationError,
    InvitationHint,
    InvitationAcceptButton,
};
