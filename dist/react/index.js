// @farthershore/farthershore-js/react — React bindings for the Frontend SDK.
//
//   import { FartherShoreProvider, useApiKeys } from "@farthershore/farthershore-js/react";
//
// `react` is an OPTIONAL peer dependency — only consumers of this subpath pull it
// in; the core SDK ('@farthershore/farthershore-js') stays framework-agnostic.
export { FartherShoreProvider, useFartherShore } from "./provider.js";
// Hooks over state published by the mounted `<FartherShoreRoot>`. They used to
// ship from ./components — the rendered-UI subpath — purely because their
// React contexts were created inside the provider modules. They are data
// bindings, so they belong here beside useUsage.
export { useBoot, useFsAuth, useOptionalFsAuth, BootCtx, AuthCtx, } from "./mounted-context.js";
// Multi-org reactivity + persistence (W9). The provider mounts this layer
// automatically — `useOrganization`/`<OrgSwitcher>` are the only surface a host
// touches; reactivity + persistence are automatic once <FartherShoreProvider>
// is in the tree.
export { OrganizationProvider, useOrganization, } from "./organization-context.js";
// The single org-resolution path (precedence: requested → persisted/selected →
// server-default → isDefault → first), plus the persisted-store accessors.
export { resolveSelectedOrganizationId, readPersistedOrganizationId, persistOrganizationId, } from "../organization.js";
// Flows: a managed feature's whole behavior with no markup. `useFlow`,
// `useFlowAccess` and `useScopedFlow` are the shared bindings every flow hook
// is built from; the parts in ./components sit on top of the same hooks.
export { useFlow, useFlowAccess, useScopedFlow } from "./flow.js";
export { useApiKeysFlow } from "./use-api-keys-flow.js";
export { useTeamFlow } from "./use-team-flow.js";
// Usage and limits flows (usage, usage limits, balance, bill preview).
export { useUsageFlow } from "./use-usage-flow.js";
export { useUsageLimitsFlow } from "./use-usage-limits-flow.js";
export { useBalanceFlow } from "./use-balance-flow.js";
export { useBillPreviewFlow } from "./use-bill-preview-flow.js";
export { useAsync } from "./use-async.js";
// The composed read scope ({ fs, businessId, organizationId }) org-scoped data
// hooks — built-in or custom — should read from (Task 5). See the JSDoc on
// `useReadScope` for why a custom hook needs it instead of `useFartherShore()`
// alone.
export { useReadScope } from "./scope.js";
// The direct-URL secure-fetch hook (`fs.fetch`) — `{ data, error, loading,
// refetch }`, mirroring the resource-hook shape.
export { useFetch } from "../use-fetch.js";
// The TanStack Query / SWR adapter (Task 6) — an escape hatch for apps that
// already run one of those caches instead of the built-in useAsync hooks.
// Structural-only: no runtime dependency on `@tanstack/react-query` or `swr`.
export { createFsFetcher, fsQueryOptions } from "./query-adapter.js";
// Re-export the abort error so component code rendered against this subpath can
// `instanceof FartherShoreAbortError` (e.g. to ignore a cancelled read) without
// also reaching into the core entry.
export { FartherShoreAbortError } from "../errors/index.js";
export { useBootstrap, useBusiness, useDeclaredResources, useSession, useApiKeys, useServiceAccounts, useUsageLimits, useUsage, useUsageSummary, useUsagePolicy, useBilling, usePlans, useEntitlements, useResourceLimitUsage, useRouteRateLimit, useMe, usePinnedPlan, usePinnedUsageRows, useSubscriptionContexts, useTeam, useNotificationPreferences, useAuditLogs, usePaginatedAuditLogs, useResourcesList, useResource, useResourceUsage, useBillPreview, useBalances, } from "./hooks.js";
// Checkout-return reconciliation hook (W8.4) — polls `me()` past webhook lag.
export { useReconcileAfterCheckout } from "./use-reconcile.js";
export { useUpgrade, resolveUpgrade, useResourceCap } from "./use-upgrade.js";
// Fix #10 — the limit-state hooks (a thin reactive layer over deriveLimitFacet
// + the rate-limit parsers): the resolved facet for a caught error, a live
// cooldown countdown, and a cheap request precheck over the live budget.
export { useLimitState, useCooldown, useRequestPrecheck, } from "./use-limits.js";
// A5-amend (T11) — the PROACTIVE, advisory limit-state read hook. Distinct from
// `useLimitState(err)` above (which resolves the facet for a caught error):
// `useLimitStatus()` answers "what is the limit picture right now?" from the
// live rate budget + the last observed deny. Advisory/stale-prone by design.
export { useLimitStatus } from "./use-limit-status.js";
// Plans, checkout and cancel as flows with no markup.
export { usePlansFlow } from "./use-plans-flow.js";
export { useCancelFlow } from "./use-cancel-flow.js";
// Access management flow hooks (FAR-1912): each surface's whole behavior with
// no markup. The `AccessControl.*`, `MemberRoles.*`, … parts sit on them.
export { useAccessControlFlow } from "./use-access-control-flow.js";
export { useMemberRolesFlow } from "./use-member-roles-flow.js";
export { usePermissionRequest } from "./use-permission-request.js";
export { useRequestAccessFlow } from "./use-request-access-flow.js";
export { useAccessRequestsInboxFlow } from "./use-access-requests-inbox-flow.js";
export { useComponentAccessFlow } from "./use-component-access-flow.js";
export { useAuditLogFlow } from "./use-audit-log-flow.js";
// Required-surface reporting (FAR-1913): parts that carry a legally required
// surface register here; in development the provider logs a page's gaps.
export { RequiredSurfaceOptOut, RequiredSurfaceRegistry, useRequiredSurface, useRequiredSurfaceFacts, useRequiredSurfaceReport, useRequiredSurfaces, } from "./required-surfaces.js";
