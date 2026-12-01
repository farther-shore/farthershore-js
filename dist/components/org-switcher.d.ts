import type { SubscriptionContext } from "../types.js";
export interface OrgSwitcherProps {
    /** Appended to the root. */
    className?: string;
    /** Override the list of organizations. Defaults to the organizations the
     *  signed-in customer belongs to. */
    contexts?: SubscriptionContext[];
    /** Override which organization is shown as active. Defaults to the
     *  organization currently selected in the portal. */
    selectedOrganizationId?: string | null;
    /**
     * Compact variant for a collapsed sidebar: an icon-only trigger with the
     * menu opening to the side.
     * @default false
     */
    collapsed?: boolean;
    /** Handle the switch yourself (saving the choice and refreshing data).
     *  By default the SDK switches the portal to that organization, remembers
     *  the choice, and reloads every data view for it. */
    onSelect?: (organizationId: string) => void;
}
declare function OrgSwitcherArrangement({ contexts, ...rest }?: OrgSwitcherProps): import("react").JSX.Element;
/**
 * A dropdown for switching between the organizations a customer belongs to.
 * It renders nothing when there is only one. It is the default arrangement of
 * the `OrgSwitch` parts.
 *
 * With no props, picking an organization switches the whole portal to it
 * and every data component reloads. Pass `contexts`,
 * `selectedOrganizationId` and `onSelect` to manage the selection yourself.
 *
 * @category Team
 * @example Switcher in the sidebar
 * ```tsx
 * import {
 *   FsLogo,
 *   OrgSwitcher,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function Sidebar({ collapsed }: { collapsed: boolean }) {
 *   return (
 *     <aside className="sidebar">
 *       <FsLogo />
 *       <OrgSwitcher collapsed={collapsed} />
 *     </aside>
 *   );
 * }
 * ```
 */
export declare const OrgSwitcher: typeof OrgSwitcherArrangement;
export {};
