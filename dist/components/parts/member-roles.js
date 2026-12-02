"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// MemberRoles.* — the team roster as named parts over one flow.
//
//   <MemberRoles.Root>
//     <MemberRoles.Title />
//     <MemberRoles.Unavailable />
//     <MemberRoles.ActionError />
//     <MemberRoles.StaleNotice />
//     <MemberRoles.Loading />
//     <MemberRoles.Error />
//     <MemberRoles.Empty />
//     <MemberRoles.Table />        (one MemberRoles.Member row per member)
//   </MemberRoles.Root>
//
// Each part shows itself only when it applies (`RemoveButton` only on a seat
// the viewer may remove, `RemoveConfirm` while a removal waits for
// confirmation, `TeamRoleSelect` only on a seat whose role the viewer may
// change), so an arrangement lists them all and never branches.
// `<FsMemberRoles>` is exactly such an arrangement. HEADLESS: stable `.fs-*`
// classes, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { memberRolesParts, } from "../../flows/member-roles.js";
import { useMemberRolesFlow, } from "../../react/use-member-roles-flow.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { useConfirmFocus, useConfirmFocusContext } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({ displayName: "MemberRoles", definition: memberRolesParts });
const { part } = family;
const errorText = (m, code, message) => m.copy.errors[code] ?? message;
/** The roster is on screen: loaded, read without error, not empty. */
const listed = (m) => !m.loading && !m.error && m.data.members.length > 0;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card fs-members",
    use: (m, props) => m.status === "closed"
        ? null
        : {
            state: { status: m.status, access: m.access },
            children: props.children,
        },
});
const RootInner = forwardRef(function RootInner({ flow, copy, canManage, canRemove, onMembersChanged, ...rest }, ref) {
    const m = useMemberRolesFlow({
        flow,
        copy,
        canManage,
        canRemove,
        onMembersChanged,
    });
    const withFocus = useConfirmFocus({
        busy: m.pending !== null || m.loading,
        failed: m.errors.action !== null,
    });
    return (_jsx(family.Provider, { value: m, children: withFocus(_jsx(RootElement, { ref: ref, ...rest })) }));
});
/**
 * The top of a `MemberRoles` arrangement. It runs the roster flow (or takes
 * one) and provides it to every part below, inside a boundary that contains
 * a part that throws (`crashed` replaces its notice).
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Team members", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "MemberRoles.Root";
/* ── Notices ───────────────────────────────────────────────────── */
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (m, props) => ({
        // Where focus lands once the last member it can reach is gone.
        ref: useConfirmFocusContext()?.list,
        children: props.children ?? m.copy.title,
    }),
});
const Unavailable = part("unavailable", {
    tag: "p",
    displayName: "Unavailable",
    className: "fs-error fs-card__note",
    use: (m, props) => m.data.ok
        ? null
        : {
            children: props.children ?? m.data.unavailableReason ?? m.copy.unavailable,
        },
});
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: (m, props) => m.errors.action
        ? {
            state: { code: m.errors.action.code },
            props: { "aria-live": "polite" },
            children: props.children ??
                errorText(m, m.errors.action.code, m.errors.action.message),
        }
        : null,
});
const StaleNotice = part("stale-notice", {
    tag: "div",
    displayName: "StaleNotice",
    className: "fs-members__stale",
    use: (m, props) => {
        const labels = m.data.staleMemberLabels;
        if (labels.length === 0)
            return null;
        return {
            props: { role: "status" },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("strong", { children: m.copy.staleTitle }), " ", labels.join(", "), " ", m.copy.staleBody(labels.length)] })),
        };
    },
});
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: (m, props) => m.loading
        ? {
            props: {
                role: "status",
                "aria-label": m.copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: m.copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: (m, props) => !m.loading && m.error
        ? {
            state: { code: m.error.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ?? errorText(m, m.error.code, m.error.message),
        }
        : null,
});
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: (m, props) => !m.loading && !m.error && m.data.members.length === 0
        ? { children: props.children ?? m.copy.empty }
        : null,
});
const TableElement = part("table", {
    tag: "table",
    displayName: "Table",
    className: "fs-table fs-members__table",
    use: (m, props) => {
        if (!listed(m))
            return null;
        const renderMember = props.children;
        return {
            children: (_jsxs(_Fragment, { children: [_jsx("caption", { className: "fs-sr-only", children: m.copy.caption }), _jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", children: m.copy.userColumn }), _jsx("th", { scope: "col", children: m.copy.roleColumn }), m.data.productRoles.length > 0 && (_jsx("th", { scope: "col", children: m.copy.productRolesColumn })), _jsx("th", { scope: "col", children: m.copy.joinedColumn }), _jsx("th", { scope: "col", children: m.copy.actionsColumn })] }) }), _jsx("tbody", { children: m.data.members.map((member) => (_jsx(Fragment, { children: renderMember ? (renderMember(member)) : (_jsx(Member, { memberId: member.id })) }, member.id))) })] })),
        };
    },
});
const Table = TableElement;
/* ── One member ────────────────────────────────────────────────── */
const MemberContext = createContext(null);
/** The member of the surrounding `<MemberRoles.Member>`. */
function useMember(m, partName) {
    const id = useContext(MemberContext);
    if (id === null) {
        throw new FartherShoreConfigError(`<MemberRoles.${partName}> must be used inside <MemberRoles.Member>.`);
    }
    return m.data.members.find((member) => member.id === id) ?? null;
}
const busyOn = (m, member) => m.pending?.id === member.id;
const confirmingRemove = (m, member) => m.confirming?.action === "removeMember" && m.confirming.id === member.id;
const Member = part("member", {
    tag: "tr",
    displayName: "Member",
    own: ["memberId"],
    use: (m, props) => {
        const focus = useConfirmFocusContext();
        const member = m.data.members.find((entry) => entry.id === props.memberId);
        if (!member)
            return null;
        return {
            ref: focus?.row(member.id),
            state: {
                self: member.isSelf,
                pending: busyOn(m, member),
                confirming: confirmingRemove(m, member),
            },
            children: (_jsx(MemberContext.Provider, { value: member.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("td", { children: [_jsx(MemberName, {}), _jsx(SelfTag, {})] }), _jsxs("td", { children: [_jsx(TeamRoleLabel, {}), _jsx(TeamRoleSelect, {}), _jsx(TeamRoleLocked, {})] }), m.data.productRoles.length > 0 && (_jsxs("td", { children: [_jsx(ProductRoles, {}), _jsx(ProductRolesSummary, {}), member.staleRoleKeys.map((key) => (_jsx(StaleRole, { roleKey: key }, key)))] })), _jsx("td", { children: member.joinedAt
                                ? new Date(member.joinedAt).toLocaleDateString()
                                : m.copy.none }), _jsxs("td", { children: [_jsx(RemoveButton, {}), _jsx(RemoveConfirm, {})] })] })) })),
        };
    },
});
// A table row carries no class of its own.
const MemberName = part("member-name", {
    tag: "span",
    displayName: "MemberName",
    className: "fs-members__name",
    use: (m, props) => {
        const member = useMember(m, "MemberName");
        return member && { children: props.children ?? member.label };
    },
});
const SelfTag = part("self-tag", {
    tag: "span",
    displayName: "SelfTag",
    className: "fs-tag fs-tag--muted",
    use: (m, props) => {
        const member = useMember(m, "SelfTag");
        return member?.isSelf ? { children: props.children ?? m.copy.you } : null;
    },
});
const TeamRoleLabel = part("team-role-label", {
    tag: "label",
    displayName: "TeamRoleLabel",
    className: "fs-sr-only",
    use: (m, props) => {
        const member = useMember(m, "TeamRoleLabel");
        if (!member?.canChangeRole)
            return null;
        return {
            props: { htmlFor: `fs-role-${member.id}` },
            children: props.children ?? m.copy.roleFor(member.label),
        };
    },
});
const TeamRoleSelect = part("team-role-select", {
    tag: "select",
    displayName: "TeamRoleSelect",
    className: "fs-select fs-select--sm",
    use: (m, props) => {
        const member = useMember(m, "TeamRoleSelect");
        if (!member?.canChangeRole)
            return null;
        const disabled = busyOn(m, member);
        return {
            state: { disabled },
            props: {
                id: `fs-role-${member.id}`,
                value: member.teamRole,
                disabled,
                onChange: (event) => void m.actions.changeTeamRole({
                    memberId: member.id,
                    teamRole: event.target.value,
                }),
            },
            children: props.children ??
                m.data.teamRoleOptions.map((role) => (_jsx("option", { value: role.key, disabled: !role.grantable, children: role.name }, role.key))),
        };
    },
});
const TeamRoleLocked = part("team-role-locked", {
    tag: "span",
    displayName: "TeamRoleLocked",
    use: (m, props) => {
        const member = useMember(m, "TeamRoleLocked");
        if (!member || member.canChangeRole)
            return null;
        return {
            props: { title: member.lockReason ?? undefined },
            children: props.children ?? member.heldRoleName,
        };
    },
});
const ProductRoles = part("product-roles", {
    tag: "span",
    displayName: "ProductRoles",
    className: "fs-members__roleopts",
    use: (m, props) => {
        const member = useMember(m, "ProductRoles");
        if (!member || !m.can.toggleProductRole)
            return null;
        const disabled = busyOn(m, member);
        return {
            state: { disabled },
            props: {
                role: "group",
                "aria-label": m.copy.productRolesFor(member.label),
            },
            children: props.children ??
                m.data.productRoles.map((role) => (_jsxs("label", { className: "fs-keygrant__opt", children: [_jsx("input", { type: "checkbox", checked: member.productRoleKeys.includes(role.roleKey), disabled: disabled, onChange: () => void m.actions.toggleProductRole({
                                memberId: member.id,
                                roleKey: role.roleKey,
                            }) }), " ", role.name] }, role.roleKey))),
        };
    },
});
const ProductRolesSummary = part("product-roles-summary", {
    tag: "span",
    displayName: "ProductRolesSummary",
    use: (m, props) => {
        const member = useMember(m, "ProductRolesSummary");
        if (!member || m.can.toggleProductRole)
            return null;
        return {
            children: props.children ??
                (member.productRoleKeys
                    .filter((key) => !member.staleRoleKeys.includes(key))
                    .join(", ") ||
                    m.copy.none),
        };
    },
});
const StaleRole = part("stale-role", {
    tag: "span",
    displayName: "StaleRole",
    className: "fs-tag fs-tag--err",
    own: ["roleKey"],
    use: (m, props) => {
        const member = useMember(m, "StaleRole");
        // A stale role grants nothing; it is shown struck through.
        if (!member?.staleRoleKeys.includes(props.roleKey))
            return null;
        return { children: props.children ?? _jsx("s", { children: props.roleKey }) };
    },
});
const RemoveButton = part("remove-button", {
    tag: "button",
    displayName: "RemoveButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (m, props) => {
        const focus = useConfirmFocusContext();
        const member = useMember(m, "RemoveButton");
        if (!member?.canRemove || confirmingRemove(m, member))
            return null;
        const pending = busyOn(m, member);
        // One change at a time: the flow answers "busy" while another member's
        // is being sent.
        const disabled = m.pending !== null;
        return {
            state: { disabled, pending, destructive: true, confirm: true },
            props: {
                type: "button",
                "aria-label": m.copy.removeMember(member.label),
                disabled,
                // Asks first: the flow moves to its confirm step.
                onClick: (event) => {
                    focus?.opened(member.id, event.currentTarget);
                    void m.actions.removeMember({ memberId: member.id });
                },
            },
            children: props.children ?? (pending ? m.copy.removing : m.copy.remove),
        };
    },
});
const RemoveConfirm = part("remove-confirm", {
    tag: "span",
    displayName: "RemoveConfirm",
    className: "fs-members__confirm",
    use: (m, props) => {
        const member = useMember(m, "RemoveConfirm");
        if (!member || !confirmingRemove(m, member))
            return null;
        return {
            props: { role: "group", "aria-label": m.copy.confirmRemoveGroup },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("span", { className: "fs-muted fs-members__confirm-q", children: m.copy.removeQuestion }), _jsx(RemoveConfirmButton, {}), _jsx(RemoveCancelButton, {})] })),
        };
    },
});
const RemoveConfirmButton = part("remove-confirm-button", {
    tag: "button",
    displayName: "RemoveConfirmButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (m, props) => {
        const focus = useConfirmFocusContext();
        const member = useMember(m, "RemoveConfirmButton");
        if (!member || !confirmingRemove(m, member))
            return null;
        return {
            state: { destructive: true },
            props: {
                disabled: m.pending !== null || !m.can.confirm,
                "aria-label": m.copy.confirmRemoveMember(member.label),
                onClick: (event) => {
                    const outcome = m.actions.confirm();
                    focus?.done(member.id, m.copy.memberRemoved(member.label), event.currentTarget, outcome);
                },
            },
            children: props.children ?? m.copy.confirm,
        };
    },
});
const RemoveCancelButton = part("remove-cancel-button", {
    tag: "button",
    displayName: "RemoveCancelButton",
    className: "fs-linkbtn",
    use: (m, props) => {
        const focus = useConfirmFocusContext();
        const member = useMember(m, "RemoveCancelButton");
        if (!member || !confirmingRemove(m, member))
            return null;
        return {
            props: {
                onClick: (event) => {
                    focus?.cancelled(member.id, event.currentTarget);
                    void m.actions.cancel();
                },
            },
            children: props.children ?? m.copy.cancel,
        };
    },
});
/**
 * The team roster as parts you arrange yourself. Put any of them under
 * `MemberRoles.Root`; leave one out and that piece is simply absent. Every
 * part takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="member-roles-<part>"` plus its state as `data-*` attributes.
 *
 * What the viewer may do to each seat matches `<FsMemberRoles>`, which is
 * itself an arrangement of these parts: their own seat, an owner of the
 * organization and the last owner are never offered for a change or removal,
 * and removing a member waits for `RemoveConfirm`.
 *
 * @category Team
 * @example A roster without product roles
 * ```tsx
 * import { MemberRoles } from "@farthershore/farthershore-js/components";
 *
 * export function People() {
 *   return (
 *     <MemberRoles.Root>
 *       <MemberRoles.Title>People</MemberRoles.Title>
 *       <MemberRoles.ActionError />
 *       <MemberRoles.Loading />
 *       <MemberRoles.Error />
 *       <MemberRoles.Empty />
 *       <MemberRoles.Table>
 *         {(member) => (
 *           <MemberRoles.Member memberId={member.id}>
 *             <td>
 *               <MemberRoles.MemberName />
 *             </td>
 *             <td>
 *               <MemberRoles.RemoveButton />
 *               <MemberRoles.RemoveConfirm />
 *             </td>
 *           </MemberRoles.Member>
 *         )}
 *       </MemberRoles.Table>
 *     </MemberRoles.Root>
 *   );
 * }
 * ```
 */
export const MemberRoles = {
    Root,
    Title,
    Unavailable,
    ActionError,
    StaleNotice,
    Loading,
    Error: ErrorPart,
    Empty,
    Table,
    Member,
    MemberName,
    SelfTag,
    TeamRoleLabel,
    TeamRoleSelect,
    TeamRoleLocked,
    ProductRoles,
    ProductRolesSummary,
    StaleRole,
    RemoveButton,
    RemoveConfirm,
    RemoveConfirmButton,
    RemoveCancelButton,
};
