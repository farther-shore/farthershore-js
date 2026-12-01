import { type ReactNode } from "react";
import type { SubscriptionContext } from "../types.js";
export interface OrganizationContextValue {
    /** The active org id (null = the user's default subscription / signed out). */
    organizationId: string | null;
    /** The requested scope: undefined auto-selects a workspace, null is the
     * explicit default subscription, and a string names one workspace. */
    organizationSelection: string | null | undefined;
    /** The orgs through which the user holds a subscription to this product. */
    organizations: SubscriptionContext[];
    /** Switch the active org. Writes through to the client (token + read-cache
     *  bust via setOrganizationId), the persisted store, AND this context — so
     *  every hook depending on the reactive id refetches under the new scope. */
    setOrganization(organizationId: string | null): void;
    /** True while the org list is still loading. */
    loading: boolean;
    /** Last workspace-list error, distinct from a legitimate empty list. */
    error: Error | null;
    /** Re-read workspace membership after authentication changes. Awaitable so
     * readiness gates never expose onboarding from a pre-auth empty snapshot. */
    refetchOrganizations(): Promise<void>;
}
export interface OrganizationProviderProps {
    /** The tree that reads the active workspace. */
    children: ReactNode;
}
/**
 * Keeps track of the customer's active workspace (organization) for the tree,
 * so data refreshes when they switch and the choice survives reloads. You
 * normally never render it: `<FartherShoreProvider>` mounts it for you.
 *
 * It starts from the workspace the customer last used, then checks it against
 * the workspaces they belong to once those load. A saved workspace they no
 * longer belong to falls back to their default.
 *
 * @param props The tree that reads the active workspace.
 * @example
 * ```tsx
 * import {
 *   FartherShoreProvider,
 *   OrganizationProvider,
 * } from "@farthershore/farthershore-js/react";
 * import { OrgSwitcher } from "@farthershore/farthershore-js/components";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * // FartherShoreProvider already mounts OrganizationProvider; this shows
 * // where it sits in the tree.
 * export function App() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <OrganizationProvider>
 *         <OrgSwitcher />
 *       </OrganizationProvider>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 * @category Team
 */
export declare function OrganizationProvider({ children }: OrganizationProviderProps): import("react").JSX.Element;
/**
 * The active org, the org list, and the switcher (W9.1a). Reactive: switching
 * via `setOrganization` re-runs every data hook (they depend on the reactive
 * org id) under the new scope, and persists across reloads.
 *
 * Returns a stable shape even outside an <OrganizationProvider> (i.e. when only
 * a bare <FartherShoreProvider> hasn't mounted the org layer) so callers don't
 * need a guard — `organizationId` is null and `setOrganization` is a no-op.
 */
export declare function useOrganization(): OrganizationContextValue;
/** The reactive active-org id alone — the value hooks fold into their dep
 *  arrays so an org switch refetches. Null outside an <OrganizationProvider>
 *  (a bare provider tree still works; it just never reacts to a switch). */
export declare function useReactiveOrganizationId(): string | null;
