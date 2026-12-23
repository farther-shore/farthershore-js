import type { PlanMeterWire } from "./generated/catalog-types.js";
import type { ScheduledPlanTransition } from "./resources/plans.js";
export interface Branding {
    displayName: string;
    /** Square brand mark (favicon / nav mark). */
    iconUrl: string | null;
    /** Horizontal text logo (wordmark) — rendered in place of the displayName
     *  text when set. Most products only have an icon. */
    logoUrl: string | null;
    /** Marketing/header description for the business, when set. */
    description: string | null;
}
/** A business-level meter definition (the dimension catalog used to label/format
 *  usage). Mirrors the wire `MeterDefinition`; only the display-relevant fields
 *  are surfaced. */
export interface Meter {
    /** Stable dimension key — the meter's IDENTITY (e.g. "requests", "tokens").
     *  Usage, limits and dimensions are keyed by it forever; a rename never
     *  changes it. */
    key: string;
    /** The meter's CURRENT author-facing name, present only after a rename
     *  (`fs.meter("api_calls", { id: "requests" })` ⇒ `api_calls`). */
    displayKey?: string;
    /** Human-friendly label for the dimension. Render via `format.meterLabel`. */
    display: string;
    /** Optional unit suffix (e.g. "ms", "tokens"). */
    unit?: string;
    /** How reports combine: `LATEST` keeps the newest reading, the others add up. */
    aggregation?: "SUM" | "COUNT" | "LATEST";
}
export interface SellerIdentity {
    legalName: string;
    supportEmail: string;
    address: {
        line1: string;
        line2?: string;
        city: string;
        region: string;
        postalCode: string;
        country: string;
    };
    supportUrl?: string;
    registrationNumber?: string;
}
export interface Business {
    sellerIdentity?: SellerIdentity | null;
    id: string;
    /** Subdomain slug (the first label of the gateway/portal host). */
    slug: string;
    name: string;
    description: string | null;
    branding: Branding;
    /** Gateway origin host for builder-feature calls (the business `runtimeHostname`). */
    gatewayHost: string;
    /** Public portal host. */
    portalHost: string;
    /** R2 public origin + business prefix where MDX docs live, or null when the
     *  platform has no docs origin configured (local dev). The `/docs` view
     *  concatenates the doc filename onto this. */
    docsBaseUrl: string | null;
    /** Versioned legal documents declared by the business, keyed by extensible
     *  kind (`terms`, `privacy`, custom kinds). URLs are public CDN MDX objects. */
    legal?: {
        documents: Record<string, LegalDocumentReference>;
    };
    /** Platform-owned docs visibility flag. When `false` the portal /docs
     *  surface is suppressed (nav item hidden, route 404s) regardless of
     *  whether `docsBaseUrl` is set. The API always supplies the flag. */
    docsEnabled: boolean;
    /** Immutable `CompiledPlan.id` of the featured plan, or null. Used to render
     *  the "Most popular" treatment in the plans UI. */
    featuredCompiledPlanId: string | null;
    /** Business-level meter definitions — the dimension catalog used to label
     *  usage rows. Empty when the business declares no meters. */
    meters: Meter[];
}
/** How visitors sign in on an environment's portal:
 *  - `"hosted"` — the platform's hosted sign-in page (production portals);
 *  - `"test-personas"` — a platform-owned test persona session, opened from the
 *    CLI (preview and test environments). */
export type AuthStrategy = "hosted" | "test-personas";
export type LegalDocumentAcceptanceMode = "agree" | "acknowledge" | "none";
export interface LegalDocumentReference {
    title: string;
    url: string;
    acceptanceMode: LegalDocumentAcceptanceMode;
    effectiveDate?: string;
}
export interface LegalDocumentStatus extends LegalDocumentReference {
    kind: string;
    version: string;
    contentHash: string;
    consentLabel?: string;
    changeNote?: string;
    accepted: boolean;
    acceptedAt?: string;
}
export interface LegalConsentStatus {
    required: boolean;
    documents: LegalDocumentStatus[];
}
export interface LegalAcceptance {
    kind: string;
    version: string;
    contentHash: string;
}
export interface EnvironmentInfo {
    id: string;
    name: string;
    slug: string;
    /** Which sign-in flow the portal should drive: the platform's hosted
     *  sign-in (production) or a platform-owned persona browser session
     *  (preview/test envs). */
    authStrategy: AuthStrategy;
    /** Env branch name (preview/test envs), or null for production scope. */
    branch: string | null;
    /** Billing provider mode for the env: "test" (no real money) or "live".
     *  Null when the resolve was production-scoped (no env block). The plans UI
     *  surfaces a "Test mode" badge when this is "test". */
    billingMode: string | null;
}
/** A structural metered dimension on a plan — `{ dimension, kind? }`, NO
 *  money. Rates, allowances, and the projected bill come from the bill-preview
 *  API ({@link BillPreview}), never from the plan. Wire-faithful — the public
 *  `PlanMeter` name re-exports the codegenned `PlanMeterWire`. */
export type PlanMeter = PlanMeterWire;
/** A named rate-limit / quota rule on a plan. `window.name === "month"` rules
 *  are the included-quota allowances the usage card renders against. */
export interface PlanLimit {
    dimension: string;
    window: {
        type: "named";
        name: string;
    } | {
        type: "custom";
        seconds: number;
    };
    capacity: number;
    enforcement?: "enforce" | "track";
}
/** A purchasable/available plan in the product catalog. Mirrors core's
 *  `PortalPlan` (billing components + recurring fee) so a frontend can render
 *  the plan card, included value, top-ups and a subscribe button. Rated usage
 *  and projected bills live ONLY in the bill preview ({@link BillPreview}). */
export interface Plan {
    /** Immutable `CompiledPlan.id` — the pointer passed to `subscribe()`. */
    id: string;
    key: string;
    name: string;
    description: string | null;
    /**
     * The business's free floor. Subscribers are auto-enrolled on it at sign-up
     * and fall back to it when a paid plan ends, so `<PlansTable>` and every
     * other plan picker hides it rather than offering it as a choice. A floor
     * plan never charges.
     */
    floor: boolean;
    /** True when the plan can charge at all — a recurring fee, paid usage, or
     *  included/purchasable funding. False means the plan is free. Do NOT infer
     *  this from a zero recurring fee: usage-priced plans have none. */
    canCharge: boolean;
    /** True when the plan includes value or sells top-ups. */
    fundable: boolean;
    /** True when at least one usage pricing family charges for usage. Known
     *  even when opaque disclosure withholds the rates (`pricingDisplay: null`). */
    billsUsage: boolean;
    /** Recurring fee, in cents (0 when the plan has none). */
    recurringFeeCents: number;
    /** Billing cadence for the recurring fee — `"month"` (default) or `"year"`.
     *  Defaults to `"month"` when the wire DTO omits it. */
    /** `null` on a plan funded only by top-ups: it has no billing period. */
    billingInterval: "month" | "year" | null;
    /** ISO 4217 currency of every USD money field on the plan. Defaults to
     *  `"USD"` when the wire DTO omits it (the USD-only platform omits it). */
    currency: string;
    /** Free-trial length in days before the recurring fee starts (0 = none). */
    trialDays: number;
    /** Present when the plan has a trial. `capped`: usage is free up to what the
     *  plan includes, then priced calls are refused until the trial ends or the
     *  customer buys. `unlimited`: usage is free until it ends (the plan's own
     *  limits still apply). */
    trialUsage?: "capped" | "unlimited";
    /** Structural metered dimensions (no money). Empty for non-metered plans. */
    meters: PlanMeter[];
    /** Quota + rate-limit rules. Month-window rules are the included allowances. */
    limits: PlanLimit[];
    /** Optional builder-authored feature bullets shown on the plan card. */
    planDetails: string[];
    /** Control-plane resource limits — `key → maxCount` caps (webhooks: 5)
     *  such as api_keys or webhooks. Empty when the plan declares none. */
    resourceLimits: Record<string, number>;
    /**
     * The plan's PUBLIC usage rates, one entry per pricing family, from the
     * business's current published release. `null` when the builder declared
     * `fs.disclosure.opaque` or the terms could not be verified; card surfaces
     * then fall back to "priced per the catalog".
     *
     * A pricing catalog is a PUBLISHED commerce term; a subscriber's rated
     * usage, balance and projected bill come only from the bill preview.
     * The SDK renders these rates, it never multiplies them by a usage count.
     */
    pricingDisplay: PlanPricingDisplay | null;
    /** Included value and purchasable top-ups. Both lists are empty when the
     *  plan has none (or its terms could not be verified). */
    funding: PlanFunding;
}
/** The unit a business's usage is denominated in: US dollars, money in
 *  another currency (`{ kind: "money", code: "eur" }`, lowercase ISO 4217), or
 *  a named credit (`{ kind: "credits", key: "ai_credits" }`). Every usage
 *  amount on a plan — rates, included value, what a top-up adds — is in this
 *  unit. */
