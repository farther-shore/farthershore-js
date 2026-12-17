// The member roles flow: the team roster and each member's roles, with no
// markup.
//
// Covers reading the roster, changing a member's team role, assigning the
// roles your business defines, and removing a member (removal waits for a
// confirm step). What the viewer may do to each seat is worked out here, from
// the platform's own answer about the caller: their own seat, an owner of the
// organization and the last owner are never offered for a change or removal,
// and nobody is offered a role with permissions they cannot grant.
import { readOptions } from "../cache.js";
import { toPublicMessage } from "../errors/index.js";
import { memberLabel } from "../member-label.js";
import { ACCESS_ROLES_RESOURCE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, createMutations, sameOptions, seatActions, TEAM_MEMBERS_RESOURCE, teamRoleErrorMessage, } from "./access-shared.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const memberId = {
    memberId: {
        type: "string",
        required: true,
        description: "The member's id on the roster.",
    },
};
/** Every action the member roles flow offers. */
export const memberRolesActions = defineActions({
    changeTeamRole: {
        input: {
            ...memberId,
            teamRole: {
                type: "string",
                required: true,
                description: "The key of the team role to give the member.",
            },
        },
        label: "Change role",
    },
    toggleProductRole: {
        input: {
            ...memberId,
            roleKey: {
                type: "string",
                required: true,
                description: "The role to assign, or to take away if already held.",
            },
        },
        label: "Assign role",
    },
    removeMember: {
        input: memberId,
        label: "Remove",
        destructive: true,
        confirm: true,
    },
    confirm: { label: "Confirm" },
    cancel: { label: "Cancel" },
    refresh: { label: "Refresh" },
    dismissError: { label: "Dismiss" },
});
/**
 * The permission each action needs. These are checked against what the
 * platform says the caller may do on this team (the `caller.actions` of the
 * team roles read), not against a permission claim — and unknown means no.
 */
