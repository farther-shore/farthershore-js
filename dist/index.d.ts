export { createFartherShoreClient } from "./client.js";
export type { FartherShoreClient } from "./client.js";
export type { FartherShoreConfig, FsRuntimeConfig, TokenProvider, FetchLike, } from "./config.js";
export { readRuntimeConfig } from "./config.js";
/** Normalize a Clerk user or safe persona identity view to {@link FsAuthUser}. */
export { normalizeAuthUser } from "./auth-user.js";
export { hasPortalAccess, canChoosePlan, } from "./format/subscriber-lifecycle.js";
/** Shape of a generic authenticated Core call — see {@link FartherShoreClient.core}. */
export type { CoreRequest } from "./http.js";
/** The five most-caught error classes. The full error/parse/predicate taxonomy
 *  (throttle subclasses, deny-envelope parsers, `makeApiError`, secure-fetch
 *  codes, …) lives at the `@farthershore/farthershore-js/errors` subpath —
 *  import from there for anything beyond these five. */
export { FartherShoreError, FartherShoreApiError, LimitExceededError, FartherShoreRateLimitedError, FartherShoreConfigError, FartherShorePortalAuthorityChangedError, } from "./errors/index.js";
/** Visitor-facing text for any caught error — see the `/errors` subpath. */
export { toPublicMessage } from "./errors/index.js";
/** Request options accepted by `fs.integration(id).fetch(...)`. */
export type { FsFetchOptions, FsSecureFetchEnvelope } from "./fetch.js";
export { integrationUrl } from "./integrations.js";
export type { ManagedIntegration, ManagedIntegrationRequestInit, } from "./integrations.js";
/** A5-amend (T7) — the consumer-facing bounded wait-then-retry affordance for a
 *  caught throttle (concurrency wait-for-slot / rate limit / adaptive provider
 *  throttle). Retry is `_fs.reaction`-driven (never over-retries an
 *  upgrade/reduce deny); honors `Retry-After`; caps attempts + per-wait delay. */
export { retryWhileThrottled, WAIT_THEN_RETRY_REACTIONS, } from "./retry-throttle.js";
export type { RetryWhileThrottledOptions } from "./retry-throttle.js";
/** Frontend projection of the canonical LimitClass taxonomy + classifier. */
export { FS_LIMIT_CLASSES, isFsLimitClass, classifyFsLimit, isDenyLimitStatus, FS_DENY_LIMIT_STATUSES, } from "./deny-codes.js";
export type { FsLimitClass, FsDenyLimitStatus } from "./deny-codes.js";
/** Frontend projection of the canonical gateway deny wire-code vocabulary —
 *  branch on `FartherShoreApiError.code` against these. */