export type UsageUnit = ({
    kind: "usd";
} | {
    kind: "money";
    code: string;
} | {
    kind: "credits";
    key: string;
}) & {
    displayName?: string;
};
/** A catalog rate in usage-unit-per-unit. Carries the EXACT reduced rational
 *  alongside its decimal projection because rates like 1/3 have no finite
 *  decimal form — render `decimal`, compare `num`/`den`. */
export interface PricingAmount {
    num: string;
    den: string;
    /** `num / den` long-divided; exact where the expansion terminates. */
    decimal: string;
    /** True when `decimal` was truncated because the rational does not terminate. */
    rounded: boolean;
}
/** One bracket of a tiered catalog rule. `upTo` is the inclusive cumulative
 *  upper bound as a decimal string, `null` on the open-ended final tier. */
export interface PricingTier {
    upTo: string | null;
    amount: PricingAmount;
}
/** One PUBLIC catalog rule, projected for display. */
export type PricingRule = {
    /** Stable catalog-entry key — the builder's semantic rule id. */
    key: string;
    /** Measure this rule prices (`pages`, `tokens`). There is no per-measure
     *  display name anywhere in the commerce manifest, so the unit label a card
     *  shows is derived from this key. */
    measurementKey: string;
    /** Builder-authored catalog-item namespace, when the rule is item scoped. */
    item: {
        provider: string;
        model: string;
        modality?: string;
    } | null;
    /** Dimension conditions that select this rule (`mode = ocr`). */
    where: Array<{
        dimensionKey: string;
        value: string;
    }>;
} & ({
    kind: "perUnit";
    amount: PricingAmount;
} | {
    kind: "graduated";
    accumulation?: {
        window: {
            type: "named";
            name: "second" | "minute" | "hour" | "day" | "week" | "month";
        } | {
            type: "custom";
            seconds: number;
            label?: string;
        };
        resetTrigger?: "billing_period" | "subscription_start";
    };
    tiers: PricingTier[];
});
/** How one of a plan's usage pricing families charges for what it covers. */
export interface PricingFamily {
    /** Stable family key, as authored. */
    key: string;
    /** Meter that measures this family's usage, when metered. */
    meterKey: string | null;
    /** `free` — covered at no charge. `catalog` — charged at `rules`. */
    pricing: "free" | "catalog";
    /** `admission` — paid from the balance before the work runs (work stops when
     *  the balance is empty). `billing_period` — billed at the end of each
     *  billing period. `null` for free families. */
    timing: "admission" | "billing_period" | null;
    /** Rates in deterministic precedence order, most specific first. Empty
     *  unless `pricing === "catalog"`. */
    rules: PricingRule[];
}
/** PUBLIC usage rates for a plan. */
export interface PlanPricingDisplay {
    /** Unit every rate is denominated in. */
    usageUnit: UsageUnit;
    /** One entry per usage pricing family. */
    families: PricingFamily[];
}
/** Usage value a plan includes. */
export interface IncludedGrant {
    unit: UsageUnit;
    /** Exact decimal amount in `unit`, as authored ("25", "1000", "0.5"). */
    amount: string;
    /** `membership_period` — granted again every billing period; unused value
     *  expires at the end of the period. `once` — granted one time. */
    cadence: "membership_period" | "once";
}
/** A balance pack a subscriber can buy. Purchased value never expires and is
 *  not refundable. Buy it with `fs.billing.addFunds({ amountCents: priceCents })`. */
export interface TopUpOffer {
    key: string;
    /** Purchase price, in cents. */
    priceCents: number;
    /** What the purchase adds to the balance. */
    grant: {
        unit: UsageUnit;
        amount: string;
    };
}
/** A plan's funding terms. */
export interface PlanFunding {
    /** Included grants, in authored order. */
    included: IncludedGrant[];
    /** Purchasable balance packs, in authored key order. */
    topUps: TopUpOffer[];
}
/** A product-declared counted resource (W5.1 / P-RESCATALOG). The product's
 *  catalog of `product.resource(...)` declarations, surfaced so a generated /
 *  managed frontend can discover what resources exist and render their usage
 *  WITHOUT a per-plan lookup.
 *
 *  - `scope: 'subscription'` — counted once per subscription (the common case).
 *  - `scope: 'subject'` — counted per subject (e.g. per `project`), with
 *    `subjectType` naming the subject; pass `{ subjectId }` to the resource
 *    verbs so the count keys on that subject.
 *
 *  `cap` is the per-plan ceiling read from the active plan's
 *  `resourceLimits[name]` (the bare resource name — NOT prefixed). It's
 *  `number` (a numeric cap), `true` is treated as unlimited (left undefined),
 *  and `null`/absent means uncapped/unknown. */
export interface DeclaredResource {
    name: string;
    display?: string;
    scope: "subscription" | "subject";
    subjectType?: string;
    /** Per-plan cap for this resource, when a plan declares one (numeric only). */
    cap?: number | null;
}
/** What `fs.bootstrap()` returns — everything a generated/managed frontend needs
 *  to discover the business it's running for AND render its catalog: the full
 *  plan list (pricing model and included quotas), business meters, docs /
 *  legal origins, and the featured-plan pointer. */
export interface Bootstrap {
    /** Wire schema version of the resolve DTO this bootstrap was decoded from
     *  (CC5). Additive negotiation hook; required on every
     *  payload. Required; newer numeric versions are exposed verbatim. */
    schemaVersion: number;
    business: Business;
    environment: EnvironmentInfo | null;
    branding: Branding;
    /** The business's available/purchasable plans (empty when none are
     *  published). The single source the plans/pricing UI renders from. */
    plans: Plan[];
    /** The business's active custom-frontend release hash, or null. Informational
     *  (diagnostics) — V0 serving is host-keyed at the edge. */
    frontendReleaseHash: string | null;
    /** Available module keys derived from the plan set (non-empty once plans exist):
     *  e.g. "billing", "usage-quota", "docs", "legal". */
    availableModules: string[];
    /** The business's declared counted-resource catalog (W5.1). Empty when the
     *  business declares none. */
    declaredResources: DeclaredResource[];
}
export interface Subscriber {
    /** Lifecycle status (e.g. ONBOARDING | ACTIVE | SUSPENDED). */
    status: string | null;
    /** Denormalized plan key for display. */
    planKey: string | null;
    /** Immutable CompiledPlan id currently active for this subscriber. */
    compiledPlanId: string | null;
    /** True only after the selected environment's gateway has the exact active
     * subscription projection. */
    gatewayReady?: boolean;
}
export interface Session {
    authenticated: boolean;
    subscriber: Subscriber | null;
    /** Verified browser-session identity. Present only for a server-owned test
     * persona cookie; Clerk sessions expose their user through the Clerk bridge. */
    authSession: PersonaAuthSession | null;
}
/** Safe, non-secret view of a server-owned test-persona browser session. */
export interface PersonaAuthSession {
    kind: "test-persona";
    personaId: string;
    userId: string;
    organizationId: string | null;
    displayName: string | null;
    expiresAt: string;
}
/** Consumer-principal (D2): which stable identity an API key credentials.
 *  `PERSONAL` binds to a member (perms = the member's live roles ∩ the key's
 *  restrictions; auto-revoked when the member leaves). `SERVICE` attaches to a
 *  named org-owned service account (admin-gated; survives offboarding). */
