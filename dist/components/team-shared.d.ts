import { type FormEvent, type ReactNode } from "react";
export { ADMIN_TEAM_ROLE, BUILT_IN_TEAM_ROLE_NAMES, callerAuthority, callerCan, canGrantAll, dateLabel, deriveRoleKey, EMAIL_PATTERN, initialsFor, isHiddenError, KEY_PATTERN, MEMBER_TEAM_ROLE, OWNER_TEAM_ROLE, plural, SEAT_LOCK_REASONS, seatActions, setDiff, TEAM_ROLE_ERROR_CODES, teamRoleErrorMessage, teamRoleOf, UNGRANTABLE_HINT, } from "../flows/team-rules.js";
export type { CallerAuthority, SeatActionContext, SeatActions, TeamRoleAction, } from "../flows/team-rules.js";
/** Shared live role read for the standalone roster/invitation components. */
export declare function useCallerTeamRoles(refreshSignal?: number): import("../react/use-async.js").AsyncResult<import("../types.js").TeamRoles>;
export declare function LockIcon(): import("react").JSX.Element;
export declare function useToast(): {
    node: ReactNode;
    show: (message: string) => void;
};
/** One group of grantable permissions as the editor renders it. */
export interface PermissionGroupView {
    id: string;
    title: string;
    permissions: string[];
}
/** Whether a granted set holds `permission` — exactly, or through a wildcard
 *  (`widgets:*`, `*`). Coverage and chips use the EFFECTIVE grant, so a
 *  wildcard role never reads as "no permissions". */
export declare function grantsPermission(granted: ReadonlySet<string>, permission: string): boolean;
export declare function PermissionGroups({ groups, saved, draft, onChange, disabled, grantable, }: {
    groups: PermissionGroupView[];
    saved: ReadonlySet<string>;
    draft: ReadonlySet<string>;
    onChange: (next: Set<string>) => void;
    disabled?: boolean;
    /** Whether the caller may grant a permission. A permission they can't is
     *  locked OFF (it can still be removed when a role already holds it — the
     *  platform refuses any set beyond the caller's own). Omitted → all. */
    grantable?: (permission: string) => boolean;
}): import("react").JSX.Element;
export declare function RoleCard({ name, roleKey, typeLabel, groups, permissions, fullAccess, memberCount, actions, actionsSlot, children, }: {
    name: string;
    roleKey: string;
    typeLabel: string;
    groups: PermissionGroupView[];
    permissions: ReadonlySet<string>;
    fullAccess: boolean;
    /** Members holding the role, when known. */
    memberCount?: number;
    actions?: ReactNode;
    /** Rendered where the actions go, WITHOUT the actions wrapper: for a part
     *  that supplies (or omits) the wrapper element itself. */
    actionsSlot?: ReactNode;
    children?: ReactNode;
}): import("react").JSX.Element;
export interface EditResult {
    nameChanged: boolean;
    permissionsChanged: boolean;
    permissions: Set<string>;
    fullAccess: boolean;
    name: string;
}
/** The inside of the role editor (the `Team.RoleEditor` part supplies the
 *  surrounding element). Holds the draft; the opening data is immutable. */
export declare function EditPanelBody({ groups, saved, savedFullAccess, allowFullAccess, nameEditable, savedName, note, requireOne, busy, grantable, defaults, onCancel, onSave, }: {
    groups: PermissionGroupView[];
    saved: ReadonlySet<string>;
    savedFullAccess?: boolean;
    allowFullAccess?: boolean;
    nameEditable: boolean;
    savedName: string;
    note?: ReactNode;
    requireOne: boolean;
    busy: boolean;
    /** See {@link PermissionGroups}. */
    grantable?: (permission: string) => boolean;
    /** The role's platform defaults — offers "Restore defaults". */
    defaults?: ReadonlySet<string>;
    onCancel: () => void;
    onSave: (result: EditResult) => void;
}): import("react").JSX.Element;
/** The role editor in its own element (see {@link EditPanelBody}). */
export declare function EditPanel(props: Parameters<typeof EditPanelBody>[0]): import("react").JSX.Element;
export interface StartFrom {
    key: string;
    name: string;
    permissions: ReadonlySet<string>;
    fullAccess: boolean;
}
export interface CreateResult {
    name: string;
    key: string;
    permissions: Set<string>;
    fullAccess: boolean;
}
/** The inside of the new-role form (the `Team.RoleCreateForm` part supplies
 *  the surrounding form element). */
export declare function CreatePanelBody({ heading, createLabel, groups, startFrom, takenNames, takenKeys, allowFullAccess, requireOne, busy, deriveKey, keyProblem, grantable, onCancel, onCreate, submitRef, }: {
    /** The surrounding form calls this on submit. */
    submitRef: {
        current: ((event: FormEvent) => void) | null;
    };
    heading: string;
    createLabel: string;
    groups: PermissionGroupView[];
    startFrom: StartFrom[];
    takenNames: ReadonlySet<string>;
    takenKeys: ReadonlySet<string>;
    allowFullAccess?: boolean;
    requireOne?: boolean;
    busy: boolean;
    /** The key a name derives (shown read-only). Defaults to the product-role
     *  rule. */
    deriveKey?: (name: string) => string;
    /** Why a derived key can't name a new role (subscriber-facing), or null. */
    keyProblem?: (key: string) => string | null;
    /** See {@link PermissionGroups}. "Start from" seeds only what the caller
     *  may grant. */
    grantable?: (permission: string) => boolean;
    onCancel: () => void;
    onCreate: (result: CreateResult) => void;
}): import("react").JSX.Element;
/** The new-role form in its own element (see {@link CreatePanelBody}). */
export declare function CreatePanel(props: Omit<Parameters<typeof CreatePanelBody>[0], "submitRef">): import("react").JSX.Element;
export declare function ConfirmPair({ confirmLabel, confirmAria, busy, onConfirm, onKeep, }: {
    confirmLabel: string;
    confirmAria: string;
    busy: boolean;
    onConfirm: () => void;
    onKeep: () => void;
}): import("react").JSX.Element;
