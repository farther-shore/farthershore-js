// @farthershore/farthershore-js/components — the managed component kit.
//
// Conventions (hold these for every addition):
//  - One public component per module; composite-private sections stay inside
//    their composite (`app.tsx`). `_internal.tsx` is package-private.
//  - Self-managed: every component works with ZERO props under
//    <FartherShoreRoot> (data via the SDK hooks); props are optional overrides.
//  - Every component accepts `className` (appended to its root) and exports a
//    `<Name>Props` interface for typed wrapping.
//  - Naming: domain components are unprefixed (PlansTable, UsageCard);
//    auth/chrome primitives carry the Fs prefix (FsSignIn, FsUserButton) to
//    avoid collisions with host-app and Clerk identifiers.
//  - Styling: HEADLESS. Components render markup with stable `.fs-*` class
//    names and ship NO CSS. The host owns all styling — a provisioned repo
//    includes a full default stylesheet as plain, editable CSS keyed to those
//    `.fs-*` hooks and the `--fs-*` CSS-variable tokens the components read.
//  - Independence: components never import each other's modules except through
//    this index's building blocks, and never depend on a host router/layout.
/* ── Mount point ───────────────────────────────────────────────── */
// One wrapper = provider + bootstrap gate + the plain `.fs-app` wrapper + managed auth
// (Clerk satellite / persona, picked from the environment). No host glue.
// FsBootGate is the pure resolve gate FartherShoreRoot composes internally —
// exported standalone for a host that wants the resolve gate without the
// managed shell/auth layers (skipAppShell/skipAuth on FartherShoreRoot cover
// the common case; FsBootGate is for a host composing its own shell from
// scratch).
export { FartherShoreRoot, FsBootGate } from "./root.js";
/* ── Error boundary (reusable) ─────────────────────────────────── */
// The SDK's render-error boundary — <FartherShoreRoot> wraps gated children in
// one (renderCrash), and MarkdownErrorBoundary delegates to it.
export { FsErrorBoundary } from "./error-boundary.js";
/* ── App shell (the plain `.fs-app` class-hook wrapper) ────────── */
export { FsAppShell } from "./app-shell.js";
/* ── Auth (managed) ────────────────────────────────────────────── */
export { FsAuthProvider, RequestScopedFsAuth, FsUserButton, SignedIn, SignedOut, AuthLoading, FsSignInButton, FsSignOutButton, useFsSignIn, } from "./auth.js";
export { FS_SSO_FRAGMENT } from "./satellite-boot.js";
export { FsSignIn } from "./sign-in.js";
export { FsSplash } from "./splash.js";
export { FsSkeleton, FsSkeletonGroup } from "./skeleton.js";
/* ── Auth-gated routing (managed; W6.2) ────────────────────────── */
export { RequireAuth, useAuthGuard, planAuthGuard, resolveSignInDestination, } from "./auth-guard.js";
/* ── Data components (à la carte — all zero-prop capable) ─────── */
export { PlansTable } from "./plans-table.js";
export { PricingPlanCard } from "./pricing-plan-card.js";
export { ApiKeysPanel } from "./keys.js";
// The same surface as parts to arrange yourself (<ApiKeysPanel> is the default
// arrangement of exactly these). Parts families are namespaces: one export per
// feature, its parts as members.
export { ApiKeys } from "./parts/api-keys.js";
export { FsChoosePlanPrompt } from "./choose-plan-prompt.js";
export { FsNotificationPreferences } from "./notification-preferences.js";
export { FsOnboardingPlanRail } from "./onboarding-plan-rail.js";
export { UsageCard } from "./usage.js";
export { FsUsageEvents, FsUsageSummary, MeterUsageRows, } from "./usage-surfaces.js";
export { BillingSummary } from "./billing.js";
export { FsSubscriberStatus } from "./subscriber-status.js";
export { RoutePanel } from "./route-panel.js";
export { DocsLegal } from "./docs.js";
export { LegalDocument, useLegalDocument, useLegalDocuments, } from "./legal-document.js";
export { LegalIndex } from "./legal-index.js";
// Uniform legal routing — every kind lives at /legal/<kind>; `/legal` indexes.
export { LEGAL_ROUTE_PREFIX, legalDocHref, legalIndexHref, parseLegalRoute, } from "./legal-route.js";
export { LegalConsentGate, useLegalConsent, useLegalConsentWizard, } from "./legal-consent-gate.js";
export { FsCodeSample } from "./code-sample.js";
export { ResourcesPanel } from "./resources-panel.js";
export { UpgradePrompt } from "./upgrade-prompt.js";
export { OrgSwitcher } from "./org-switcher.js";
export { FsLimitBoundary, useLimitHandler } from "./limit-boundary.js";
// Fix #10 — the central limit matrix: distinct copy/indicator per LimitClass,
// mounting <UpgradePrompt> ONLY for quota/spend (capacity/rate/concurrency/
// adaptive get their own remediation + a live cooldown).
export { LimitNotice } from "./limit-notice.js";
// UA-7 — the RBAC axis of UI gating (WHO the member is), sibling of the
// plan and route authorization surfaces above. Public builder surface:
// any custom component can piggyback on managed RBAC with these.
export { PermissionGate, usePermissionGate, useComponentGate, usePermissionAction, usePermissionReadOnly, withGate, } from "./permission-gate.js";
// The registration half of the same surface — a builder declares a
// `custom:<slug>` component's gate policy once, next to where the gated
// component lives, without importing the SDK root.
export { registerComponent, unregisterComponent } from "../component-policy.js";
export { AccessDenied } from "./access-denied.js";
export { RequestAccessButton } from "./request-access-button.js";
/* ── W10 data-rich data components (à la carte — all zero-prop capable) ── */
export { TeamPanel } from "./team-panel.js";
export { FsUsageLimits } from "./usage-limits.js";
// Managed-RBAC management kit (FAR-698/FAR-700): the one-tag drop-in and its
// standalone pieces (role editor + member roster) — the self-managed SDK
// surface a builder mounts instead of hand-rolling the RBAC UI.
export { FsAccessControl, FsRoleEditor, FsMemberRoles, FsInviteMembers, FsAcceptInvite, FsRequestAccess, FsAccessRequestsInbox, MANAGE_RBAC_PERMISSION, } from "./access-control.js";
// Permissions Kernel Wave 6 (FAR-852): the org-admin component-gate policy
// editor — per-component requiredPermission + gateMode overrides.
export { FsComponentAccessPanel } from "./component-access-panel.js";
// The one-tag team tab (the template's internal /team page minus invites) and
// its four à-la-carte subsections.
export { FsTeam, FsTeamRolesSection, FsTeamMembersSection, FsTeamAccessRequestsSection, FsTeamComponentAccessSection, REMOVE_MEMBER_PERMISSION, } from "./team.js";
export { CancelSubscription } from "./cancel-subscription.js";
export { TrialBanner } from "./trial-banner.js";
export { ResourceLimitUsageCard } from "./resource-limit-usage-card.js";
export { OnboardingView } from "./onboarding-view.js";
// One-time auto-created onboarding-key reveal — zero-prop, auto-fed by the
// subscribe/onboarding calls (M6). Mount once in the dashboard/onboarding shell.
export { AutoKeyBanner } from "./auto-key-banner.js";
// PaymentHealthBanner removed in 0.22.0 — <FartherShoreRoot> now renders
// PaymentRequiredGate itself. A blocked subscriber must not depend on the host
// having remembered to mount a banner on the screen they happen to be on.
export { AuditLogTable } from "./audit-log-table.js";
export { RateLimitDisplay } from "./rate-limit-display.js";
// The Core-computed bill preview (`GET /me/bill-preview`) — the ONLY money
// surface for usage; honors the plan's disclosure (transparent | opaque).
export { BillPreviewCard, BillPreviewView } from "./bill-preview-card.js";
// The subscriber's usage-unit balances (`GET /me/balance`) — exact in each
// unit, or the share used and left on an opaque plan.
export { BalanceCard, BalanceView, ADD_FUNDS_ANCHOR } from "./balance-card.js";
// Usage and limits as parts to arrange yourself (<UsageCard>, <FsUsageSummary>,
// <FsUsageEvents>, <MeterUsageRows>, <FsUsageLimits>, <BalanceCard> and
// <BillPreviewCard> are default arrangements of exactly these).
export { Usage } from "./parts/usage.js";
export { UsageLimits } from "./parts/usage-limits.js";
export { Balance } from "./parts/balance.js";
export { BillPreview } from "./parts/bill-preview.js";
/* ── Chrome ────────────────────────────────────────────────────── */
export { FsIcon, FsLogo, FsFooter } from "./chrome.js";
export { FsEnvironmentBanner } from "./environment-banner.js";
/* ── Composite (optional one-tag portal) ───────────────────────── */
export { FartherShoreApp, FsPricing } from "./app.js";
/* ── Business docs (opt-in) ─────────────────────────────────────────
 *
 * The managed docs experience, in three tiers — the default experience
 * is COMPOSED FROM the same public primitives builders can use, so
 * customizing docs means re-composing parts, not forking them:
 *
 *   1. One tag: <BusinessDocs/> — the whole experience. Embedded vs
 *      standalone is decided automatically from the managed auth state;
 *      ?view=standalone forces the public shell.
 *   2. Composable parts: the shell pieces (sidebar/nav, search palette,
 *      version selector, code cards, pager, page actions, topbar,
 *      markdown renderers, API reference) for builders assembling a custom
 *      docs site.
 *   3. Headless: useBusinessDocs() + the route/mode/index helpers for
 *      fully custom UIs.
 *
 * Contract difference from the data cards: docs content is ONE fetched
 * document tree, so the subcomponents are CONNECTOR-FED — they take the
 * tree via props, supplied by useBusinessDocs() — unlike the zero-prop
 * cards that each own a Core endpoint.
 *
 * Host-agnostic by design: these components also run on apps that are NOT
 * served by the platform (own servers, Vercel, …) — the client takes an
 * explicit `portalHost`, docs content is read from the public CORS-open
 * docs origin, and every module is SSR-safe (no top-level window access).
 *
 * Weight is opt-in by construction: nothing here loads unless imported,
 * react-markdown/remark-gfm ship as SDK dependencies (lazy-loaded until a docs
 * or legal surface renders), and these components carry their own `.fs-docs-*`
 * class hooks whose default styling the host keeps SEPARATE from the main
 * component styles (a provisioned repo ships it as `src/styles/docs.css`), so
 * a portal with no docs pages never pulls in the docs CSS.
 */