export type ApiKeyKind = "PERSONAL" | "SERVICE";
export interface ApiKey {
    id: string;
    keyPrefix: string;
    label: string | null;
    /** Normalized lowercase, e.g. "active" | "revoked". */
    status: string;
    createdAt: string;
    lastUsedAt: string | null;
    revokedAt: string | null;
    /** Consumer-principal (D2): the key's subject kind — a PERSONAL key mints a
     *  member subject, a SERVICE key an org-owned service account. Always present
     *  (Core's `ApiKey.kind` is a NOT NULL column). */
    kind: ApiKeyKind;
    /** PERSONAL — the bound member's stable `Membership.id` (identity + permission
     *  source). Null for service keys / when the API omits it. */
    memberId: string | null;
    /** SERVICE — the org-owned `ServiceAccount.id` the key attaches to. Null for
     *  personal keys / when the API omits it. */
    serviceAccountId: string | null;
    /** SERVICE — the bound service account's display name, when the API returns
     *  it (the list groups service keys by account under this label). */
    serviceAccountName: string | null;
    /** Provenance: which member MINTED the key (audit only; may differ from the
     *  bound member when an admin mints a personal key for someone — D2a). Null
     *  for pre-attribution keys. */
    createdBy: string | null;
}
/** Returned ONLY by create/rotate — carries the full secret, shown once. */
export interface CreatedApiKey extends ApiKey {
    /** The full key. The platform never returns it again — store it now. */
    secret: string;
}
/** Durable provisioning state for an organization-owned service account. */
export type ServiceAccountProvisioningState = "PENDING" | "ACTIVE";
/** Whether an approval creates a new account or replaces an active grant snapshot. */
export type ServiceAccountApprovalOperation = "CREATE" | "UPDATE";
export interface ServiceAccountApprovalSummary {
    id: string;
    operation: ServiceAccountApprovalOperation;
    requestedBy: string;
    requestedPermissions: string[];
    excessPermissions: string[];
    createdAt: string;
}
export type ServiceAccountUsageLimitMode = "BLOCK" | "NOTIFY";
/**
 * Discriminated to mirror `portalServiceAccountUsageLimitRequestSchema` exactly
 * (contracts): a NOTIFY limit REQUIRES `notifyAtPct`; a BLOCK limit forbids it;
 * exactly one of `limitUnits`/`limitCents` is set. This keeps the public type as
 * strict as its Zod validator — invalid mode/threshold combos are compile errors,
 * not just runtime 400s. Parity is pinned by `service-account-contract-drift.test.ts`.
 */
export type ServiceAccountUsageLimitRequest = {
    quantity: string;
    limitUnits: number;
    limitCents?: never;
    mode: "BLOCK";
    notifyAtPct?: never;
} | {
    quantity: string;
    limitUnits: number;
    limitCents?: never;
    mode: "NOTIFY";
    notifyAtPct: number;
} | {
    quantity: string;
    limitUnits?: never;
    limitCents: number;
    mode: "BLOCK";
    notifyAtPct?: never;
} | {
    quantity: string;
    limitUnits?: never;
    limitCents: number;
    mode: "NOTIFY";
    notifyAtPct: number;
};
/** Repeatable metadata for a managed, organization-owned service account. */
export interface ServiceAccount {
    id: string;
    name: string;
    state: ServiceAccountProvisioningState;
    requestedPermissions: string[];
    grantedPermissions: string[];
    createdBy: string | null;
    approvedBy: string | null;
    createdAt: string;
    activatedAt: string | null;
    revokedAt: string | null;
    usageLimits: ServiceAccountUsageLimitRequest[];
    credentialApprovals: ServiceAccountApprovalSummary[];
}
/** A service-account authority request must contain at least one permission. */
export type NonEmptyPermissionList = [string, ...string[]];
export interface CreateServiceAccountInput {
    name: string;
    requestedPermissions: NonEmptyPermissionList;
    scopes?: string[];
    usageLimit?: ServiceAccountUsageLimitRequest;
}
export interface UpdateServiceAccountInput {
    requestedPermissions?: NonEmptyPermissionList;
    usageLimit?: ServiceAccountUsageLimitRequest | null;
}
export interface ApproveServiceAccountInput {
    /** Omit to approve the complete original request. */
    grantedPermissions?: string[];
}
export interface PendingServiceAccountCreateResponse {
    status: "PENDING";
    serviceAccountId: string;
    approvalId: string;
    requestedPermissions: string[];
    /** A pending create has no live credential or frozen authority. */
    grantedPermissions: [];
    excessPermissions: string[];
    eligibleApproverIds: string[];
}
export interface ActiveServiceAccountCreateResponse {
    status: "ACTIVE";
    serviceAccountId: string;
    apiKeyId: string;
    keyPrefix: string;
    /** One-time plaintext secret. */
    plaintext: string;
    requestedPermissions: string[];
    grantedPermissions: string[];
}
export type ServiceAccountCreateResponse = ActiveServiceAccountCreateResponse | PendingServiceAccountCreateResponse;
export interface PendingServiceAccountUpdateResponse {
    status: "PENDING";
    serviceAccountId: string;
    approvalId: string;
    /** Frozen grants that remain active while approval is pending. */
    activePermissions: string[];
    requestedPermissions: string[];
    excessPermissions: string[];
    eligibleApproverIds: string[];
}
export interface ActiveServiceAccountUpdateResponse {
    status: "ACTIVE";
    serviceAccountId: string;
    requestedPermissions: string[];
    grantedPermissions: string[];
}
export type ServiceAccountUpdateResponse = ActiveServiceAccountUpdateResponse | PendingServiceAccountUpdateResponse;
export interface ApprovedServiceAccountCreateResponse {
    status: "ACTIVE";
    operation: "CREATE";
    serviceAccountId: string;
    apiKeyId: string;
    /** One-time plaintext secret. */
    plaintext: string;
    grantedPermissions: string[];
}
export interface ApprovedServiceAccountUpdateResponse {
    status: "ACTIVE";
    operation: "UPDATE";
    serviceAccountId: string;
    grantedPermissions: string[];
}
export type ServiceAccountApprovalResponse = ApprovedServiceAccountCreateResponse | ApprovedServiceAccountUpdateResponse;
export interface ServiceAccountRotationResponse {
    status: "ACTIVE";
    serviceAccountId: string;
    revokedKeyId: string;
    apiKeyId: string;
    /** One-time replacement secret. */
    plaintext: string;
    grantedPermissions: string[];
}
export interface ServiceAccountDenyResponse {
    status: "DENIED";
}
export interface PendingServiceAccountApproval {
    id: string;
    operation: ServiceAccountApprovalOperation;
    serviceAccountId: string;
    requestedBy: string;
    requestedPermissions: string[];
    excessPermissions: string[];
    createdAt: string;
    serviceAccount: {
        name: string;
        /** Frozen grants that stay active for a pending UPDATE. */
        grantedPermissions: string[];
    };
}
export interface OffsetPage<T> {
    data: T[];
    pagination: {
        limit: number;
        offset: number;
        hasMore: boolean;
    };
}
/** Public, contracts-free projection of the Stage 1 portal usage-limit DTOs.
 *  Exact parity is pinned in `test/usage-limits.test.ts`; the private contracts
 *  workspace package must never leak into this published SDK's declarations. */
export declare const USAGE_LIMIT_SCOPES: readonly ["ORG", "MEMBER", "SERVICE_ACCOUNT"];
export type UsageLimitScope = (typeof USAGE_LIMIT_SCOPES)[number];
export type UsageLimitMode = "BLOCK" | "NOTIFY";
export interface UsageLimitCeiling {
    limitUnits?: number;
    limitCents?: number;
}
export declare const USAGE_LIMIT_STRATEGIES: readonly ["fixed_window", "sliding_window"];
export type UsageLimitStrategy = (typeof USAGE_LIMIT_STRATEGIES)[number];
/** READ-ONLY: how the limit is actually accounted at the edge. Builder-owned
 *  (inherited from the plan's own rule for the dimension); a `sliding_window`
 *  makes the ceiling a rolling horizon of the period's length instead of one
 *  that resets at the period boundary. Never writable by the subscriber. */
