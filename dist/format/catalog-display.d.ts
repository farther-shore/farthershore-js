import type { BillPreview, Meter, Plan, PlanFunding, PlanLimit, PricingAmount, PricingFamily, PricingRule, SubscriberDetail, SubscriberPinnedRule, UsageBillingBasis, UsageUnit } from "../types.js";
/**
 * The plan a new account should land on automatically, or `null` when the
 * business offers no free floor.
 *
 * The floor is not an option among options: new accounts are auto-enrolled on
 * it, and a cancelled paid plan falls back to it at the end of the period.
 * `null` is a normal outcome, not a failure: when every plan is paid there is
 * no floor, so the subscriber must choose one and pay. Callers must treat
 * `null` as "show the plan picker".
 */
export declare function selectAutoEnrollPlan(plans: readonly Plan[]): Plan | null;
/** Presentation facts for a plan's billing shape — the ONE label map every
 *  surface (SDK `<PlansTable>`, portal `/pricing`, dashboard plan list) reads,
 *  so a plan never shows two different labels across screens. */
export interface PlanBillingDescription {
    /** Short human label for a badge / chip ("Subscription + usage"). */
    label: string;
    /** True when the plan charges for usage — money for that usage surfaces
     *  ONLY through the published rates, the bill preview and the invoice. */
    billsUsage: boolean;
}
/**
 * Describe a plan's billing shape from its components: "Free", "Subscription",
 * "Usage-based", "Subscription + usage" or "Pay as you go". Presentation only.
 */
export declare function describePlanBilling(plan: Plan): PlanBillingDescription;
/** Structured price presentation for a plan — the single source of truth for
 *  how every surface headlines a plan's price. See {@link presentPlanPrice}. */
export interface PlanPricePresentation {
    /** Headline string: the exact recurring fee ("$19.99") when the plan
     *  carries one, else the billing label ("Free", "Usage-based", …).
     *  NEVER rounds dollars — a $19.99 plan presents "$19.99", not "$19". */
    headline: string;
    /** Billing-cadence suffix for a fee-bearing plan: "/mo" | "/yr", from the
     *  plan's real `billingInterval` (absent-on-wire defaults to month).
     *  Omitted when there is no recurring fee. */
    cadenceSuffix?: "/mo" | "/yr";
    /** "N-day free trial" (" with free usage" when the trial leaves usage
     *  uncapped on a plan that charges for it),
     *  when the plan defers its fee with a trial. */
    trialNote?: string;
}
/**
 * Present a plan's price EXACTLY. Fixes the classic lies:
 *   - `$1999/yr` presents `"$19.99" + "/yr"` — exact cents, real cadence
 *     (never `.toFixed(0)`-rounded to "$19", never a hardcoded "/mo").
 *   - A usage-priced plan with no fee presents "Usage-based", NOT "Free"/"$0".
 * Pass `{ currency, locale }` to localize; defaults to the plan's own
 * `currency` (USD when the wire omitted it) and en-US.
 */
export declare function presentPlanPrice(plan: Plan, opts?: MoneyFormatOptions): PlanPricePresentation;
/** Render-ready headline price for a plan card: `{ price, period }`.
 *   - free plan          → `{ "$0", "forever" }`
 *   - no recurring fee   → `{ <billing label>, "" }` (e.g. "Usage-based")
 *   - otherwise          → `{ "$N[.NN]", "/mo" | "/yr" }` (exact cents + the
 *     plan's REAL billing cadence — built on {@link presentPlanPrice}). */
export declare function formatPlanPrice(plan: Plan): {
    price: string;
    period: string;
};
/** Headline price + period for a plan card: the exact recurring fee + real
 *  cadence, with a fee-less usage-priced plan carrying "priced per the
 *  catalog" in place of a cadence. */