const ACTION_PERMISSIONS = {
    changeTeamRole: "team:change_role",
    toggleProductRole: "team:assign_product_role",
    removeMember: "team:remove_member",
    confirm: "team:remove_member",
    cancel: "always",
    refresh: "always",
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `MemberRoles.*` part and the state attributes it emits. */
export const memberRolesParts = defineParts("member-roles", {
    root: ["status", "access"],
    title: [],
    unavailable: [],
    "action-error": ["code"],
    "stale-notice": [],
    loading: [],
    error: ["code"],
    empty: [],
    table: [],
    member: ["self", "pending", "confirming"],
    "member-name": [],
    "self-tag": [],
    "team-role-label": [],
    "team-role-select": ["disabled"],
    "team-role-locked": [],
    "product-roles": ["disabled"],
    "product-roles-summary": [],
    "stale-role": [],
    "remove-button": ["disabled", "pending", "destructive", "confirm"],
    "remove-confirm": [],
    "remove-confirm-button": ["destructive"],
    "remove-cancel-button": [],
});
export const memberRolesCopy = Object.freeze({
    title: "Team members",
    unavailable: "Team access could not be loaded. Management actions are disabled until the page can refresh.",
    staleTitle: "Stale role assignments.",
    staleBody: (count) => `${count === 1 ? "has" : "have"} roles that no longer exist (shown struck-through below). Stale roles grant nothing — re-assign these members to restore their access.`,
    loading: "Loading",
    empty: "No team members yet.",
    caption: "Team members",
    userColumn: "User",
    roleColumn: "Role",
    productRolesColumn: "Product roles",
    joinedColumn: "Joined",
    actionsColumn: "Actions",
    you: "you",
    roleFor: (label) => `Role for ${label}`,
    productRolesFor: (label) => `Product roles for ${label}`,
    none: "—",
    remove: "Remove",
    removing: "Removing…",
    removeMember: (label) => `Remove ${label}`,
    removeQuestion: "Remove this team member? They will lose access immediately.",
    confirmRemoveGroup: "Confirm removal",
    confirm: "Confirm",
    confirmRemoveMember: (label) => `Confirm removing ${label}`,
    cancel: "Cancel",
    memberRemoved: (label) => `${label} removed`,
    errors: Object.freeze({}),
});
/** Merge copy overrides onto the defaults. */
export function resolveMemberRolesCopy(overrides) {
    if (!overrides)
        return memberRolesCopy;
    return {
        ...memberRolesCopy,
        ...overrides,
        errors: { ...memberRolesCopy.errors, ...overrides.errors },
    };
}
const initial = () => ({
    team: null,
    teamLoading: true,
    teamError: null,
    selfId: null,
    teamRoles: null,
    pending: null,
    confirming: null,
    actionError: null,
});
const PENDING_STATUS = {
    changeTeamRole: "changingRole",
    toggleProductRole: "assigningRoles",
    removeMember: "removing",
};
const LOAD_FALLBACK = "We couldn't load your team. Please try again.";
/**
 * Create the member roles flow for one client and scope.
 *
 * ```ts
 * const flow = createMemberRolesFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.removeMember({ memberId });
 * await flow.actions.confirm(); // or cancel()
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useMemberRolesFlow()`.
 */
export function createMemberRolesFlow(input) {
    const { fs } = input;
    let options = {
        canManage: input.canManage,
        canRemove: input.canRemove,
        onChanged: input.onChanged,
    };
    /** The roster facts every row and action is judged by. */
    function facts(state, view) {
        const ok = state.team?.ok !== false;
        const members = state.team?.members ?? [];
        // What the caller may do comes from the platform's answer about them,
        // through the same fail-closed resolution as any other flow.
        const base = resolveCan({
            ...view.access,
            hasPermission: (permission) => callerCan(state.teamRoles, permission),
        }, ACTION_PERMISSIONS);
        const offered = view.level === "granted" && ok;
        const changesOffered = offered && (options.canManage ?? true);
        const removalOffered = offered && (options.canRemove ?? true);
        const seatContext = {
            selfId: state.selfId,
            members,
            roles: state.teamRoles,
            changesOffered,
            removalOffered,
        };
        const can = {
            ...base,
            changeTeamRole: base.changeTeamRole && changesOffered,
            toggleProductRole: base.toggleProductRole && changesOffered,
            removeMember: base.removeMember && removalOffered,
            confirm: base.confirm && removalOffered,
        };
        return { ok, members, seatContext, can };
    }
    function derive(state, view) {
        const { open } = view;
        const { ok, members, seatContext, can } = facts(state, view);
        const roles = state.teamRoles;
        const grant = callerAuthority(roles);
        const ownerTier = roles?.caller?.ownerTier === true;
        const roleName = (key) => roles?.roles.find((role) => role.key === key)?.name ??
            BUILT_IN_TEAM_ROLE_NAMES[key] ??
            key;
        const status = !open
            ? "closed"
            : state.pending
                ? (PENDING_STATUS[state.pending.action] ?? "ready")
                : state.confirming
                    ? "confirmingRemove"
                    : state.teamLoading
                        ? "loading"
                        : state.teamError
                            ? "error"
                            : "ready";
        const productRoles = open && ok ? (state.team?.availableRoles ?? []) : [];
        return {
            status,
            data: {
                members: open
                    ? members.map((member) => {
                        const seat = seatActions(member, seatContext);
                        return {
                            id: member.id,
                            label: memberLabel(member),
                            isSelf: seat.isSelf,
                            teamRole: member.teamRole,
                            heldRole: seat.teamRole,
                            heldRoleName: roleName(seat.teamRole),
                            canChangeRole: seat.canChangeRole,
                            canRemove: seat.canRemove,
                            lockReason: seat.lockReason,
                            productRoleKeys: [...(member.businessRoleKeys ?? [])],
                            staleRoleKeys: [...(member.staleRoleKeys ?? [])],
                            joinedAt: member.createdAt ?? null,
                        };
                    })
                    : [],
                teamRoleOptions: open
                    ? (roles?.roles ?? [])
                        // Only an owner may make someone an owner.
                        .filter((role) => role.kind !== "owner" || ownerTier)
                        .map((role) => ({
                        key: role.key,
                        name: role.name || BUILT_IN_TEAM_ROLE_NAMES[role.key] || role.key,
                        grantable: canGrantAll(grant, role.permissions),
                    }))
                    : [],
                productRoles: productRoles.map((role) => ({
                    roleKey: role.roleKey,
                    name: role.name,
                })),
                staleMemberLabels: open
                    ? members
                        .filter((member) => (member.staleRoleKeys?.length ?? 0) > 0)
                        .map((member) => memberLabel(member))
                    : [],
                ok: open ? ok : true,
                unavailableReason: open && !ok ? (state.team?.error ?? null) : null,
                callerActions: open ? [...(roles?.caller?.actions ?? [])] : [],
            },
            loading: open ? state.teamLoading : false,
            error: open ? state.teamError : null,
            pending: open ? state.pending : null,
            confirming: open ? state.confirming : null,
            errors: { action: open ? state.actionError : null, fields: {} },
            can,
            access: view.level,
        };
    }
    const loadTeam = (runtime, fresh = false) => {
        runtime.update({ teamLoading: true, teamError: null });
        return runtime.read("team", (signal) => fs.team.list(readOptions(signal, fresh)), (team) => ({ team, teamLoading: false, teamError: null }), (error) => ({
            team: null,
            teamLoading: false,
            teamError: {
                code: "load_failed",
                message: toPublicMessage(error, LOAD_FALLBACK),
            },
        }));
    };
    const loadCaller = (runtime, fresh = false) => runtime.read("caller", (signal) => fs.team.roles.list(readOptions(signal, fresh)), (teamRoles) => ({ teamRoles }), 
    // Unknown authority offers nothing.
    () => ({ teamRoles: null }));
    const rt = createFlowRuntime({
        initial,
        access: input.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            void loadTeam(runtime);
            void loadCaller(runtime);
            // Which seat is the viewer's own. Until it answers no seat is offered
            // for a change, so the viewer can never act on their own.
            void runtime.read("me", (signal) => fs.me({ signal }), (me) => ({ selfId: me?.member?.userExternalId ?? null }), () => ({ selfId: null }));
        },
    });
    const { refuse, run } = createMutations(rt, (action) => {
        // The host withdrew the action, or the platform now says the caller may
        // not do it (an answer still being read again is not a "no").
        const offered = action === "removeMember" || action === "confirm"
            ? options.canRemove
            : options.canManage;
        const roles = rt.state().teamRoles;
        return ((offered ?? true) &&
            (roles === null || callerCan(roles, ACTION_PERMISSIONS[action])));
    });
    const reload = (fresh = false) => {
        if (!rt.isActive())
            return;
        void loadTeam(rt, fresh);
        void loadCaller(rt, fresh);
    };
    const stopListening = [
        onResourceChanged(fs, TEAM_MEMBERS_RESOURCE, reload),
        // A role was created or deleted: the roster's role columns changed.
        onResourceChanged(fs, ACCESS_ROLES_RESOURCE, reload),
    ];
    const changed = () => {
        void loadTeam(rt);
        notifyResourceChanged(fs, TEAM_MEMBERS_RESOURCE, reload);
    };
    const current = () => facts(rt.state(), rt.view());
    const find = (id) => current().members.find((member) => member.id === id);
    const actions = {
        async changeTeamRole({ memberId: id, teamRole }) {
            const refused = refuse("changeTeamRole");
            if (refused)
                return refused;
            const member = find(id);
            if (!member)
                return failed(FLOW_ERRORS.notApplicable);
            const roles = rt.state().teamRoles;
            const next = roles?.roles.find((role) => role.key === teamRole);
            const ownerTier = roles?.caller?.ownerTier === true;
            if (!seatActions(member, current().seatContext).canChangeRole ||
                !next ||
                (next.kind === "owner" && !ownerTier) ||
                !canGrantAll(callerAuthority(roles), next.permissions))
                return failed(FLOW_ERRORS.notAllowed);
            const result = await run({ action: "changeTeamRole", id }, (error) => ({
                code: "assign_failed",
                message: teamRoleErrorMessage(error, "assign"),
            }), () => fs.team.roles.assign(id, teamRole), () => ({}));
            if (result.ok)
                changed();
            return result;
        },
        async toggleProductRole({ memberId: id, roleKey }) {
            const refused = refuse("toggleProductRole");
            if (refused)
                return refused;
            const member = find(id);
            if (!member)
                return failed(FLOW_ERRORS.notApplicable);
            const held = member.businessRoleKeys ?? [];
            // The whole next list is sent: assignment replaces the set.
            const next = held.includes(roleKey)
                ? held.filter((key) => key !== roleKey)
                : [...held, roleKey];
            const result = await run({ action: "toggleProductRole", id }, (error) => ({
                code: "product_failed",
                message: teamRoleErrorMessage(error, "product"),
            }), async (op) => {
                await fs.team.assignRoles(id, next);
                // Not read again for a run that ended meanwhile.
                if (op.live())
                    await loadCaller(rt);
            }, () => ({}));
            if (result.ok) {
                changed();
                options.onChanged?.();
            }
            return result;
        },
        async removeMember({ memberId: id }) {
            const refused = refuse("removeMember");
            if (refused)
                return refused;
            const member = find(id);
            if (!member)
                return failed(FLOW_ERRORS.notApplicable);
            if (!seatActions(member, current().seatContext).canRemove)
                return failed(FLOW_ERRORS.notAllowed);
            // They lose access at once, so it waits for `confirm`.
            rt.update({ confirming: { action: "removeMember", id } });
            return succeeded;
        },
        async confirm() {
            const confirming = rt.state().confirming;
            if (!confirming?.id)
                return failed(FLOW_ERRORS.notApplicable);
            const refused = refuse("confirm");
            if (refused)
                return refused;
            const id = confirming.id;
            const member = find(id);
            rt.update({ confirming: null });
            // The roster may have changed while the question was open.
            if (!member || !seatActions(member, current().seatContext).canRemove)
                return failed(FLOW_ERRORS.notAllowed);
            const result = await run({ action: "removeMember", id }, (error) => ({
                code: "remove_failed",
                message: teamRoleErrorMessage(error, "remove"),
            }), () => fs.team.remove(id), () => ({}));
            if (result.ok)
                changed();
            return result;
        },
        async cancel() {
            rt.update({ confirming: null });
            return succeeded;
        },
        async refresh() {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.refresh)
                return failed(FLOW_ERRORS.notAllowed);
            reload(true);
            return succeeded;
        },
        async dismissError() {
            rt.update({ actionError: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess: rt.setAccess,
        setOptions(next) {
            if (sameOptions(options, next))
                return;
            options = {
                canManage: next.canManage,
                canRemove: next.canRemove,
                onChanged: next.onChanged,
            };
            rt.update({});
        },
        dispose() {
            for (const stop of stopListening)
                stop();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: input.businessId,
            organizationId: input.organizationId,
        }),
    };
}