export interface UsageLimitEffectiveWindow {
    strategy: UsageLimitStrategy;
    periodSeconds: number;
}
export type UsageLimitValue = {
    limitUnits: number;
    limitCents?: never;
} | {
    limitCents: number;
    limitUnits?: never;
};
export type UsageLimitSubject = {
    scope: "ORG";
    subjectId?: never;
} | {
    scope: "MEMBER";
    subjectId: string;
} | {
    scope: "SERVICE_ACCOUNT";
    subjectId: string;
};
export type UsageLimit = UsageLimitSubject & UsageLimitValue & {
    id: string;
    /** The meter IDENTITY (or `spend`) — the stable key; never renamed. */
    quantity: string;
    /** The meter's current author-facing name (`spend` for spend). */
    quantityDisplayKey: string;
    /** Human label for `quantity`. */
    quantityLabel: string;
    /** Present when the limit is on the newest reading, not on the period's sum. */
    aggregation?: "LATEST";
    mode: UsageLimitMode;
    period: "BILLING_PERIOD";
    /** Present only for NOTIFY rows. */
    notifyAtPct?: number;
    ceiling: UsageLimitCeiling;
    /** Present when the edge accounts this limit on a non-default window. */
    effectiveWindow?: UsageLimitEffectiveWindow;
    createdBy: string | null;
    createdAt: string;
    updatedAt: string;
};
export type UsageLimitListResponse = OffsetPage<UsageLimit>;
type UsageLimitCreateMode = {
    mode: "BLOCK";
    notifyAtPct?: never;
} | {
    mode: "NOTIFY";
    notifyAtPct: number;
};
/** Strict POST body: immutable subject + quantity, one value lane, and a
 *  coherent BLOCK/NOTIFY threshold. */
export type CreateUsageLimitInput = UsageLimitSubject & UsageLimitValue & UsageLimitCreateMode & {
    quantity: string;
};
type UsageLimitUpdateValue = {
    limitUnits: number;
    limitCents?: never;
} | {
    limitCents: number;
    limitUnits?: never;
};
type UsageLimitNoUpdateValue = {
    limitUnits?: never;
    limitCents?: never;
};
type UsageLimitUpdateMode = {
    mode?: never;
    notifyAtPct?: number | null;
} | {
    mode: "BLOCK";
    notifyAtPct?: null;
} | {
    mode: "NOTIFY";
    notifyAtPct: number;
};
type UsageLimitExplicitUpdateMode = {
    mode: "BLOCK";
    notifyAtPct?: null;
} | {
    mode: "NOTIFY";
    notifyAtPct: number;
};
/** Strict PUT body. Scope, subject, and quantity are immutable; at least one
 *  value or mode/threshold field is required. */
export type UpdateUsageLimitInput = (UsageLimitUpdateValue & UsageLimitUpdateMode) | (UsageLimitNoUpdateValue & UsageLimitExplicitUpdateMode) | (UsageLimitNoUpdateValue & {
    mode?: never;
    notifyAtPct: number | null;
});
export interface UsageLimitDeleteResult {
    id: string;
    deleted: true;
}
export type UsageSummary = Record<string, number>;
export type UsageEventDimensions = Record<string, number | null>;
/** Whether usage is billed as a pure request COUNT or weighted USAGE. Drives the
 *  meter label ("Requests" vs "Usage"); computed server-side. */
export type UsageBillingBasis = "requests" | "usage";
export declare const USAGE_TRAFFIC_CLASSES: readonly ["customer_operation", "control_plane", "admin_internal", "background_job", "webhook", "healthcheck", "unclassified"];
export type UsageTrafficClass = (typeof USAGE_TRAFFIC_CLASSES)[number];
export type UsagePolicySource = "declared" | "inherited" | "defaulted" | "inferred";
export type UsageLimitProfile = "customer_usage" | "business_capacity" | "control_plane" | "admin_internal" | "platform_abuse_only" | "healthcheck" | "none";
export type UsageChargeableOutcomes = "success_only" | "success_and_partial" | "attempted" | "trusted_actual_usage_only";
export interface UsagePolicyAdvisory {
    /** Gateway-resolved policy id, when the usage payload includes one. */
    usagePolicyId: string | null;
    /** Known traffic class; null when a newer gateway sends a class this SDK
     *  does not know yet. See `unknownTrafficClass` for the preserved raw value. */
    trafficClass: UsageTrafficClass | null;
    unknownTrafficClass?: string;
    policySource: UsagePolicySource | null;
    limitProfile: UsageLimitProfile | null;
    customerBillable: boolean | null;
    chargeableOutcomes: UsageChargeableOutcomes | null;
    meterKey: string | null;
    cooldownResetAt: number | null;
    retryAfterSeconds: number | null;
    freeButLimited: boolean;
    upgradePrompt: boolean;
    creditPrompt: boolean;
    genericMessage: string;
    /** Raw gateway/core policy fields. Preserved for forward-compatible UIs and
     *  debugging; advisory only and never an enforcement input. */
    raw: Record<string, unknown>;
}
export interface UsageEvent {
    id: string;
    timestamp: string;
    operation: string;
    /** The declared operation that served the request: its method and its path
     *  as a template (`POST /v1/documents/{id}/extract`). Absent on older
     *  events. Prefer it to `operation` (the concrete path) when listing. */
    route?: string;
    apiKeyPrefix: string | null;
    statusCode: number | null;
    status: "success" | "error";
    /** Event kind (e.g. "api"); shown as the row Type. */
    type: string | null;
    latencyMs: number | null;
    /** Canonical per-event meter values, keyed by product-declared meter. */
    dimensions: UsageEventDimensions;
    /** Advisory UsagePolicy state confirmed or relayed by the gateway/core. The
     *  frontend decides nothing from this; it is only for rendering stale-tolerant
     *  labels, cooldowns, and prompts. */
    usagePolicy?: UsagePolicyAdvisory;
}
/** A single round-trip's worth of usage: per-dimension totals, the recent
 *  events, and the billing basis. */
/** How a meter IDENTITY reads now : its current author-facing name
 *  and label. Mirrors core's `PortalMeterLabel`. */
export interface MeterLabel {
    displayKey: string;
    label: string;
}
/** Identity → {@link MeterLabel} for every meter the business declares. */
export type MeterLabels = Record<string, MeterLabel>;
export interface UsageSnapshot {
    /** Recent events include only requests that count toward usage. */
    itemsScope?: "metered";
    summary: UsageSummary;
    /** Identity-keyed presentation for the `summary` keys (a renamed meter's
     *  history stays under its identity; this carries its current name).
     *  `{}` when the Core omits it. */
    meterLabels: MeterLabels;
    events: UsageEvent[];
    billingBasis: UsageBillingBasis;
    /** Whether `summary` is an EXACT total over the whole period (`true`, the
     *  DB-side aggregate) or an approximation from a bounded event sample
     *  (`false`). A `false` here means the UI should flag the figure as
     *  approximate. The API always supplies this flag. */
    exact: boolean;
    /** Number of usage events the `summary` total was computed from over the
     *  period. With `exact: true` this is the true event count; with
     *  `exact: false` it's the sampled (capped) count. */
    sampledEvents: number;
    /** ISO start of the period the `summary` covers (the resolved `from`), or
     *  null when the Core doesn't report it. */
    periodStart: string | null;
    /** ISO end of the period the `summary` covers (the resolved `to`), or null
     *  when the Core doesn't report it. */
    periodEnd: string | null;
    /** Aggregated advisory policy state from the freshest event in this snapshot.
     *  Null when no event carries policy metadata. */
    usagePolicy: UsagePolicyAdvisory | null;
}
/** A scheduled plan transition on a subscription (downgrades apply at period
 *  end). Mirrors core's `PortalSubscriptionDto.scheduledTransition`. */
export interface SubscriptionScheduledTransition {
    /** Immutable `CompiledPlan.id` the subscription moves to, or null. */
    compiledPlanId: string | null;
    /** ISO timestamp the transition takes effect, or null. */
    effectiveAt: string | null;
    /** Movement direction (`CANCEL` | `UPGRADE` | `DOWNGRADE` | `SIDEGRADE`),
     *  open to producer-side additions. */
    kind: string | null;
}
/** The consumer's current subscription for this product. Mirrors core's
 *  `PortalSubscriptionDto` (lifecycle + billing state + scheduled transition)
 *  mapped to the SDK's camelCase domain convention. Identity, lifecycle and
 *  pinned-plan selection come directly from the canonical API payload. */