export declare function planPriceHeadline(plan: Plan): {
    price: string;
    period: string;
};
/** Price detail next to the plan name; null when it would echo the name. */
export declare function formatPlanPriceDetail(plan: Plan): string | null;
/** Plan summary line from the billing shape + recurring fee. */
export declare function describePlanSummary(plan: Plan): string;
/** Sort plans for display: the free floor first, then fee ascending, with
 *  fee-less usage-priced plans last. */
export declare function sortPlansForDisplay(plans: Plan[]): Plan[];
/**
 * The plans a subscriber may SELECT alongside `currentPlan`, sorted for
 * display.
 *
 * Every plan is selectable EXCEPT the one the subscriber is already on. Core
 * performs paid→cheaper and paid→floor as an END-OF-PERIOD transition, so
 * cheaper plans and the floor are honest choices for a paying subscriber. The
 * single exception is the free floor for a subscriber already on it —
 * offering the floor they are standing on is a choice already made.
 *
 * Do not infer price direction from a zero recurring fee: usage-priced plans
 * have none. The CTA copy for each remaining plan must state the direction and
 * its timing — see `format/plan-transition`'s `planChangeCtaLabel` /
 * `planChangeTimingNote`.
 */
export declare function filterSelectablePlans(plans: Plan[], currentPlan: Plan | null | undefined): Plan[];
/** Optional money-formatting locale options. Defaults: USD, en-US. */
export interface MoneyFormatOptions {
    /** ISO 4217 currency code (e.g. "EUR", "GBP"). Default "USD". */
    currency?: string;
    /** BCP-47 locale (e.g. "de-DE"). Default "en-US". */
    locale?: string;
}
/** Format an integer-cents value as "$X" (or "$X.YY" when fractional). Pass
 *  `{ currency, locale }` to localize (default USD/en-US). */
export declare function formatCents(cents: number, opts?: MoneyFormatOptions): string;
/**
 * Format a nanodollar amount (the bill preview's decimal-string wire form, or
 * a bigint) as a currency string — bigint arithmetic end to end, so a total
 * beyond 2^53 nanos never loses precision and NO amount is ever parsed to a
 * float. Sub-cent amounts keep up to 6 fraction digits ("$0.000125"); cent
 * and whole amounts show 2 / 0 ("$12.34", "$50"). Rounds half-up at the last
 * kept digit. Malformed input (not an optionally-signed integer string) → "".
 * Pass `{ currency, locale }` to localize (default USD/en-US).
 */
export declare function formatNanos(nanos: string | bigint, opts?: MoneyFormatOptions): string;
/** Optional date-formatting options. Defaults: en-US, medium date style. */
export interface DateFormatOptions {
    /** BCP-47 locale. Default "en-US". */
    locale?: string;
    /** `Intl.DateTimeFormat` date style. Default "medium". */
    dateStyle?: "full" | "long" | "medium" | "short";
    /** `Intl.DateTimeFormat` time style. Omitted by default (date only). */
    timeStyle?: "full" | "long" | "medium" | "short";
}
/**
 * Locale-aware date formatter for the pervasive SDK timestamps (trial / period
 * end, audit entries, scheduled transitions). Accepts an ISO string, a `Date`,
 * or epoch ms. Returns "" for a null/undefined/unparseable value so callers can
 * inline it without a guard. Default: en-US, medium style, date only.
 */
export declare function formatDate(value: string | number | Date | null | undefined, opts?: DateFormatOptions): string;
/** Public alias: humanize a builder-defined resource key into a UI
 *  label ("api_keys" → "API keys"). The single source every surface uses to
 *  label a resource key (the resource-limit-usage card, plan cards). */
export declare function labelResourceLimitKey(key: string): string;
/**
 * Render-ready entitlement bullets from a plan's typed entitlement maps:
 * numeric enforced limits as "Up to N …" and true boolean limits as labels.
 * `false` / 0 entries are omitted. Shared by every plan-card bullet
 * synthesizer (SDK + template) so all surfaces agree.
 */
export declare function entitlementBullets(resourceLimits: Record<string, number> | null | undefined): string[];
/**
 * Synthesize a short feature-bullet list for a plan card. Uses the builder's
 * `planDetails` verbatim when present, else derives from the plan's monthly
 * quotas + billing shape. Typed
 * entitlement resource limits append in both paths.
 */