export { BusinessDocs, BusinessDocsEmptyState, BusinessDocsLoading, useBusinessDocs, useBusinessDocsPageSource, 
// The entire /docs page, headless — <BusinessDocs/> is literally this hook
// rendered through the state primitives above + <BusinessDocsView/>; custom
// docs pages get the same orchestration (route → fetch → mode) for free.
useBusinessDocsPage, 
// C1 composability surface: the single-page BODY (markdown + code cards, no
// shell) for embedding ONE docs page in a custom layout.
BusinessDocsPageBody, } from "./product-docs/product-docs.js";
export { BusinessApiReference, collectBusinessApiOperations, groupBusinessApiOperations, } from "./product-docs/api-reference.js";
/* ── Shared docs chrome (multi-language primitives + nav hooks) ─────
 *
 * The docs-chrome module is the ONE place the multi-language helpers, the
 * language context + <LangBlock>, and the remount-safe nav hooks
 * live — shared by both this SDK's product docs and the dashboard's platform
 * docs (which imports them through the lighter `./components/docs-chrome`
 * subpath). Re-exported here so SDK consumers reach them via `./components`
 * too. */
export { classifyTabLanguage, codeGroupLanguages, codeTabKeyTarget, codeTabLanguage, coverageLineText, DocsLanguageCoverage, focusCodeTab, DocsLanguageProvider, isLangBlockVisible, joinLanguageLabels, keepElementInPlace, LangBlock, pageLanguageCoverageGap, replaceLangInUrl, resolveActiveLanguage, selectCodeGroupTab, useDocsCodeGroup, useDocsLanguage, useDocsLanguageState, useHeadingSpy, useOpenGroups, } from "./docs-chrome/index.js";
/* ── Shared docs chrome (collections — route-bearing multi-bundle axis)
 *
 * The presentation-neutral "collection" concept (each collection is its own
 * docs bundle) + its context/selector/state hook, re-exported here so SDK
 * consumers reach them via `./components` too. The default template renders the
 * selector as a tab bar; the SDK piece is unstyled. */