export interface Subscription {
    id: string;
    /** Display lifecycle status from the API's `lifecycle` field. */
    status: string;
    planKey: string | null;
    planName: string | null;
    /** Owning product id, or null when not available. */
    businessId: string | null;
    /** Immutable `CompiledPlan.id` currently active, or null. */
    compiledPlanId: string | null;
    /** Lifecycle string from the API, also exposed as `status` for display. */
    lifecycle: string | null;
    /** Payment health (`ok` | `past_due` | `incomplete` | …), or null when the
     *  DTO doesn't carry it (free subs). */
    paymentHealth: string | null;
    /** ISO start of the current billing period, or null. */
    currentPeriodStart: string | null;
    /** ISO end of the current billing period, or null. */
    currentPeriodEnd: string | null;
    /** True when a paid cancel is scheduled for period end. */
    cancelAtPeriodEnd: boolean;
    /** ISO trial end — drives the trial countdown. */
    trialEndsAt: string | null;
    /** ISO timestamp the subscription was canceled, or null. */
    canceledAt: string | null;
    /** A scheduled plan transition, or null when none is pending. */
    scheduledTransition: SubscriptionScheduledTransition | null;
    /** Whether the subscriber has a billing account on file (can open the
     *  billing portal). Free subs that never went through checkout are `false`. */
    canManageBilling: boolean;
    /**
     * Whether there is actually something here to cancel — SERVER-DECIDED.
     *
     * A subscription on a `free`-kind plan has no paid, billed
     * subscription behind it, so "cancel" has no meaning. The client cannot work
     * this out on its own (the portal DTO always carries a real subscription id,
     * so identity alone does not establish cancellation eligibility), which is why
     * core answers it.
     *
     */
    cancellable: boolean;
    /** True when the plan charges for billing periods, so a cancel lands at the
     *  end of the current one. False on a free plan or one funded only by
     *  top-ups: cancelling applies at once. */
    hasBillingPeriod: boolean;
    /** The full platform subscription DTO (large + evolving) for advanced reads. */
    raw: unknown;
}
/** A normalized identity for the signed-in user — the same shape whether it
 * comes from Clerk or Core's safe test-persona session view. The persona
 * credential remains in an HttpOnly cookie and is never present in `raw`. */
export interface FsAuthUser {
    /** Stable user/subscription id, or null when unknown. */
    id: string | null;
    firstName: string | null;
    lastName: string | null;
    /** Display name — the full name the sign-in provides, else `first last`,
     *  else null. */
    fullName: string | null;
    /** Primary email address, else null. */
    email: string | null;
    imageUrl: string | null;
    /** The signed-in user exactly as the sign-in returned it (or the test
     *  persona's safe view), untouched. */
    raw: unknown;
}
export interface GatewayContextToken {
    /** Short-lived `fsc_` bearer accepted by the Gateway for this subscriber. */
    token: string;
    /** ISO timestamp when the token expires. */
    expiresAt: string;
}
/** Promo-code flavour on an applied subscriber promo. Mirrors the wire
 *  `PromoCodeKind` (`percent_off` | `amount_off` | `free_months`); kept as an
 *  open union so a producer-side addition doesn't break the typed read. */
export type PromoCodeKind = "percent_off" | "amount_off" | "free_months" | (string & {});
/** An active promotional code applied to a subscriber. Mirrors core's
 *  `PortalSubscriberContext.subscriber.activePromo`. */
export interface SubscriberActivePromo {
    id: string;
    code: string;
    kind: PromoCodeKind;
    /** Discount magnitude (percent or cents, per `kind`), or null/absent. */
    amount?: number | null;
    /** How many billing periods the promo applies for. */
    durationMonths: number;
    /** ISO timestamp the promo stops applying, or null. */
    activeUntil?: string | null;
    /** ISO timestamp the promo was applied, or null. */
    appliedAt?: string | null;
}
/** A scheduled plan transition on a subscriber. Mirrors core's
 *  `PortalSubscriberContext.subscriber.scheduledTransition` — richer than
 *  {@link SubscriptionScheduledTransition} (carries the resolved plan name). */
export interface SubscriberScheduledTransition {
    compiledPlanId: string | null;
    planName: string | null;
    /** ISO timestamp the transition takes effect. */
    effectiveAt: string;
    /** Movement direction (`CANCEL` | `UPGRADE` | `DOWNGRADE` | `SIDEGRADE`),
     *  open to producer-side additions. */
    kind: string;
}
/** One pinned-plan display rule from `GET /me` (`subscriber.rules`). A
 *  rate-limit / quota allowance in the compiled-entitlement compact form:
 *  `d` = dimension index, `w` = window seconds, `c` = capacity. The usage card
 *  reads the `month`-window (`w === 2592000`) rules as the included quotas the
 *  subscriber is ACTUALLY billed under — not the latest catalog meter list,
 *  which may have drifted from the subscriber's pinned plan. */
export interface SubscriberPinnedRule {
    /** Dimension index into `displayDims`. */
    d: number;
    /** Window length in seconds (a 30-day month is 2592000). */
    w: number;
    /** Capacity (the included allowance for the window). */
    c: number;
}
/** Rich subscriber detail from `GET /me` — superset of {@link Subscriber} with
 *  the lifecycle/billing fields the account pages render. Extra Core fields ride
 *  along untyped. */
export interface SubscriberDetail {
    /** Server-resolved authority to choose a plan for the selected organization. */
    planChoiceAllowed: boolean;
    /** The subscriber's id, when the platform returns it. */
    id?: string;
    /** The subscriber's status, e.g. `"ACTIVE"`, or null when unknown. */
    status: string | null;
    /** The key of the plan the subscriber is on, or null when they have no plan. */
    planKey: string | null;
    /** The id of the exact plan version the subscriber is pinned to, or null
     *  when they have no plan. */
    compiledPlanId: string | null;
    /** True only after the selected environment's gateway has the exact active
     * subscription projection. */
    gatewayReady?: boolean;
    /** Resource limits on the subscriber's pinned plan, not the latest catalog. */
    resourceLimits?: Record<string, number>;
    /** Per-dimension meter map (`dimension → unit`) on the subscriber's PINNED
     *  compiled plan — the billing shape the subscriber is actually on. */
    dimensions?: Record<string, number>;
    /** How this subscriber's plan counts each meter; the catalog can differ. */
    meterAggregations?: Record<string, NonNullable<Meter["aggregation"]>>;
    /** The ordered list of meter dimensions the usage tab should display,
     *  authored by the pinned plan. `rules[].d` indexes into this array. */
    displayDims?: string[];
    /** Pinned-plan rate-limit / quota allowances (the source of truth for
     *  included quotas — see {@link SubscriberPinnedRule}). */
    rules?: SubscriberPinnedRule[];
    /** Billing lifecycle (e.g. ACTIVE | TRIALING | PAST_DUE | CANCELLED). */
    subscriptionLifecycle?: string | null;
    /** Trial end (ISO) — drives the trial banner countdown. */
    trialEndsAt?: string | null;
    /** True when a paid cancel is scheduled for period end ("Renew" un-schedules). */
    cancelAtPeriodEnd?: boolean | null;
    /** A scheduled plan transition (downgrades apply at period end). */
    scheduledTransition?: SubscriberScheduledTransition | null;
    /** An active promotional code applied to the subscription, when present. */
    activePromo?: SubscriberActivePromo | null;
    [k: string]: unknown;
}
/** The signed-in user's own team seat (`GET /me` `member`). */
export interface SubscriberSelf {
    /** Their `Membership.id` — the roster row's `id`, and the `memberId` of
     *  their personal keys. */
    id: string;
    /** Their `userExternalId` — the roster row's `userExternalId`, the
     *  requester of their access requests and the minter of their keys. The
     *  ONE id to compare when finding "you". */
    userExternalId: string;
}
/** Full `GET /me` context: the subscriber (null = signed-in user has no
 *  subscriber record for the selected org → onboarding) plus the
 *  eligibility-scoped plan list (NOT identical to the public catalog). */
