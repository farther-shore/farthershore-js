"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { OrgSwitch } from "./parts/org-switch.js";
import { makeSafe } from "./safe.js";
function OrgSwitcherArrangement({ contexts, ...rest } = {}) {
    return (_jsx(OrgSwitch.Root, { ...rest, ...(contexts !== undefined ? { organizations: contexts } : {}) }));
}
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
export const OrgSwitcher = makeSafe("Organizations", OrgSwitcherArrangement);
