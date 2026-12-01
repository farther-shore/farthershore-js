export interface TeamMembersPanelProps {
    className?: string;
    canManage?: boolean;
    canRemove?: boolean;
    title?: string;
    refreshSignal?: number;
    /** Fired after a member's role, product assignments, or membership changes
     *  so siblings can refresh counts and caller authority. */
    onMembersChanged?: () => void;
}
/** The Members section as parts, for a surrounding `Team.Root`. */
export declare function TeamMembersArrangement({ className, title, }: {
    className?: string;
    /** Heading text. Defaults to the copy's "Members". */
    title?: string;
}): import("react").JSX.Element;
export declare function TeamMembersPanel({ className, canManage, canRemove, title, refreshSignal, onMembersChanged, }: TeamMembersPanelProps): import("react").JSX.Element;