export interface SubscriberContext {
    subscriber: SubscriberDetail | null;
    /** The signed-in user's own team seat; null when the response carries none. */
    member: SubscriberSelf | null;
    availablePlans: Plan[];
    /**
     * E1 — the subscriber's PINNED plan, resolved server-side from the
     * subscription's pinned CompiledPlan version (NOT the catalog head — a
     * pinned older version may not appear in `availablePlans` at all).
     *
     * `null` means the API resolved that there is no pinned plan.
     */
    currentPlan: Plan | null;
    /** Managed-RBAC product-role keys assigned to the CALLER within the org.
     *  Server-resolved on `GET /me` — the same row-backed
     *  source the gateway-token mint uses; the SDK never decodes tokens. */
    roles: string[];
    /** The caller's resolved permission strings (`<subject>:read|write`
     *  grammar). `["*"]` means Managed RBAC is off or the caller is an OWNER;
     *  personal-org members receive the same resolved permission sets as team-org
     *  members. Client-side gating over these is UX ONLY — the gateway's
     *  `permission` constraint is the security boundary. */
    permissions: string[];
    /** Reviewed product permissions explicitly denied by the subscriber's
     * effective roles. Present on current Core responses. */
    deniedPermissions: string[];
    /** Current product permissions that were not reviewed by the effective
     * roles and therefore inherit the safe product-evolution default of allow.
     * Platform/account permissions are never included. */
    unassignedProductPermissions: string[];
    /** Per-subscriber ComponentAccessPolicy override rows (Permissions Kernel,
     *  Wave 5) — `{componentKey, requiredPermission, gateMode}` as core emits
     *  them. Consumed by the SDK's component-policy resolver; `[]` when the
     *  subscriber has no overrides. */
    componentAccessPolicies: ComponentAccessPolicyRow[];
    /** Current legal acceptance state for this subscriber/org, when served by
     *  the API. Required on the current account payload. */
    legalConsent: LegalConsentStatus;
    raw: unknown;
}
/** One per-subscriber component-gate override row (`GET /me`
 *  `componentAccessPolicies`) — shape-matches the contracts
 *  `ComponentAccessPolicyDto`. */
export interface ComponentAccessPolicyRow {
    /** A managed component id or a `custom:<slug>` key. */
    componentKey: string;
    /** Override render-gate permission, or null → component default. */
    requiredPermission: string | null;
    /** Override deny render (`hide|disable|readOnly|denied`), or null →
     *  component default. */
    gateMode: string | null;
}
/** One org through which the user holds a subscription to this product. */
export interface SubscriptionContext {
    organizationId: string;
    /** Org display name — matches core's wire field (`name`, NOT
     *  `organizationName`; see apps/core/src/routes/portal-customer/shared.ts). */
    name?: string | null;
    isDefault?: boolean;
    /** Existing subscriber row for this business/org pair. A non-null value
     * means this workspace already owns customer state for the product. */
    subscriberId?: string | null;
    /** Authoritative active-plan entitlement for the selected environment. */
    hasEntitlement?: boolean;
    [k: string]: unknown;
}
export interface SubscriptionContextsResult {
    contexts: SubscriptionContext[];
    defaultOrganizationId: string;
    selectedOrganizationId: string | null;
}
export type TeamRole = "OWNER" | "ADMIN" | "VIEWER";
export interface TeamMember {
    id: string;
    userExternalId: string;
    role: TeamRole;
    /** Managed-RBAC product-role keys assigned to this member. */
    businessRoleKeys: string[];
    /** Assigned keys whose role row no longer exists (deleted roles leave
     *  assignments in place — resolution ignores them). Drives the portal's
     *  stale-role warning. */
    staleRoleKeys: string[];
    /** The ONE team role this member holds: `owner`, `admin`, `member` or a
     *  custom role's key (the keys `fs.team.roles.list()` returns). */
    teamRole: string;
    /** Owns the subscribing organization, so is an Owner of the team whatever
     *  `teamRole` says. */
    independentOwner?: boolean;
    createdAt?: string;
    updatedAt?: string;
    [k: string]: unknown;
}
/** PATCH /me/team/:id returns this projection, not the full roster row.
 * Refetch team.list() for email and product-role assignments. */
export type TeamMemberRoleUpdated = Pick<TeamMember, "id" | "userExternalId" | "role" | "teamRole"> & {
    createdAt: string;
    updatedAt: string;
};
/** PATCH /me/team/:id/roles returns the product-role projection. */
export type TeamMemberProductRolesUpdated = Pick<TeamMember, "id" | "userExternalId" | "role"> & {
    businessRoleKeys: string[];
    createdAt: string;
    updatedAt: string;
};
/** Team read result — `ok:false` (with `error`) drives the read-only banner. */
export interface TeamListResult {
    ok: boolean;
    members: TeamMember[];
    /** The org's assignable Managed-RBAC role list — what the
     *  per-member role multi-select offers. Empty when RBAC is unused. */
    availableRoles?: RbacRoleSummary[];
    error?: string;
}
/** A pending subscriber-team invitation (`GET|POST /me/team/invites`). */
export interface TeamInvitation {
    id: string;
    email: string;
    role: TeamRole;
    /** Managed-RBAC product roles granted on accept. */
    businessRoleKeys: string[];
    /** The team role granted on accept: `owner`, `admin`, `member` or a
     *  custom role's key. */
    teamRole: string;
    status: string;
    invitedByExternalId?: string | null;
    expiresAt: string;
    createdAt: string;
}
/** The one-time create response: the invitation plus the raw token (delivered
 *  by email; surfaced here once for the off-app / no-provider path). */
export interface TeamInvitationCreated extends TeamInvitation {
    token: string;
    emailSent: boolean;
}
/** Result of accepting an invitation. */
export interface TeamInvitationAccepted {
    membershipId: string;
    role: TeamRole;
    /** The team role the new member holds (`owner` / `admin` / `member` / a
     *  custom key). */
    teamRole: string;
    businessRoleKeys: string[];
}
/** One assignable role, as listed on `GET /me/team` (`availableRoles`). */
export interface RbacRoleSummary {
    roleKey: string;
    name: string;
}
/** Org-level Managed-RBAC settings (`GET|PUT /me/rbac/settings`). */
export interface RbacSettings {
    /** Whether role permissions are enforced for this org's user tokens. */
    enabled: boolean;
    /** Role auto-assigned to members with no explicit assignment. */
    defaultRoleKey?: string;
}
/** One configurable role (`/me/rbac/roles`), template-seeded or custom. */
export interface RbacRole {
    roleKey: string;
    name: string;
    /** Permission strings in the `<subject>:read|write` grammar, or `"*"`. */
    permissions: string[];
    /** "ACCOUNT" rows are the membership-tier enforcement source: their
     *  permissions are editable but their identity is fixed — no rename,
     *  delete, default assignment, or credential binding. Absent ⇒ "CUSTOM". */
    kind?: "CUSTOM" | "ACCOUNT";
    /** ACCOUNT rows only: the full subscriber vocabulary — the editable
     *  option set (restoring a removed verb needs the catalog, not just the
     *  row's current grants). */
    vocabulary?: string[];
    createdAt?: string;
}
/**
 * What a team role is:
 *  - `"owner"`   — every permission, always; never editable or deletable.
 *  - `"builtin"` — Admin and Member: fixed name, not deletable; their
 *                  permissions can be narrowed and restored to the defaults.
 *  - `"custom"`  — a role the team created: renamable, re-permissionable,
 *                  deletable (its members move to Member).
 */
export type TeamRoleKind = "owner" | "builtin" | "custom";
/** One team role (`GET /me/team-roles`). Team roles decide what a member can
 *  do on the team's account — billing, API keys, invites — not which product
 *  API routes they can call (that is product roles, `fs.rbac.*`). */
