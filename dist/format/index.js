// `format` — the pure catalog display helpers (billing-shape labels,
// recurring price / quota formatting, status chips), grouped under one
// namespace so the root barrel isn't flooded with bare function names. This is
// a THIN BARREL: implementations live in ./catalog-display.js and stay there —
// internal importers (components/resources/hooks) use that display-only module.
// Types (Plan, UsageUnit, …) are NOT re-exported here — they stay flat at the
// root (`format.SomeType` is awkward for type annotations).
//
// There is NO money math here beyond formatting: published rates are rendered
// verbatim, and a subscriber's usage money comes only from the bill preview
// (`formatNanos` formats its decimal-string nanodollar amounts).
export { 
// The ONE billing-shape label every surface reads (from the components).
describePlanBilling, 
// The auto-enrol target: the business's free floor plan.
selectAutoEnrollPlan, formatPlanPrice, 
// Plan-card headline: price + period ("priced per the catalog" for
// fee-less usage-billed plans).
planPriceHeadline, formatPlanPriceDetail, describePlanSummary, sortPlansForDisplay, filterSelectablePlans, 
// Structured exact-price presenter (headline/cadence/free/trial).
presentPlanPrice, formatCents, 
// Bill-preview nanodollar formatter (bigint — never Number()).
formatNanos, 
// i18n date formatter — locale-aware; the money formatters above take an
// optional { currency, locale }.
formatDate, entitlementBullets, labelResourceLimitKey, synthesizePlanFeatures, synthesizePlanFeaturesLean, quotaLines, quotaForDimension, computeProgressBar, buildRateLimits, formatRateLimitText, isTokenBusiness, buildPrimaryUsage, buildDimensionBreakdown, buildMeterUsageRows, 
// The catalog's meters, counted as the subscriber's own plan version counts them.
metersAsPinned, 
// Render usage rows from the subscriber's PINNED displayDims/rules (their
// actual billing shape) instead of the latest catalog meter list.
buildPinnedMeterUsageRows, 
// Subscription status / trial / payment-health derivations.
subscriptionStatusChip, trialDaysRemaining, paymentHealth, 
// Unit pluralization + the usage card's period line (a start === end window
// degrades to "Since …" rather than a zero-length range).
pluralizeUnit, unitSuffix, usagePeriodLabel, buildResourceLimitRows, formatPlanLimitWindow, describePlanLimit, 
// PUBLIC catalog terms — the builder's PUBLISHED price list as it appears on
// a plan card. These render rates, included value and top-up packs; they
// never derive a bill. A subscriber's rated usage, balance draw-down and
// projected total stay exclusive to Core's disclosure-gated bill preview.
catalogPricingLines, formatCatalogRate, formatCatalogRule, formatPricingFamily, formatFamilyTiming, formatIncludedFunding, formatTopUpOffer, formatUsageAmount, formatUsageNanos, planUsageUnit, usageUnitLabel, 
// What is left of purchased balance per the bill preview (null = cannot say,
// never "$0").
prepaidBalanceNanos, catalogRuleQualifier, singularizeMeasure, } from "./catalog-display.js";
export { 
// Which endpoint a plan move must use (checkout vs change-plan), and the
// subscriber-facing copy for a failure. The ONE place that decision lives so
// the SDK components and the template agree.
planRequiresCheckoutActivation, resolvePlanTransitionRoute, isCheckoutOnlyTransitionError, describePlanChangeError, logPlanChangeError, } from "./plan-transition.js";
export { 
// Usage row TITLES — humanizing a builder measure key, and the secondary
// breakdown line the unpublished measures roll up into.
humanizeMeasureKey, formatMeasureBreakdown, 
// P-FAR-58: a meter's label by its CURRENT name over its stable identity.
meterLabel, } from "./usage-labels.js";
export { getScheduledTransitionCopy, getSubscriberPromoCopy, getSubscriberStatusPresentation, humanizeSubscriberStatus, } from "./subscriber-lifecycle.js";
export { 
// Usage-unit balances (`fs.billing.getBalances()`): an exact amount in its
// unit (money in its currency, credits labelled with the credit key), and an
// opaque plan's share as a percentage.
formatUnitBalance, formatBalanceShare, isNegativeBalance, absoluteBalance, } from "./unit-balance.js";