export declare function synthesizePlanFeatures(plan: Plan): string[];
/**
 * Synthesize a short feature list for white-label public surfaces. This differs
 * from {@link synthesizePlanFeatures}: it uses only builder-authored or
 * plan-derived facts and deliberately does not invent "Full API access" or
 * support-tier promises a product may not actually offer.
 */
export declare function synthesizePlanFeaturesLean(plan: Plan): string[];
/**
 * Pluralize a meter's unit noun for `count`. Meter units are builder-authored
 * singular nouns ("page", "request"), so a fixed quota rendered "1,000 page
 * included" reads as a typo. Naive English: append "s" unless the unit already
 * looks plural or uncountable, and leave anything non-alphabetic (symbols,
 * abbreviations like "GB" or "req/s") untouched.
 */
export declare function pluralizeUnit(unit: string, count: number): string;
/**
 * The " {unit}" suffix for a quantity, pluralized — "" when there is no unit.
 * Shared by every "used / quota included" line so the SDK card and the
 * template's meter rows read identically.
 */
export declare function unitSuffix(unit: string | null | undefined, count: number): string;
/**
 * The usage card's period line. A window whose start and end render as the SAME
 * date is not a period — core emitted a degenerate window (a free plan whose
 * allowance is a 30-day NAMED window has no billing period of its own), and
 * "Period Sep 14, 2026 – Sep 14, 2026" told the subscriber nothing true. Fall
 * back to the open-ended "Since …" rather than print a zero-length range.
 * Returns null when there is nothing to say.
 */
export declare function usagePeriodLabel(periodStart: string | null | undefined, periodEnd: string | null | undefined): string | null;
/** Month-window quota lines for public plan cards ("{capacity} {dimension}/mo"). */
export declare function quotaLines(plan: Plan): {
    key: string;
    text: string;
}[];
/** Monthly included quota for a dimension on a plan, or null when none — the
 *  plan's month-window limit rule for that dimension. (Plans carry no meter
 *  money, so there is no other source of an included allowance here; funded
 *  allowances come from the bill preview.) */
export declare function quotaForDimension(plan: Plan | null, dimension: string): number | null;
/** Progress-bar percentage + a coarse status color name for `used / total`. */
export declare function computeProgressBar(used: number, total: number): {
    pct: number;
    status: "ok" | "warning" | "error";
};
export type MeterUsageRow = {
    key: string;
    label: string;
    used: number;
    quota: number | null;
    unit?: string;
    /** True when the row is a MEASURE the product meters but does NOT publish in
     *  its served meter catalog (`ocr_pages`, `pages`) rather than a first-class
     *  meter. Such a row is a breakdown of the metered total, not a peer of it —
     *  the usage surfaces render it as a secondary line under the meter rows
     *  instead of as another top-level row. */
    secondary?: boolean;
};
export interface UsageDisplay {
    label: string;
    value: string;
    progress: {
        used: number;
        total: number;
    } | null;
    breakdown: string | null;
    detail: string;
}
export type RateLimitLine = {
    text: string;
};
export declare function isTokenBusiness(meters: Meter[]): boolean;
export declare function buildDimensionBreakdown(summary: Record<string, number>, meters: Meter[]): string | null;
export declare function buildPrimaryUsage(plan: Plan | null, summary: Record<string, number>, meters: Meter[], billingBasis?: UsageBillingBasis): UsageDisplay;
export declare function buildRateLimits(plan: Plan | null, meters: Meter[]): RateLimitLine[];
export declare function formatRateLimitText(plan: Plan | null, meters: Meter[]): string | null;
/**
 * Combine a plan's monthly quotas with a usage summary into render-ready rows —
 * one per meter that has a quota OR non-zero usage. Sorted: quota'd meters
 * first (by label), then no-quota meters by usage descending. Mirrors the SSR
 * portal's `buildAllMeterUsage`.
 *
 * `meters` is the product-level meter catalog (for labels/units); when empty,
 * the summary keys are used directly.
 */