export interface TeamRoleDefinition {
    /** Current write version, including renames. */
    version: number;
    /** Opaque role-instance revision; echo as expectedRevision on writes. */
    revision: string;
    /** `owner`, `admin`, `member` or the custom role's key. */
    key: string;
    name: string;
    kind: TeamRoleKind;
    /** The exact `<resource>:<verb>` permissions the role grants, sorted.
     *  Owner lists the whole catalog. */
    permissions: string[];
    /** Built-in roles only: the platform defaults, for "Restore defaults". */
    defaultPermissions?: string[];
    /** Members currently holding the role. */
    memberCount: number;
}
/** One resource's section of the team permission catalog. */
export interface TeamPermissionGroup {
    /** e.g. `apikey`, `team`, `usage_limit`. */
    resource: string;
    /** Section title, e.g. "API keys". */
    title: string;
    /** Every grantable `<resource>:<verb>` of the resource, sorted. */
    permissions: string[];
}
/** The caller's team action authority and permission ceiling. */
export interface TeamRoleCaller {
    /** Owner authority (a stored Owner or an actual owner of the subscribing
     *  Farther Shore organization, even on a Member seat). Only owner tier may promote to, or change, an owner. */
    ownerTier: boolean;
    /** Organization ownership that survives changing the subscriber seat. */
    independentOwner: boolean;
    /** The exact permissions the caller may grant, sorted. */
    grantable: string[];
    /** Team actions the caller may perform, including direct grants.
     *  Action authority does not widen the grant ceiling. */
    actions: string[];
}
/** `fs.team.roles.list()` — the permission catalog, every team role (owner,
 *  admin, member, then custom roles by name), and what the caller may
 *  grant and do. */
export interface TeamRoles {
    catalog: TeamPermissionGroup[];
    roles: TeamRoleDefinition[];
    caller: TeamRoleCaller;
}
/** `fs.team.roles.create()` input. `key` defaults to the key the platform
 *  derives from `name` (lowercase, words joined by `_`). */
export interface CreateTeamRoleInput {
    name: string;
    key?: string;
    /** Exact `<resource>:<verb>` permissions from the catalog — never more than
     *  the caller holds. */
    permissions: string[];
}
/** `fs.team.roles.update()` input. Built-in roles accept `permissions` only. */
export interface UpdateTeamRoleInput {
    /** Revision observed when the editor was opened. Stale writes return 409. */
    expectedRevision: string;
    name?: string;
    permissions?: string[];
}
/** `fs.team.roles.remove()` result. */
export interface TeamRoleDeleted {
    /** The deleted role's key. */
    deleted: string;
    /** How many members held the role and now hold Member. */
    reassignedMemberCount: number;
}
/** One derived-catalog entry (`GET /me/rbac/catalog`): the permissions a
 *  product's routes make grantable, grouped by route subject. Never authored —
 *  derived from the product's accepted spec. */
export interface RbacCatalogEntry {
    subject: string;
    /** Optional display title for the subject. */
    title?: string;
    permissions: string[];
}
/** A Notion-minimal access request (`/me/access-requests`). Track T3 —
 *  approval AUTO-GRANTS the permission onto the requester's direct grants. */
export interface AccessRequest {
    id: string;
    /** User id of the member who asked. */
    requestedBy: string;
    /** Their name and email, in the list that owners and admins review. */
    requestedByName?: string;
    requestedByEmail?: string;
    /** The requested permission (unified `<subject>:<verb>` grammar). */
    permission: string;
    note?: string | null;
    /** PENDING | APPROVED | DENIED. */
    status: string;
    resolvedBy?: string | null;
    resolvedAt?: string | null;
    createdAt: string;
}
/** What the signed-in member asked for, and what they may ask for. */
export interface OwnAccessRequests {
    /** The requests they filed: open ones first, then answered ones. */
    requests: AccessRequest[];
    /** Every permission an owner or admin could grant on request. */
    permissions: string[];
}
export interface AuditLogEntry {
    id: string;
    createdAt: string;
    action: string;
    decision?: "ALLOW" | "DENY" | null;
    actorType?: string | null;
    actorUserId?: string | null;
    /** Display name of a person actor, resolved server-side; null for
     *  credentials, platform actions and people whose name is unknown. */
    actorName?: string | null;
    /** Public handle of an API-key or access-token actor — never its id. */
    actorCredential?: AuditLogActorCredential | null;
    payloadJson?: Record<string, unknown> | null;
    [k: string]: unknown;
}
export interface AuditLogPage {
    items: AuditLogEntry[];
    nextCursor: string | null;
}
/** A partial-success auto-key failure: the subscriber activated but Core could
 *  not mint the first API key. Mirrors core's `autoApiKeyError` ({@code
 *  checkout.ts}). The caller should prompt the user to create a key manually
 *  rather than silently dropping the signal. */
export interface AutoApiKeyError {
    code: string;
    message: string;
}
/** `POST /onboarding` result: paid plans hand back `checkoutUrl` (note: NOT
 *  `url` like checkout-session); free plans activate inline and may include a
 *  one-time auto-created API key (drives the auto-key banner). */
export interface OnboardingResult {
    checkoutUrl?: string | null;
    subscriber?: unknown;
    /** One-time full key secret when Core auto-creates the first key. */
    autoApiKey?: string | {
        secret?: string;
    } | null;
    /** Set when the first-key mint failed AFTER the subscriber became active —
     *  surfaced (not swallowed) so the client can tell the user. */
    autoApiKeyError?: AutoApiKeyError | null;
    /** Set when the chosen plan does not start now but at the end of the
     *  current billing period: nothing has changed yet. */
    scheduledTransition?: ScheduledPlanTransition | null;
    raw: unknown;
}
/** `POST /me/cancel` — the platform performs the cancel: free subs end
 *  immediately, paid subs are scheduled on the provider for the end of the
 *  current billing period. There is no hosted-page hand-off: the caller gets
 *  a typed result back, and `cancelsAt` is the boundary the provider
 *  answered with (null when it reported none, or for an immediate free
 *  cancel). NEVER invented client-side. */
export interface CancelSubscriptionResult {
    subscription?: unknown;
    /** ISO instant the subscription ends, or null. */
    cancelsAt: string | null;
    raw: unknown;
}
/** `POST /me/restore` — the platform performs the un-cancel: a paid sub's
 *  scheduled `cancel_at_period_end` is lifted on the provider, a free
 *  CANCELLED sub is flipped back to ACTIVE inline. Like cancel, there is no
 *  hosted-page hand-off — the caller gets the subscription back, and
 *  `cancelAtPeriodEnd` on it is what the platform read AFTER the un-cancel.
 *  A `false` here is the proof the notice should be gone. */
export interface RestoreSubscriptionResult {
    subscription?: unknown;
    /** The platform's post-restore reading. `false` is the success signal; the
     *  field is `null` only when Core's response carried no subscription state
     *  to read it from — never guessed. */
    cancelAtPeriodEnd: boolean | null;
    raw: unknown;
}
/** `POST /me/change-plan` — Core decides inline-apply vs checkout vs portal
 *  redirect; all three surfaces normalized onto one shape. */
export interface ChangePlanResult {
    subscription?: unknown;
    checkoutUrl?: string | null;
    portalRedirect?: {
        url: string;
    } | null;
    /** Set when the move takes effect at the end of the current billing
     *  period instead of now: nothing has changed yet. */
    scheduledTransition?: ScheduledPlanTransition | null;
    raw: unknown;
}
/**
 * The subscriber's full notification-preference state
 * (`GET /portal/businesses/:id/me/notification-preferences`). Email is the only
 * notifiable channel, so a preference is a single email OPT-OUT:
 *  - `master === true` suppresses EVERY category's email;
 *  - `categories[category] === true` additionally mutes a single category.
 *
 * Email is suppressed for an event iff the master opts out OR the event's
 * category opts out. Category keys are the contracts notification categories
 * (`billing`, `usage`, …) — kept as a plain string map so the SDK stays
 * contracts-free; the UI joins them to `NOTIFICATION_CATEGORY_META`.
 */
export interface NotificationPreferences {
    master: boolean;
    categories: Record<string, boolean>;
}
/** The PATCH body — a PARTIAL patch of the master and/or any categories. Only
 *  the master/categories present change; omit the rest. Send only the delta. */
