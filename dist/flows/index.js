// @farthershore/farthershore-js/flows — the managed features as framework-free
// flows: a store (`getSnapshot` / `subscribe`) plus typed actions, no markup.
//
//   import { createApiKeysFlow } from "@farthershore/farthershore-js/flows";
//
// In React, use the flow hooks from `/react` and the parts from `/components`.
export * from "./kit/index.js";
export { API_KEYS_RESOURCE, apiKeysActions, apiKeysCopy, apiKeysParts, createApiKeysFlow, resolveApiKeysCopy, } from "./api-keys.js";
export { createTeamFlow, resolveTeamCopy, TEAM_RESOURCE, teamActions, teamCopy, teamParts, } from "./team.js";
export { createUsageFlow, formatEventTime, formatRangeDate, fundingLines, isUsageTimeRange, meterRowsLayout, meterRowView, resolveUsageCopy, USAGE_TIME_RANGES, usageActions, usageCardRows, usageCardRowView, usageCopy, usageParts, usageRangeBounds, usageRangeLabel, usageRowValue, usageSummaryView, } from "./usage.js";
export { createUsageLimitsFlow, resolveUsageLimitsCopy, USAGE_LIMITS_RESOURCE, usageLimitsActions, usageLimitsCopy, usageLimitsParts, } from "./usage-limits.js";
export { balanceActions, balanceCopy, balanceDataFrom, balanceParts, createBalanceFlow, resolveBalanceCopy, } from "./balance.js";
export { billPreviewActions, billPreviewCopy, billPreviewDataFrom, billPreviewParts, createBillPreviewFlow, resolveBillPreviewCopy, } from "./bill-preview.js";
export { flowContracts } from "./contract.js";
export { checkoutReturnUrl, checkoutSuccessUrlForPlan, createPlansFlow, onboardingCompiledPlanIdForSelection, plansActions, plansCopy, plansParts, resolvePlansCopy, selectOfferedPlans, toPlanOffers, } from "./plans.js";
export { cancelActions, cancelCopy, cancelParts, cancelSourceFromClient, createCancelFlow, resolveCancelCopy, subscriptionCancellable, } from "./cancel.js";
// Access management (FAR-1912): one flow per surface. They share resource
// names so a change in one refreshes the others.
export { ACCESS_REQUESTS_RESOURCE, ACCESS_ROLES_RESOURCE, COMPONENT_ACCESS_RESOURCE, TEAM_MEMBERS_RESOURCE, } from "./access-shared.js";
export { accessControlActions, accessControlCopy, accessControlParts, createAccessControlFlow, resolveAccessControlCopy, } from "./access-control.js";
export { createMemberRolesFlow, memberRolesActions, memberRolesCopy, memberRolesParts, resolveMemberRolesCopy, } from "./member-roles.js";
export { createRequestAccessFlow, requestAccessActions, requestAccessCopy, requestAccessParts, resolveRequestAccessCopy, } from "./request-access.js";
export { accessRequestsInboxActions, accessRequestsInboxCopy, accessRequestsInboxParts, createAccessRequestsInboxFlow, resolveAccessRequestsInboxCopy, } from "./access-requests-inbox.js";
export { componentAccessActions, componentAccessCopy, componentAccessParts, createComponentAccessFlow, resolveComponentAccessCopy, } from "./component-access.js";
export { AUDIT_LOG_DECISIONS, auditActorLabel, auditLogActions, auditLogCopy, auditLogCsv, auditLogParts, auditMatchedRole, createAuditLogFlow, resolveAuditLogCopy, } from "./audit-log.js";
// Legal and account site kit (FAR-1913).
export { ACCESSIBILITY_HREF, COOKIE_NOTICE_HREF, legalActions, legalCopy, legalParts, legalSiteDocuments, legalSiteRoutes, resolveLegalCopy, safeSupportUrl, siteReportUrl, } from "./legal-site.js";
export { createLegalConsentFlow, legalConsentActions, legalConsentCopy, legalConsentParts, outstandingLegalDocuments, resolveLegalConsentCopy, } from "./legal-consent.js";
export { createDataExportFlow, DATA_EXPORT_FILE_NAME, dataExportActions, dataExportCopy, dataExportParts, resolveDataExportCopy, saveDataExportFile, } from "./data-export.js";
export { createDataErasureFlow, DATA_ERASURE_MESSAGES, DATA_ERASURE_POLL_MS, dataErasureActions, dataErasureCopy, dataErasureParts, resolveDataErasureCopy, } from "./data-erasure.js";
export { createEmailPreferencesFlow, emailPreferencesActions, emailPreferencesCopy, emailPreferencesParts, resolveEmailPreferencesCopy, } from "./email-preferences.js";
export { billingSummaryActions, billingSummaryCopy, billingSummaryParts, createBillingSummaryFlow, resolveBillingSummaryCopy, } from "./billing-summary.js";
export { accountActions, accountParts } from "./account.js";
export { createInputFlow } from "./input-flow.js";
export { evaluateRequiredSurfaces, REQUIRED_SURFACES, } from "./required-surfaces.js";
// The dependency graph a customer frontend has to satisfy: what must be
// reachable given what the product sells and what the frontend offers.
export { evaluateDependencies, formatDependencyReport, } from "./dependency-graph.js";
export { DEPENDENCY_FAMILY_FEATURES, DEPENDENCY_SLOTLESS_PARTS, dependencyGraph, dependencySlots, } from "./dependency-nodes.js";
export { scanFrontendSource } from "./dependency-scan.js";
