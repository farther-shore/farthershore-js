export interface TeamPanelProps {
    /** Appended to the root card. */
    className?: string;
    /** Heading text. Defaults to "Team". */
    title?: string;
}
/** @param props Optional heading and class name. */
declare function TeamPanelImpl({ className, title }?: TeamPanelProps): import("react").JSX.Element;
/**
 * A compact roster of the team on the customer's subscription, with a role
 * picker and a Remove button for each member the viewer may manage. Works
 * with no props.
 *
 * Viewers without permission to manage the team see the roster read-only.
 * New members join through email invitations (see {@link FsTeam}), not from
 * this panel. Follows the `team_panel` access policy.
 *
 * @example
 * ```tsx
 * import { TeamPanel } from "@farthershore/farthershore-js/components";
 *
 * export function TeamCard() {
 *   return <TeamPanel title="Your team" />;
 * }
 * ```
 * @category Team
 */
export declare const TeamPanel: typeof TeamPanelImpl;
export {};