export interface NotificationPreferencesPatch {
    master?: boolean;
    categories?: Record<string, boolean>;
}
/** A nanodollar amount off the wire: Core's decimal-integer STRING, or `null`
 *  when the wire value was malformed (non-integer, non-string, missing). The
 *  reader never coerces a malformed amount to `"0"` — a `null` renders as
 *  "unavailable", never as `$0`. Format non-null values with
 *  `format.formatNanos` (bigint) — never `Number()`. */
export type NanosAmount = string | null;
/** Lifecycle state of a funding allowance (balance bucket) — mirrors Core's
 *  `BucketState` (Prisma) verbatim. `AVAILABLE` is the live, spendable
 *  state; `PENDING` is not yet spendable; `RETAINED` is expired value kept
 *  only to fund usage from its original period; `EXPIRED` / `CANCELLED` are
 *  not spendable. */
export type BucketState = "PENDING" | "AVAILABLE" | "RETAINED" | "EXPIRED" | "CANCELLED";
/** One rating window's engine-exact event total, excluding cursor period CLOSE. */
export interface BillPreviewWindow {
    windowId: string;
    /** ISO timestamps. */
    windowStart: string;
    windowEnd: string;
    /** Rated charges the engine recognized in this window. */
    chargeCount: number;
    /** Nanodollars, decimal string (null = unavailable). */
    ratedNanos: NanosAmount;
}
/** A funding allowance (balance bucket) with nanodollar balances —
 *  transparent disclosure only. */
export interface BillPreviewAllowance {
    /** Bucket source kind (e.g. `included`, `prepaid`, `promo`). */
    kind: string;
    /** Bucket lifecycle state — Core's `BucketState`, verbatim. */
    state: BucketState;
    /** Spendable nanodollars, decimal strings (null = unavailable). Excludes
     *  any part held while a payment dispute is open. */
    remainingNanos: NanosAmount;
    /** Present only while a payment dispute on this top-up is open: the part
     *  held until it is decided, not spendable meanwhile. */
    heldForDisputeNanos?: NanosAmount;
    consumedNanos: NanosAmount;
    /** ISO timestamp, or null when the allowance does not expire. */
    expiresAt: string | null;
}
/** Opaque allowance display — NEVER carries a nanodollar amount: the
 *  consumption fraction in basis points. */
export type OpaqueAllowanceDisplay = {
    kind: "fraction";
    /** Consumed share of the allowance in basis points (0..10000). */
    consumedBasisPoints: number;
    /** Spendable remaining share of the allowance in basis points (0..10000). */
    remainingBasisPoints: number;
    /** Present only while a payment dispute on this top-up is open: the share
     *  held until it is decided, in basis points. */
    heldForDisputeBasisPoints?: number;
};
/** A funding allowance under opaque disclosure — kind / state / expiry plus
 *  the authored display; no amounts. */
export interface OpaqueBillPreviewAllowance {
    kind: string;
    /** Bucket lifecycle state — Core's `BucketState`, verbatim. */
    state: BucketState;
    expiresAt: string | null;
    display: OpaqueAllowanceDisplay;
}
/**
 * Served usage this cycle that `totals` does NOT account for.
 *
 * `totals.ratedNanos` includes posted event-window amounts and the pending or
 * posted cursor period CLOSE adjustment once. Metered usage that is not yet
 * priced — or can no longer be priced — is not included as priced events.
 * While either count is nonzero, the preview remains a qualified subtotal,
 * even with a CLOSE adjustment. Render this warning instead of presenting a
 * confident `$0` as final.
 *
 * `pendingEventCount` clears after processing; `unratableEventCount` will not without
 * operator action.
 */
export interface BillPreviewUsageRating {
    pendingEventCount: number;
    unratableEventCount: number;
    /** ISO instant of the oldest unaccounted event, or null when there is none. */
    oldestUnratedServedAt: string | null;
}
export interface TransparentBillPreview {
    usageUnit?: UnitBalanceUnit;
    currency: string;
    disclosure: "transparent";
    /** The plan's recurring fee, in cents. */
    recurringFeeCents: number;
    /** False on a plan funded only by top-ups: no bill, only `allowances`. */
    hasBillingPeriod: boolean;
    /** Whether this plan sells top-ups. Only a top-up can repay a debt. */
    topUpsAvailable: boolean;
    /** Per-rating-window event totals; cursor period CLOSE is included in totals. */
    windows: BillPreviewWindow[];
    invoices: {
        status: string;
        settled: boolean;
    }[];
    totals: {
        /** Window totals plus cursor period CLOSE once; decimal nanos (null = unavailable). */
        ratedNanos: NanosAmount;
        /** Posted funding, decimal nanos (null = unavailable). */
        fundedNanos: NanosAmount;
        /** Estimated unbilled usage from undisposed source residuals, decimal nanos (null = unavailable). */
        estimatedUnbilledUsageNanos: NanosAmount;
    };
    allowances: BillPreviewAllowance[];
    /** Usage that ran past the balance, decimal nanos. The next top-up pays it first. */
    outstandingDebtNanos: NanosAmount;
    /** All-zero counts mean `totals` IS the whole bill. */
    usageRating: BillPreviewUsageRating;
}
/** Opaque plans return allowance shape ONLY — nothing a subscriber could
 *  divide by a known request count to recover the per-unit rate. Amounts owed
 *  surface through the invoice, not the preview. */
export interface OpaqueBillPreview {
    usageUnit?: UnitBalanceUnit;
    currency: string;
    disclosure: "opaque";
    /** The plan's recurring fee, in cents. */
    recurringFeeCents: number;
    /** False on a plan funded only by top-ups: nothing reaches an invoice. */
    hasBillingPeriod: boolean;
    /** Whether this plan sells top-ups. Only a top-up can repay a debt. */
    topUpsAvailable: boolean;
    allowances: OpaqueBillPreviewAllowance[];
    /** Usage ran past the balance. Where top-ups exist, the next one pays it first. */
    hasOutstandingDebt: boolean;
}
export type BillPreview = TransparentBillPreview | OpaqueBillPreview;
/** The unit a balance is held in. */
export interface UnitBalanceUnit {
    /** `money:usd`, `credits:tokens`, ... */
    key: string;
    kind: "money" | "credits";
    /** The ISO 4217 code (lowercase) for money, the credit key for credits. */
    code: string;
    /** `USD` for money; the credit key, as the builder declared it, for credits. */
    displayName: string;
}
/** How current a balance is. `live` is read from the balance that admits
 *  calls; `estimate` is what has been counted so far and may not include the
 *  most recent calls yet — never present it as exact. */
export type UnitBalanceSource = "live" | "estimate";
/** One balance with its amounts (a plan that discloses pricing). */
export interface UnitBalance {
    unit: UnitBalanceUnit;
    /** What is left to spend. Negative while usage has run past the balance. */
    available: string;
    /** Everything granted or topped up so far. */
    granted: string;
    /** Everything taken back (expiry, refunds). */
    revoked: string;
    /** Everything calls have used. */
    consumed: string;
    /** True when nothing is left to spend (`available` at or below zero). */
    exhausted: boolean;
    source: UnitBalanceSource;
    /** ISO instant the balance was read at (or counted through, for an estimate). */
    asOf: string;
}
/** One balance on an opaque plan: the share used and left, never an amount. */
export interface OpaqueUnitBalance {
    unit: UnitBalanceUnit;
    display: OpaqueAllowanceDisplay;
    exhausted: boolean;
    source: UnitBalanceSource;
    asOf: string;
}
export interface TransparentUnitBalances {
    disclosure: "transparent";
    balances: UnitBalance[];
}
export interface OpaqueUnitBalances {
    disclosure: "opaque";
    balances: OpaqueUnitBalance[];
}
/** The signed-in subscriber's balances. An empty list means the account holds
 *  no usage-unit balance (or has no subscription). */
export type UnitBalances = TransparentUnitBalances | OpaqueUnitBalances;
/** The public handle of the credential behind an audit-log row: an API key's
 *  name and `keyPrefix` (as the keys panel shows it), or an access token's last
 *  four characters. Never a database id. */
export type AuditLogActorCredential = {
    kind: "api_key";
    name: string | null;
    keyPrefix: string;
} | {
    kind: "maker_token";
    lastFour: string | null;
};
export {};