export declare function buildMeterUsageRows(plan: Plan | null, summary: Record<string, number>, meters: Meter[], billingBasis?: UsageBillingBasis): MeterUsageRow[];
/**
 * The catalog's meters, counted as the subscriber's pinned plan counts them. A
 * meter the pinned plan reads as `LATEST` stays known after the catalog drops
 * it, so a sum of its readings is never shown as usage.
 */
export declare function metersAsPinned(meters: readonly Meter[], subscriber: Pick<SubscriberDetail, "meterAggregations"> | null): Meter[];
/** The pinned-plan display surface from `GET /me` — the dimensions the
 *  subscriber's ACTUAL plan declares and its month-window quota rules. */
export interface PinnedUsageDisplay {
    /** Ordered dimension names the pinned plan displays. `rules[].d` indexes in. */
    displayDims?: string[] | null;
    /** Pinned rate-limit / quota allowances (month-window rows are the quotas). */
    rules?: SubscriberPinnedRule[] | null;
}
/**
 * Build usage rows from the subscriber's PINNED plan (`GET /me`'s
 * `displayDims` + `rules`), not the latest catalog meter list.
 *
 * Why: {@link buildMeterUsageRows} reads quotas from `plan.limits` on whichever
 * catalog `Plan` the card resolves — that's the LATEST product version, which
 * can have drifted from the shape the subscriber is actually billed under. The
 * pinned `displayDims`/`rules` are the entitlement the subscriber is on, so the
 * "used / N included" figures match their real billing.
 *
 * Each month-window rule (`w === MONTH_WINDOW_SECONDS`) contributes the included
 * quota for `displayDims[rule.d]`. A dimension with no month rule still renders
 * (quota null) when it has non-zero usage. `meters` supplies labels/units; when
 * absent the dimension key is used directly. The weighted-meter `requests` →
 * "Usage" relabel matches buildMeterUsageRows.
 */
export declare function buildPinnedMeterUsageRows(pinned: PinnedUsageDisplay | null | undefined, summary: Record<string, number>, meters: Meter[], billingBasis?: UsageBillingBasis): MeterUsageRow[];
/** Visual tone for a status chip. Maps onto the `fs-tag--*` modifier set. */
export type StatusChipTone = "success" | "info" | "warning" | "danger" | "muted";
export interface StatusChip {
    /** Sentence-case label (e.g. "Active", "Past due", "Cancels soon"). */
    label: string;
    tone: StatusChipTone;
}
/**
 * Render-ready status chip (label + tone) for a subscription — the single
 * source the BillingSummary card and any W10 status pill share so every surface
 * labels/colors a subscription identically. A pending `cancelAtPeriodEnd`
 * overrides the lifecycle tone with a "Cancels soon" warning.
 */
export declare function subscriptionStatusChip(sub: {
    status: string;
    cancelAtPeriodEnd?: boolean | null;
}): StatusChip;
/** Whole calendar days remaining until `trialEndsAt` (rounded UP), or null when
 *  there's no future trial end. Pure — pass a `now` for deterministic tests. */
export declare function trialDaysRemaining(sub: {
    trialEndsAt?: string | null;
}, now?: number): number | null;
/** Human label for a {@link PlanLimit}'s window — a named window verbatim
 *  ("month", "minute"), a custom window mapped to second/minute/hour when it's a
 *  round multiple, else `Ns`. Pure (the rate-limit display helper for W10). */
export declare function formatPlanLimitWindow(window: PlanLimit["window"]): string;
/** One-line "capacity dimension / window" for a {@link PlanLimit} (e.g.
 *  "600 requests / minute") — the rate-limit row display for W10. */
/** `limit.dimension` is a meter IDENTITY; pass the product `meters` catalog
 *  to name it by its current name (a renamed meter never reads by its old
 *  name or identity). Without a catalog the raw dimension is shown. */