export { FS_DENY_CODES } from "./deny-codes.js";
export type { FsDenyCode } from "./deny-codes.js";
export type { RouteResource, RouteRequestInit, RouteResponseMeta, } from "./resources/route.js";
export type { ResourcesResource, ResourceRecord, ResourceRequestInit, ResourceUsage, } from "./resources/resources.js";
export type { Branding, SellerIdentity, Business, Meter, MeterLabel, MeterLabels, AuthStrategy, EnvironmentInfo, Bootstrap, DeclaredResource, Plan, PlanMeter, PlanLimit, UsageUnit, PlanPricingDisplay, PricingFamily, PlanFunding, IncludedGrant, TopUpOffer, PricingRule, PricingTier, PricingAmount, Subscriber, Session, FsAuthUser, ApiKey, ApiKeyKind, CreatedApiKey, ServiceAccountProvisioningState, ServiceAccountApprovalOperation, ServiceAccountApprovalSummary, ServiceAccount, CreateServiceAccountInput, UpdateServiceAccountInput, ApproveServiceAccountInput, PendingServiceAccountCreateResponse, ActiveServiceAccountCreateResponse, ServiceAccountCreateResponse, PendingServiceAccountUpdateResponse, ActiveServiceAccountUpdateResponse, ServiceAccountUpdateResponse, ApprovedServiceAccountCreateResponse, ApprovedServiceAccountUpdateResponse, ServiceAccountApprovalResponse, ServiceAccountRotationResponse, ServiceAccountDenyResponse, PendingServiceAccountApproval, OffsetPage, UsageLimit, UsageLimitScope, UsageLimitMode, UsageLimitCeiling, UsageLimitStrategy, UsageLimitEffectiveWindow, UsageLimitValue, UsageLimitSubject, UsageLimitListResponse, CreateUsageLimitInput, UpdateUsageLimitInput, UsageLimitDeleteResult, UsageSummary, UsageEvent, UsageBillingBasis, UsagePolicyAdvisory, UsageTrafficClass, UsagePolicySource, UsageLimitProfile, UsageChargeableOutcomes, UsageSnapshot, Subscription, SubscriptionScheduledTransition, PersonaAuthSession, GatewayContextToken, SubscriberDetail, SubscriberScheduledTransition, SubscriberActivePromo, PromoCodeKind, SubscriberContext, SubscriberSelf, ComponentAccessPolicyRow, SubscriptionContext, SubscriptionContextsResult, TeamRole, TeamMember, TeamInvitation, TeamInvitationCreated, TeamInvitationAccepted, TeamMemberRoleUpdated, TeamMemberProductRolesUpdated, TeamListResult, RbacRoleSummary, RbacSettings, RbacRole, RbacCatalogEntry, TeamRoleKind, TeamRoleDefinition, TeamPermissionGroup, TeamRoles, TeamRoleCaller, CreateTeamRoleInput, UpdateTeamRoleInput, TeamRoleDeleted, AuditLogEntry, AuditLogActorCredential, AuditLogPage, OnboardingResult, AutoApiKeyError, CancelSubscriptionResult, RestoreSubscriptionResult, ChangePlanResult, NotificationPreferences, NotificationPreferencesPatch, BillPreview, TransparentBillPreview, OpaqueBillPreview, BillPreviewWindow, BillPreviewAllowance, OpaqueBillPreviewAllowance, OpaqueAllowanceDisplay, UnitBalances, TransparentUnitBalances, OpaqueUnitBalances, UnitBalance, OpaqueUnitBalance, UnitBalanceUnit, UnitBalanceSource, NanosAmount, BucketState, } from "./types.js";
export { USAGE_TRAFFIC_CLASSES } from "./types.js";
export { USAGE_LIMIT_SCOPES, USAGE_LIMIT_STRATEGIES } from "./types.js";
export type { UsageLimitsResource } from "./resources/usage-limits.js";
export type { BusinessResource } from "./resources/business.js";
export type { AuthResource } from "./resources/auth.js";
export type { KeysResource, ServiceAccountsResource, ServiceAccountApprovalsResource, } from "./resources/keys.js";
export type { UsageResource, UsageRange } from "./resources/usage.js";
export type { BillingResource } from "./resources/billing.js";
export type { PlansResource, ScheduledPlanTransition, StartOnboardingInput, SubscribeInput, SubscribeResult, } from "./resources/plans.js";
export type { AccountSurface, OrganizationsResource, TeamResource, TeamRolesResource, RbacResource, NotificationsResource, AuditLogsResource, } from "./resources/account.js";
export { isValidPermissionRequirement, permissionSatisfies, } from "./permissions.js";
export { COMPONENT_GATE_MODES, CUSTOM_COMPONENT_KEY_PATTERN, MANAGED_COMPONENT_DEFAULTS, SENSITIVE_COMPONENT_KEYS, defaultGateModeFor, isComponentGateMode, isCustomComponentKey, isSensitiveComponentKey, registerComponent, unregisterComponent, resolveComponentPolicy, } from "./component-policy.js";
export type { ComponentGateMode, ComponentPermissionDefault, ComponentRegistration, ResolvedComponentPolicy, } from "./component-policy.js";
export type { ResourceLimitUsage, ResourceLimitUsageMap, EntitlementSnapshot, EntitlementsResource, } from "./resources/entitlements.js";
export * as format from "./format/index.js";
export type { PlanBillingDescription, PlanPricePresentation, MoneyFormatOptions, DateFormatOptions, MeterUsageRow, PinnedUsageDisplay, StatusChip, StatusChipTone, PaymentHealth, PaymentHealthState, ResourceLimitRow, RateLimitLine, UsageDisplay, } from "./format/catalog-display.js";
export { escapeCsvCell, usageToCsv, rowsToCsv, downloadCsv, USAGE_CSV_HEADER, } from "./csv.js";
export { reconcileAfterCheckout } from "./reconcile.js";
export type { ReconcileOptions, ReconcileResult } from "./reconcile.js";
export { NOTIFICATION_CATEGORIES, NOTIFICATION_CATEGORY_META, notificationCategoriesForPlane, } from "./notification-categories.js";
export type { NotificationCategory, NotificationCategoryMeta, NotificationPlane, } from "./notification-categories.js";
export { deriveTeamRoleKey, customTeamRoleKeyProblem, TEAM_ROLE_KEY_PATTERN, RESERVED_TEAM_ROLE_KEYS, MAX_CUSTOM_TEAM_ROLES, } from "./team-role-keys.js";