export { DocsCollectionsProvider, DocsCollectionSelector, resolveActiveCollection, useDocsCollections, useDocsCollectionsState, } from "./docs-chrome/index.js";
/* ── Shared docs chrome (endpoint reference model + method badge)
 *
 * The pure endpoint model both docs skins render from, the unstyled
 * method label (`.fs-docs-method[data-method]`) and the reference
 * components built on them (`.fs-docs-endpoint-*`, …). They are parts, not
 * pages: how a reference page arranges them (columns, order, sticky rail) is
 * the host's, e.g. the portal template's `pages/docs/endpoint-page.tsx`. */
export { accessFacts, copyToClipboard, defaultResponseIndex, DOCS_ACCESS_FACT_ORDER, DOCS_CALLABLE_FROM_LABEL, DOCS_COPY_FEEDBACK_MS, DOCS_HTTP_METHODS, DocsAccessPanel, DocsEndpointBar, docsEndpointUrl, DocsMethodBadge, docsNodeText, DocsPageMeta, DocsParamField, docsParamId, DocsParamList, DocsResponsePanel, docsSectionSlug, DocsStep, DocsSteps, isHttpMethod, isOpenApiReference, methodTone, normalizeHttpMethod, openApiOperationToEndpoint, openApiParameters, resolveOpenApiRequestBody, openApiRefName, openApiSchemaDescription, openApiSchemaLabel, pathSegments, resolveOpenApiSchema, responseTone, } from "./docs-chrome/index.js";
export { BusinessDocsCodeCard, BusinessDocsMobileNav, BusinessDocsNav, BusinessDocsPageActions, BusinessDocsPager, BusinessDocsSearch, BusinessDocsSidebar, BusinessDocsTopBar, } from "./product-docs/product-docs-shell.js";
export { BusinessDocsEmptyShell, BusinessDocsView, } from "./product-docs/product-docs-view.js";
// Markdown renderers — host legal/docs pages consume these directly.
// react-markdown is lazy-loaded from the SDK's declared runtime dependencies.
// CodeGroup is the MDX primitive for native fenced multi-language code blocks.
export { CodeGroup, LegalMarkdown, MarkdownErrorBoundary, SafeDocsMarkdown, } from "./product-docs/markdown.js";
export { fetchBusinessDocs, fetchBusinessDocsPage, _resetBusinessDocsCache, } from "./product-docs/fetch-product-docs.js";
// A docs collection generated from your API (`generate: contract`): its
// pages read from api-reference.json, and their default renderers.
export { BUSINESS_API_REFERENCE_FILE, BUSINESS_API_REFERENCE_OVERVIEW_SLUG, readBusinessApiReference, withGeneratedCollection, } from "./product-docs/api-reference-document.js";
export { BusinessDocsEndpoint, BusinessDocsReferenceOverview, } from "./product-docs/reference-pages.js";
export { resolveDocsMode } from "./product-docs/docs-mode.js";
export { isStandaloneView, productDocsHref, withStandaloneView, } from "./product-docs/docs-route.js";
export { findBusinessDocsPage, flattenBusinessDocsPages, parseBusinessDocsIndex, } from "./product-docs/product-docs-index.js";
export { FsConsentBanner, useAnalyticsConsent } from "./consent.js";
export { SellerDetails } from "./seller-details.js";
export { FsCustomerDataExport, FsCustomerDataErasure, } from "./customer-data.js";
// The team surfaces as parts to arrange yourself (<FsTeam>, the team sections
// and <TeamPanel> are default arrangements of these).
export { Team, TEAM_INVITE_COLLECTION_NOTICE } from "./parts/team.js";
// Plans, checkout and cancel as parts to arrange yourself. <PlansTable>,
// <PricingPlanCard>, <UpgradePrompt>, <FsChoosePlanPrompt>,
// <FsOnboardingPlanRail> and <CancelSubscription> are default arrangements of
// exactly these.
export { Plans } from "./parts/plans.js";
export { Cancel } from "./parts/cancel.js";
// Access management as parts (FAR-1912): the role editor, roster,
// invitations, access requests, component access and audit log, each a
// family whose default arrangement is the component above.
export { AccessControl } from "./parts/access-control.js";
export { MemberRoles } from "./parts/member-roles.js";
export { RequestAccess } from "./parts/request-access.js";
export { AccessRequests } from "./parts/access-requests.js";
export { ComponentAccess } from "./parts/component-access.js";
export { AuditLog } from "./parts/audit-log.js";
// Legal and account site kit (FAR-1913): the always-present legal surfaces,
// the consent dialog, the account entry points and the billing summary as
// parts, with their flow hooks. The components above are their default
// arrangements.
export { Legal } from "./parts/legal.js";
export { LegalConsent } from "./parts/legal-consent.js";
export { Account } from "./parts/account.js";
// Who is signed in, and their plan and status, as parts to arrange yourself.
export { Profile, profileCopy, profileInitials } from "./parts/profile.js";
export { Trial, trialCopy } from "./parts/trial.js";
export { EnvironmentBanner, environmentBannerCopy, } from "./parts/environment-banner.js";
export { OrgSwitch, orgSwitchCopy, orgSwitchParts, } from "./parts/org-switch.js";
export { AccessDenial, accessDenialCopy, accessDenialParts, } from "./parts/access-denial.js";
export { RateLimit, rateLimitCopy, rateLimitParts, formatRateLimitReset, } from "./parts/rate-limit.js";
export { ResourceLimits, resourceLimitsCopy, resourceLimitsParts, } from "./parts/resource-limits.js";
export { SubscriberStatus, subscriberStatusTone, useSubscriberStatusPresentation, } from "./parts/subscriber-status.js";
export { Billing } from "./parts/billing.js";
export { useLegalSite } from "./use-legal-site.js";
export { useLegalConsentFlow } from "./use-legal-consent-flow.js";
export { useDataErasureFlow, useDataExportFlow, useEmailPreferencesFlow, } from "./use-account-flows.js";
export { useBillingSummaryFlow } from "./use-billing-summary-flow.js";