export declare function describePlanLimit(limit: PlanLimit, meters?: Meter[]): string;
/** Derived payment-health state for a subscription. */
/**
 * `blocked` is the one that gates access: the subscriber's plan declared no
 * dunning grace (or the grace ran out), so the edge is refusing every call.
 * `past_due` means a payment failed but a declared grace window is still
 * serving them — degraded, not cut off. The distinction decides whether the
 * host app is usable at all, so it is a separate state rather than a tone.
 */
export type PaymentHealthState = "ok" | "past_due" | "incomplete" | "blocked" | "cancelled";
export interface PaymentHealth {
    state: PaymentHealthState;
    /** A suggested call-to-action when the subscription needs attention, or null
     *  when healthy. Plain copy — the component decides how to render it. */
    cta: string | null;
}
/**
 * Derive a coarse payment-health state + a remediation CTA from the
 * subscription's `paymentHealth` / `status`. `past_due` and `incomplete` both
 * point the subscriber at the billing portal to fix a payment; `ok` carries no
 * CTA. `<PaymentRequiredGate>` (mounted by the Root) renders this.
 */
export declare function paymentHealth(sub: {
    status?: string | null;
    paymentHealth?: string | null;
}): PaymentHealth;
export type ResourceLimitUsage = Record<string, number>;
export type ResourceLimitRow = {
    key: string;
    label: string;
    limit: number;
    used: number | null;
    warning: "approaching" | "exhausted" | null;
};
export declare function buildResourceLimitRows(plan: Pick<Plan, "resourceLimits">, usage: ResourceLimitUsage): ResourceLimitRow[];
/** The display noun for a usage unit: "AI credits" for `ai_credits`
 *  ("AI credit" when `count` is 1). USD has no noun; callers format it as
 *  currency. */
export declare function usageUnitLabel(unit: UsageUnit, count?: number): string;
/**
 * Format an exact usage-unit amount as authored — "$25", "$0.003",
 * "1,000 AI credits". Never parses the amount: the string is grouped and
 * printed digit for digit, so a large or sub-cent value is never rounded.
 */
export declare function formatUsageAmount(amount: string, unit: UsageUnit, opts?: MoneyFormatOptions): string;
/**
 * Render one catalog rate as a price per unit of its measure — "$0.004/page",
 * "0.5 AI credits/page", or "$0.60 per million tokens" when the per-unit rate
 * is too small to read.
 *
 * A rate below 0.0001 per unit renders per million: "$0.0000006/token" is a
 * string no buyer can compare at a glance, and per-million is how that kind of
 * pricing is quoted everywhere. The threshold reads the RATE, not the measure
 * name, so any business metering something tiny gets the readable form without
 * the SDK needing to know what a token is.
 *
 * `amount.rounded` means the exact rational did not terminate in decimal, so
 * the figure is a truncation and is marked "~" rather than quoted as the price.
 * `unit` is the plan's usage unit (`pricingDisplay.usageUnit`); USD by default.
 */
export declare function formatCatalogRate(amount: PricingAmount, measurementKey: string, opts?: MoneyFormatOptions & {
    unit?: UsageUnit;
}): string;
/**
 * The singular unit noun for a measure key. The commerce manifest carries NO
 * per-measure display name (`measures` is `{ key }` under a strict schema), so
 * the key IS the label — `digital_pages` reads as "digital page". Naive inverse
 * of {@link pluralizeUnit}; a measure keyed oddly comes back verbatim rather
 * than mangled by a guess.
 */
export declare function singularizeMeasure(measurementKey: string): string;
/** The qualifier that distinguishes one catalog rule from its siblings — the
 *  dimension values it applies at, or its catalog-item namespace. "" when the
 *  rule needs no qualifier. */
export declare function catalogRuleQualifier(rule: PricingRule): string;
/** One catalog rule as a card line: "$0.004/page (digital)", or the tier ladder
 *  "$0.004/page up to 15,000, then $0.003/page". */
