// @farthershore/farthershore-js — the Farther Shore Frontend SDK.
//
// The canonical browser integration layer between a static frontend artifact and
// the Farther Shore platform. Frontend code expresses intent; the SDK owns where
// requests go (Core vs Gateway), how they're authenticated, and host/env scoping.
//
//   import { createFartherShoreClient } from "@farthershore/farthershore-js";
//   const fs = createFartherShoreClient(); // zero config on a platform-served portal
//   const { product } = await fs.bootstrap();
//   const keys = await fs.keys.list();
//   const forecast = await fs.route.get("/forecast?city=NYC");
export { createFartherShoreClient } from "./client.js";
export { readRuntimeConfig } from "./config.js";
/** Normalize a Clerk user or safe persona identity view to {@link FsAuthUser}. */
export { normalizeAuthUser } from "./auth-user.js";
// Subscriber access policy. Flat (not under `format`) because it decides
// entitlement, not presentation — see the note on the function itself.
export { hasPortalAccess, canChoosePlan, } from "./format/subscriber-lifecycle.js";
/** The five most-caught error classes. The full error/parse/predicate taxonomy
 *  (throttle subclasses, deny-envelope parsers, `makeApiError`, secure-fetch
 *  codes, …) lives at the `@farthershore/farthershore-js/errors` subpath —
 *  import from there for anything beyond these five. */
export { FartherShoreError, FartherShoreApiError, LimitExceededError, FartherShoreRateLimitedError, FartherShoreConfigError, FartherShorePortalAuthorityChangedError, } from "./errors/index.js";
/** Visitor-facing text for any caught error — see the `/errors` subpath. */
export { toPublicMessage } from "./errors/index.js";
export { integrationUrl } from "./integrations.js";
/** A5-amend (T7) — the consumer-facing bounded wait-then-retry affordance for a
 *  caught throttle (concurrency wait-for-slot / rate limit / adaptive provider
 *  throttle). Retry is `_fs.reaction`-driven (never over-retries an
 *  upgrade/reduce deny); honors `Retry-After`; caps attempts + per-wait delay. */
export { retryWhileThrottled, WAIT_THEN_RETRY_REACTIONS, } from "./retry-throttle.js";
/** Frontend projection of the canonical LimitClass taxonomy + classifier. */
export { FS_LIMIT_CLASSES, isFsLimitClass, classifyFsLimit, isDenyLimitStatus, FS_DENY_LIMIT_STATUSES, } from "./deny-codes.js";
/** Frontend projection of the canonical gateway deny wire-code vocabulary —
 *  branch on `FartherShoreApiError.code` against these. */
export { FS_DENY_CODES } from "./deny-codes.js";
export { USAGE_TRAFFIC_CLASSES } from "./types.js";
export { USAGE_LIMIT_SCOPES, USAGE_LIMIT_STRATEGIES } from "./types.js";
// Managed-RBAC client-side permission checks. UX ONLY — the gateway's
// `permission` constraint is the security boundary. `permissionSatisfies` is
// the ONE unified-grammar check (`*` / `<subject>:*` / exact); the exact-only
// `permissionGrants` predecessor was deleted with the permissions-kernel port.
export { isValidPermissionRequirement, permissionSatisfies, } from "./permissions.js";
// Component policy resolver (Permissions Kernel, Wave 5) — fail-closed
// resolution of every component's render/write gates: builder registration →
// subscriber /me overlay → managed defaults → derived defaults; unknown ids
// resolve DENIED. `registerComponent` is the builder-custom registration API
// (`custom:<slug>` ids).
export { COMPONENT_GATE_MODES, CUSTOM_COMPONENT_KEY_PATTERN, MANAGED_COMPONENT_DEFAULTS, SENSITIVE_COMPONENT_KEYS, defaultGateModeFor, isComponentGateMode, isCustomComponentKey, isSensitiveComponentKey, registerComponent, unregisterComponent, resolveComponentPolicy, } from "./component-policy.js";
// Pure catalog display helpers (billing-shape labels, recurring price /
// quota formatting, status chips) so any frontend renders the catalog
// identically. NO usage-money derivation — that comes from the bill preview.
// Grouped under `format` so the root barrel isn't flooded with bare function
// names; implementations stay in ./format/catalog-display.js.
export * as format from "./format/index.js";
// Usage CSV export (W8.6a) — the shared formula-injection-guarded escaper + the
// event→CSV builder, so every host exports identically (no per-app copy). Plus
// the generic row builder + a browser download helper the components use.
export { escapeCsvCell, usageToCsv, rowsToCsv, downloadCsv, USAGE_CSV_HEADER, } from "./csv.js";
// Checkout-return reconciliation (W8.4) — poll `me()` past the Stripe webhook
// lag until the subscriber lifecycle settles. Framework-agnostic; the React
// hook `useReconcileAfterCheckout` (./react) wraps it.
export { reconcileAfterCheckout } from "./reconcile.js";
// Notification category vocabulary (drives the preferences UI in generated
// frontends — synced templates import it from HERE, not the private contracts).
export { NOTIFICATION_CATEGORIES, NOTIFICATION_CATEGORY_META, notificationCategoriesForPlane, } from "./notification-categories.js";
// One-time auto-created API-key reveal (W8.4 / M6) — the store is INTERNAL:
// `fs.plans.subscribe()` / `startOnboarding()` auto-stash the once-shown
// onboarding key on success, and the zero-prop `<AutoKeyBanner/>` (exported from
// ./components) peeks-once-then-clears it. The developer wires NOTHING — there is
// no manual 3-step protocol to leak through the public surface.
export { deriveTeamRoleKey, customTeamRoleKeyProblem, TEAM_ROLE_KEY_PATTERN, RESERVED_TEAM_ROLE_KEYS, MAX_CUSTOM_TEAM_ROLES, } from "./team-role-keys.js";
