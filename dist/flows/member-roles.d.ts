import type { FartherShoreClient } from "../client.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the member roles flow offers. */
export declare const memberRolesActions: Readonly<{
    readonly changeTeamRole: {
        readonly input: {
            readonly teamRole: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The key of the team role to give the member.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id on the roster.";
            };
        };
        readonly label: "Change role";
    };
    readonly toggleProductRole: {
        readonly input: {
            readonly roleKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The role to assign, or to take away if already held.";
            };
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id on the roster.";
            };
        };
        readonly label: "Assign role";
    };
    readonly removeMember: {
        readonly input: {
            readonly memberId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The member's id on the roster.";
            };
        };
        readonly label: "Remove";
        readonly destructive: true;
        readonly confirm: true;
    };
    readonly confirm: {
        readonly label: "Confirm";
    };
    readonly cancel: {
        readonly label: "Cancel";
    };
    readonly refresh: {
        readonly label: "Refresh";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type MemberRolesAction = ActionName<typeof memberRolesActions>;
/** Every `MemberRoles.*` part and the state attributes it emits. */
export declare const memberRolesParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly title: readonly [];
    readonly unavailable: readonly [];
    readonly "action-error": readonly ["code"];
    readonly "stale-notice": readonly [];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly empty: readonly [];
    readonly table: readonly [];
    readonly member: readonly ["self", "pending", "confirming"];
    readonly "member-name": readonly [];
    readonly "self-tag": readonly [];
    readonly "team-role-label": readonly [];
    readonly "team-role-select": readonly ["disabled"];
    readonly "team-role-locked": readonly [];
    readonly "product-roles": readonly ["disabled"];
    readonly "product-roles-summary": readonly [];
    readonly "stale-role": readonly [];
    readonly "remove-button": readonly ["disabled", "pending", "destructive", "confirm"];
    readonly "remove-confirm": readonly [];
    readonly "remove-confirm-button": readonly ["destructive"];
    readonly "remove-cancel-button": readonly [];
}>;
/** Stable codes for this flow's failures. */
export type MemberRolesErrorCode = "load_failed" | "assign_failed" | "product_failed" | "remove_failed";
/** Every string the member list shows. */
export interface MemberRolesCopy {
    title: string;
    /** Shown when the team could not be read and the platform gave no reason. */
    unavailable: string;
    staleTitle: string;
    staleBody: (count: number) => string;
    loading: string;
    empty: string;
    caption: string;
    userColumn: string;
    roleColumn: string;
    productRolesColumn: string;
    joinedColumn: string;
    actionsColumn: string;
    you: string;
    roleFor: (memberLabel: string) => string;
    productRolesFor: (memberLabel: string) => string;
    none: string;
    remove: string;
    removing: string;
    removeMember: (memberLabel: string) => string;
    removeQuestion: string;
    confirmRemoveGroup: string;
    confirm: string;
    confirmRemoveMember: (memberLabel: string) => string;
    cancel: string;
    /** Announced once a member is removed. */
    memberRemoved: (memberLabel: string) => string;
    errors: Partial<Record<MemberRolesErrorCode, string>>;
}
export declare const memberRolesCopy: MemberRolesCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveMemberRolesCopy(overrides?: Partial<MemberRolesCopy>): MemberRolesCopy;
/** One roster row, with what the viewer may do to it worked out. */
export interface MemberRoleEntry {
    readonly id: string;
    /** The member's name or email, never an id when either is known. */
    readonly label: string;
    /** This is the viewer's own seat. */
    readonly isSelf: boolean;
    /** The team role stored on the seat (what the role picker selects). */
    readonly teamRole: string;
    /** The role the member holds: Owner for an owner of the organization. */
    readonly heldRole: string;
    readonly heldRoleName: string;
    readonly canChangeRole: boolean;
    readonly canRemove: boolean;
    /** Why the viewer cannot change or remove this member, when they
     *  otherwise could. */
    readonly lockReason: string | null;
    /** The roles your business defines that this member holds. */
    readonly productRoleKeys: readonly string[];
    /** Assigned roles that no longer exist. They grant nothing. */
    readonly staleRoleKeys: readonly string[];
    readonly joinedAt: string | null;
}
export interface MemberRolesData {
    readonly members: readonly MemberRoleEntry[];
    /** The team roles the picker offers. `grantable` is false for a role with
     *  permissions the viewer does not hold. */
    readonly teamRoleOptions: ReadonlyArray<{
        readonly key: string;
        readonly name: string;
        readonly grantable: boolean;
    }>;
    /** The roles your business defines. Empty when it does not use roles. */
    readonly productRoles: ReadonlyArray<{
        readonly roleKey: string;
        readonly name: string;
    }>;
    /** Members holding a role that no longer exists. */
    readonly staleMemberLabels: readonly string[];
    /** False when the platform answered that the team cannot be managed now. */
    readonly ok: boolean;
    /** The platform's reason when `ok` is false, if it gave one. */
    readonly unavailableReason: string | null;
    /** The team permissions the platform says the viewer may use. */
    readonly callerActions: readonly string[];
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), an action in flight (`changingRole` /
 * `assigningRoles` / `removing`), `confirmingRemove`, `loading`, `error`
 * (the roster could not be read), `ready`.
 */
export type MemberRolesStatus = "closed" | "changingRole" | "assigningRoles" | "removing" | "confirmingRemove" | "loading" | "error" | "ready";
export type MemberRolesSnapshot = FlowSnapshot<MemberRolesStatus, MemberRolesData, MemberRolesAction>;
/** What the host decides for the flow. */
export interface MemberRolesFlowOptions {
    /** `false` withdraws role changes and role assignment. It can never grant
     *  more than the member's own team permissions. @default true */
    canManage?: boolean;
    /** `false` withdraws removal. @default true */
    canRemove?: boolean;
    /** Called after a member's role assignments change. */
    onChanged?: () => void;
}
export type MemberRolesFlow = Flow<MemberRolesSnapshot, typeof memberRolesActions> & {
    /** Replace the host's options. */
    setOptions(options: MemberRolesFlowOptions): void;
};
export interface CreateMemberRolesFlowOptions extends MemberRolesFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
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
export declare function createMemberRolesFlow(input: CreateMemberRolesFlowOptions): MemberRolesFlow;