export declare function formatCatalogRule(rule: PricingRule, opts?: MoneyFormatOptions & {
    unit?: UsageUnit;
}): string;
/** The "Includes …" line for a plan's included grants, or null when it has
 *  none. "Includes $10 of usage each billing period · 500 AI credits once". */
export declare function formatIncludedFunding(funding: PlanFunding, opts?: MoneyFormatOptions): string | null;
/** One top-up pack as a buyer reads it. A dollar pack grants exactly its
 *  price, so it reads "$10 of usage" rather than repeating the amount; a
 *  pack in another unit names both sides: "$10 for 500 AI credits". */
export declare function formatTopUpOffer(topUp: PlanFunding["topUps"][number], opts?: MoneyFormatOptions): string;
/** When a family's paid usage is charged, in a buyer's words. */
export declare function formatFamilyTiming(timing: PricingFamily["timing"]): string | null;
/** One pricing family's rate line: its catalog rates, or "Included at no
 *  charge". */
export declare function formatPricingFamily(family: PricingFamily, opts?: MoneyFormatOptions & {
    unit?: UsageUnit;
}): string;
/**
 * Remaining PREPAID balance in the bill preview, as nanodollars — or null when
 * there is none to report.
 *
 * Null is returned for an OPAQUE preview (which deliberately carries no
 * amounts) and for a malformed / absent `remainingNanos`. It is never coerced
 * to "0": "we cannot tell you your balance" and "your balance is zero" are
 * different statements, and only one of them should make a subscriber top up.
 * Sums every spendable purchased bucket — a subscriber who topped up twice has
 * two, and showing only the first would understate the balance.
 */
export declare function prepaidBalanceNanos(preview: BillPreview | null | undefined): string | null;
/**
 * The unit a plan's usage is denominated in, from its published terms: the
 * rate card's unit, else the unit its funding grants. `null` when the plan
 * publishes neither (an opaque plan with no funding).
 */
export declare function planUsageUnit(plan: Plan): UsageUnit | null;
/**
 * Format a bill-preview nano-unit balance in the plan's usage unit: currency
 * for USD ({@link formatNanos}), an exact credit count otherwise. Bigint and
 * string arithmetic only — never a float. "" for malformed input.
 */
export declare function formatUsageNanos(nanos: string | bigint, unit: UsageUnit, opts?: MoneyFormatOptions): string;
/**
 * The published-terms lines a plan card renders, in reading order: what's
 * included, what usage costs (one line per pricing family), when it is
 * charged, and the top-up packs on offer.
 *
 * EMPTY when the plan publishes no terms — the caller falls back to "Usage
 * priced per the catalog" and a docs pointer, which is the honest rendering
 * for a plan whose builder declared opaque disclosure. An empty array is never
 * "this plan is free".
 */
export declare function catalogPricingLines(plan: Plan): string[];
/** Purchase terms shown before a customer chooses a plan. */
export declare function planPurchaseNotices(plan: Plan): string[];
/** The notices a plan or subscription action can require. */
export type RequiredNoticeKind = "purchase" | "cancellation";
/** Each required notice's text for one plan. An empty list means the plan
 *  needs no such notice (a free plan has no purchase terms). */
export interface PlanRequiredNotices {
    /** Renewal, trial and tax terms shown before a purchase starts. */
    readonly purchase: readonly string[];
}
/** Every required notice for `plan`, as text. */
export declare function planRequiredNotices(plan: Plan): PlanRequiredNotices;
/** What cancelling does, shown before the customer confirms. */
export declare function cancellationNotice(subscription: {
    hasBillingPeriod?: boolean;
}): string;
/**
 * Per action, the notices it requires — read from a flow's action list
 * (`requires` on each descriptor). An action that requires none maps to `[]`.
 */
export declare function actionRequiredNotices<A extends string>(actions: Readonly<Record<A, {
    readonly label: string;
    readonly requires?: readonly string[];
}>>): Record<A, readonly string[]>;
