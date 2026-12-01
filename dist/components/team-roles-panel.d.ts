export interface TeamRolesPanelProps {
    className?: string;
    canManage?: boolean;
    onRolesChanged?: () => void;
    refreshSignal?: number;
}
/** The Roles & permissions section as parts, for a surrounding `Team.Root`. */
export declare function TeamRolesArrangement({ className }: {
    className?: string;
}): import("react").JSX.Element;
export declare function TeamRolesPanel({ className, canManage, onRolesChanged, refreshSignal, }: TeamRolesPanelProps): import("react").JSX.Element;
