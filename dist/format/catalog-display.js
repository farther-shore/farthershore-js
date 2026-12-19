// Pure catalog display helpers — STRUCTURAL presentation over the SDK's
// `Plan` / `Subscription` types: plan labels derived from the billing
// components (floor / canCharge / billsUsage / fee), the recurring price
// (exact cents + real cadence), quota / rate-limit rows from limit rules,
// feature bullets from builder `planDetails`, and subscription status /
// payment-health chips. All pure functions — safe to call from render paths.
//
// NO BILL MATH LIVES HERE. Nothing in this module derives a projected bill,
// an allowance draw-down or "First N free". Usage money comes ONLY from Core's
// bill preview (`fs.billing.getBillPreview()` / `useBillPreview()`), computed
// by the same engine that invoices; {@link formatNanos} formats those
// decimal-string nanodollar amounts with bigint arithmetic. The PUBLISHED
// price list (`plan.pricingDisplay`, `plan.funding`) is rendered verbatim at
// the end of this module, never multiplied.
import { humanizeMeasureKey, meterLabel } from "./usage-labels.js";
/** Window length (seconds) of a 30-day month — the compiled-entitlement quota
 *  window the usage card renders included allowances from. */
const MONTH_WINDOW_SECONDS = 2592000;
/** The named-window name for a limit rule, or null for custom windows. */
function windowName(limit) {
    return limit.window.type === "named" ? limit.window.name : null;
}
// ── Plan billing shape ───────────────────────────────────────────────────────
// Everything a card decides comes from the plan's billing components as Core
// projected them (`floor`, `canCharge`, `billsUsage`, the recurring fee). No
// label here ever changes what the plan bills — they are presentation only.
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
export function selectAutoEnrollPlan(plans) {
    const floors = plans.filter((plan) => plan.floor);
    // Uniqueness is a compile-time guarantee; >1 means data that predates it.
    // Enrolling nobody beats silently picking one.
    return floors.length === 1 ? (floors[0] ?? null) : null;
}
/** Whether the plan carries a recurring fee — the one fee predicate every
 *  billing label and ordering below reads. A plan without one is NOT free:
 *  free-ness is `!plan.canCharge`. */
function hasRecurringFee(plan) {
    return plan.recurringFeeCents > 0;
}
/**
 * Describe a plan's billing shape from its components: "Free", "Subscription",
 * "Usage-based", "Subscription + usage" or "Pay as you go". Presentation only.
 */
export function describePlanBilling(plan) {
    const fee = hasRecurringFee(plan);
    const usage = plan.billsUsage;
    const label = !plan.canCharge
        ? "Free"
        : fee && usage
            ? "Subscription + usage"
            : fee
                ? "Subscription"
                : usage
                    ? "Usage-based"
                    : "Pay as you go";
    return { label, billsUsage: usage };
}
/**
 * Present a plan's price EXACTLY. Fixes the classic lies:
 *   - `$1999/yr` presents `"$19.99" + "/yr"` — exact cents, real cadence
 *     (never `.toFixed(0)`-rounded to "$19", never a hardcoded "/mo").
 *   - A usage-priced plan with no fee presents "Usage-based", NOT "Free"/"$0".
 * Pass `{ currency, locale }` to localize; defaults to the plan's own
 * `currency` (USD when the wire omitted it) and en-US.
 */
export function presentPlanPrice(plan, opts) {
    const money = {
        currency: opts?.currency ?? plan.currency ?? DEFAULT_CURRENCY,
        ...(opts?.locale ? { locale: opts.locale } : {}),
    };
    const suffix = plan.billingInterval === "year" ? "/yr" : "/mo";
    // A trial defers the recurring fee; with no fee there is nothing to defer.
    const trialNote = plan.trialDays > 0 && plan.recurringFeeCents > 0
        ? `${plan.trialDays}-day free trial${plan.billsUsage && plan.trialUsage === "unlimited" ? " with free usage" : ""}`
        : undefined;
    const common = trialNote ? { trialNote } : {};
    if (plan.recurringFeeCents > 0) {
        return {
            headline: formatCents(plan.recurringFeeCents, money),
            cadenceSuffix: suffix,
            ...common,
        };
    }
    return { headline: describePlanBilling(plan).label, ...common };
}
/** Render-ready headline price for a plan card: `{ price, period }`.
 *   - free plan          → `{ "$0", "forever" }`
 *   - no recurring fee   → `{ <billing label>, "" }` (e.g. "Usage-based")
 *   - otherwise          → `{ "$N[.NN]", "/mo" | "/yr" }` (exact cents + the
 *     plan's REAL billing cadence — built on {@link presentPlanPrice}). */
export function formatPlanPrice(plan) {
    if (!plan.canCharge)
        return { price: "$0", period: "forever" };
    const p = presentPlanPrice(plan);
    return { price: p.headline, period: p.cadenceSuffix ?? "" };
}
/** Headline price + period for a plan card: the exact recurring fee + real
 *  cadence, with a fee-less usage-priced plan carrying "priced per the
 *  catalog" in place of a cadence. */
export function planPriceHeadline(plan) {
    const { price, period } = formatPlanPrice(plan);
    if (period === "" && plan.billsUsage) {
        return { price, period: "priced per the catalog" };
    }
    return { price, period };
}
/** "Free" | "Usage-based" | "$N[.NN]/mo" | "$N[.NN]/yr" — exact cents + real cadence. */
function formatPlanPriceLine(plan) {
    const p = presentPlanPrice(plan);
    return `${p.headline}${p.cadenceSuffix ?? ""}`;
}
/** Price detail next to the plan name; null when it would echo the name. */
export function formatPlanPriceDetail(plan) {
    const price = formatPlanPriceLine(plan);
    return price.trim().toLocaleLowerCase() ===
        plan.name.trim().toLocaleLowerCase()
        ? null
        : price;
}
/** Plan summary line from the billing shape + recurring fee. */
export function describePlanSummary(plan) {
    if (plan.recurringFeeCents > 0) {
        const cadence = plan.billingInterval === "year" ? "year" : "month";
        return `Plan: ${formatCents(plan.recurringFeeCents, { currency: plan.currency })}/${cadence}`;
    }
    if (plan.billsUsage)
        return "Pay-as-you-go";
    return describePlanBilling(plan).label;
}
/** Sort plans for display: the free floor first, then fee ascending, with
 *  fee-less usage-priced plans last. */
export function sortPlansForDisplay(plans) {
    const usageOnly = (p) => !hasRecurringFee(p) && p.billsUsage;
    return [...plans].sort((a, b) => {
        if (a.floor !== b.floor)
            return a.floor ? -1 : 1;
        if (usageOnly(a) !== usageOnly(b))
            return usageOnly(a) ? 1 : -1;
        return a.recurringFeeCents - b.recurringFeeCents;
    });
}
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
export function filterSelectablePlans(plans, currentPlan) {
    if (!currentPlan)
        return sortPlansForDisplay(plans);
    return sortPlansForDisplay(plans.filter((p) => {
        if (p.id === currentPlan.id)
            return false;
        if (p.floor)
            return !currentPlan.floor;
        return true;
    }));
}
const DEFAULT_CURRENCY = "USD";
const DEFAULT_LOCALE = "en-US";
/** Currency-format a dollar amount with up to `maxFractionDigits` precision,
 *  trimming a whole amount to no fraction digits (so "$50", not "$50.00"). */
function formatCurrency(dollars, maxFractionDigits, opts) {
    const currency = opts?.currency ?? DEFAULT_CURRENCY;
    const locale = opts?.locale ?? DEFAULT_LOCALE;
    // A whole amount shows no fraction digits; a fractional one keeps the needed
    // precision (Intl trims trailing zeros up to maxFractionDigits on its own).
    const minimumFractionDigits = Number.isInteger(dollars) ? 0 : 2;
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits,
        maximumFractionDigits: Math.max(maxFractionDigits, minimumFractionDigits),
    }).format(dollars);
}
/** Format an integer-cents value as "$X" (or "$X.YY" when fractional). Pass
 *  `{ currency, locale }` to localize (default USD/en-US). */
export function formatCents(cents, opts) {
    return formatCurrency(cents / 100, 2, opts);
}
/** Nanodollars per whole currency unit (1 dollar = 1e9 nanodollars). */
const NANOS_PER_UNIT = 1000000000n;
/**
 * Format a nanodollar amount (the bill preview's decimal-string wire form, or
 * a bigint) as a currency string — bigint arithmetic end to end, so a total
 * beyond 2^53 nanos never loses precision and NO amount is ever parsed to a
 * float. Sub-cent amounts keep up to 6 fraction digits ("$0.000125"); cent
 * and whole amounts show 2 / 0 ("$12.34", "$50"). Rounds half-up at the last
 * kept digit. Malformed input (not an optionally-signed integer string) → "".
 * Pass `{ currency, locale }` to localize (default USD/en-US).
 */
export function formatNanos(nanos, opts) {
    let value;
    if (typeof nanos === "bigint") {
        value = nanos;
    }
    else {
        if (!/^-?\d+$/.test(nanos.trim()))
            return "";
        value = BigInt(nanos.trim());
    }
    const negative = value < 0n;
    const abs = negative ? -value : value;
    // A non-zero amount below the smallest kept digit (1e-6) must NOT collapse
    // to "$0" — that reads as "nothing here" on a metered surface whose
    // allowance is genuinely draining. Render the honest BOUND instead.
    if (abs > 0n && abs < 500n) {
        return negative
            ? `>-${formatNanos(1000n, opts)}`
            : `<${formatNanos(1000n, opts)}`;
    }
    const whole = abs / NANOS_PER_UNIT;
    const frac = abs % NANOS_PER_UNIT; // 0..999_999_999 (9 digits)
    // Cent-precision when the amount is ≥ 1 cent; 6-digit precision below it.
    const keep = whole > 0n || frac >= 10000000n ? 2 : 6;
    const divisor = 10n ** BigInt(9 - keep);
    let scaled = frac / divisor;
    // Round half-up at the last kept digit.
    if (frac % divisor >= divisor / 2n)
        scaled += 1n;
    let wholeOut = whole;
    if (scaled >= 10n ** BigInt(keep)) {
        scaled = 0n;
        wholeOut += 1n;
    }
    const currency = opts?.currency ?? DEFAULT_CURRENCY;
    const locale = opts?.locale ?? DEFAULT_LOCALE;
    // Intl formats a BIGINT integer exactly (symbol, grouping, locale layout);
    // the fraction digits are ours — Intl cannot carry a bigint fraction — and
    // are spliced in after the last integer/group part with the locale's
    // decimal separator. A zero fraction shows no fraction digits ("$50").
    const parts = new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).formatToParts(wholeOut);
    const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 })
        .formatToParts(1.5)
        .find((part) => part.type === "decimal")?.value ?? ".";
    // Cent amounts keep both digits ("$1.50"); sub-cent amounts trim trailing
    // zeros ("$0.001", not "$0.001000").
    const padded = scaled === 0n ? "" : scaled.toString().padStart(keep, "0");
    const fracText = keep === 6 ? padded.replace(/0+$/, "") : padded;
    let lastInteger = -1;
    parts.forEach((part, i) => {
        if (part.type === "integer" || part.type === "group")
            lastInteger = i;
    });
    const out = parts
        .map((part, i) => i === lastInteger && fracText
        ? `${part.value}${decimal}${fracText}`
        : part.value)
        .join("");
    return negative && (wholeOut > 0n || scaled > 0n) ? `-${out}` : out;
}
/**
 * Locale-aware date formatter for the pervasive SDK timestamps (trial / period
 * end, audit entries, scheduled transitions). Accepts an ISO string, a `Date`,
 * or epoch ms. Returns "" for a null/undefined/unparseable value so callers can
 * inline it without a guard. Default: en-US, medium style, date only.
 */
export function formatDate(value, opts) {
    if (value == null)
        return "";
    const date = value instanceof Date
        ? value
        : new Date(typeof value === "number" ? value : Date.parse(value));
    if (Number.isNaN(date.getTime()))
        return "";
    return new Intl.DateTimeFormat(opts?.locale ?? DEFAULT_LOCALE, {
        dateStyle: opts?.dateStyle ?? "medium",
        ...(opts?.timeStyle ? { timeStyle: opts.timeStyle } : {}),
    }).format(date);
}
// ── Feature synthesis ────────────────────────────────────────────────────────
// Entitlement keys are builder-defined snake_case; plan cards render them
// as plain English. Acronym set mirrors the portal resource-limit card's
// `labelResourceLimitKey` so every surface labels a key identically.
const ENTITLEMENT_ACRONYMS = new Set(["ai", "api", "sso", "url", "cdn", "id"]);
function entitlementWords(key) {
    return key
        .toLowerCase()
        .split(/[_-]+/)
        .filter(Boolean)
        .map((w) => (ENTITLEMENT_ACRONYMS.has(w) ? w.toUpperCase() : w));
}
/** "enterprise_sso" → "Enterprise SSO" (sentence case, acronyms preserved).
 *  Exported as {@link labelResourceLimitKey} for the resource-limit-usage card. */
function humanizeEntitlementKey(key) {
    const words = entitlementWords(key);
    const first = words[0];
    if (!first)
        return key;
    const lead = ENTITLEMENT_ACRONYMS.has(first.toLowerCase())
        ? first
        : first.charAt(0).toUpperCase() + first.slice(1);
    return [lead, ...words.slice(1)].join(" ");
}
/** Public alias: humanize a builder-defined resource key into a UI
 *  label ("api_keys" → "API keys"). The single source every surface uses to
 *  label a resource key (the resource-limit-usage card, plan cards). */
export function labelResourceLimitKey(key) {
    return humanizeEntitlementKey(key);
}
/** "projects" → "project", "policies" → "policy". A limit key is named in
 *  the plural, which reads wrong beside a limit of one. Words that only end
 *  in an "s" sound ("access", "status") are left alone. */
function singular(word) {
    if (/[^aeiou]ies$/i.test(word))
        return `${word.slice(0, -3)}y`;
    if (/(ss|us|is)$/i.test(word) || !/s$/i.test(word))
        return word;
    return word.slice(0, -1);
}
/**
 * Render-ready entitlement bullets from a plan's typed entitlement maps:
 * numeric enforced limits as "Up to N …" and true boolean limits as labels.
 * `false` / 0 entries are omitted. Shared by every plan-card bullet
 * synthesizer (SDK + template) so all surfaces agree.
 */
export function entitlementBullets(resourceLimits) {
    const bullets = [];
    for (const [key, value] of Object.entries(resourceLimits ?? {})) {
        if (typeof value === "number") {
            if (value > 0) {
                const words = entitlementWords(key);
                if (value === 1 && words.length > 0) {
                    words[words.length - 1] = singular(words[words.length - 1]);
                }
                bullets.push(`Up to ${value.toLocaleString()} ${words.join(" ")}`);
            }
        }
        else if (value) {
            bullets.push(humanizeEntitlementKey(key));
        }
    }
    return bullets;
}
/**
 * Synthesize a short feature-bullet list for a plan card. Uses the builder's
 * `planDetails` verbatim when present, else derives from the plan's monthly
 * quotas + billing shape. Typed
 * entitlement resource limits append in both paths.
 */
export function synthesizePlanFeatures(plan) {
    const entitlements = entitlementBullets(plan.resourceLimits);
    if (plan.planDetails.length > 0) {
        return [...plan.planDetails, ...entitlements];
    }
    const features = [];
    for (const rule of plan.limits) {
        if (windowName(rule) === "month") {
            features.push(`${rule.capacity.toLocaleString()} ${rule.dimension} / month`);
        }
    }
    features.push(...entitlements);
    features.push("Full API access");
    if (!plan.canCharge) {
        features.push("Community support");
    }
    else if (plan.billsUsage && !hasRecurringFee(plan)) {
        features.push("Usage-based billing");
        features.push("Dedicated support");
    }
    else {
        features.push("Priority support");
    }
    return features;
}
/**
 * Synthesize a short feature list for white-label public surfaces. This differs
 * from {@link synthesizePlanFeatures}: it uses only builder-authored or
 * plan-derived facts and deliberately does not invent "Full API access" or
 * support-tier promises a product may not actually offer.
 */
export function synthesizePlanFeaturesLean(plan) {
    const entitlements = entitlementBullets(plan.resourceLimits);
    if (plan.planDetails.length > 0) {
        return [...plan.planDetails, ...entitlements];
    }
    const features = [];
    for (const rule of plan.limits) {
        if (rule.window.type === "named") {
            features.push(`${rule.capacity.toLocaleString()} ${rule.dimension} / ${rule.window.name}`);
        }
    }
    features.push(...entitlements);
    if (plan.billsUsage) {
        features.push("Usage-based billing");
    }
    return features;
}
/**
 * Pluralize a meter's unit noun for `count`. Meter units are builder-authored
 * singular nouns ("page", "request"), so a fixed quota rendered "1,000 page
 * included" reads as a typo. Naive English: append "s" unless the unit already
 * looks plural or uncountable, and leave anything non-alphabetic (symbols,
 * abbreviations like "GB" or "req/s") untouched.
 */
export function pluralizeUnit(unit, count) {
    if (count === 1)
        return unit;
    if (!/^[a-z]+$/.test(unit))
        return unit;
    // Already plural (a builder may author "requests") — leave it alone rather
    // than produce "requestses".
    if (/s$/.test(unit))
        return unit;
    if (/(x|z|ch|sh)$/.test(unit))
        return `${unit}es`;
    if (/[^aeiou]y$/.test(unit))
        return `${unit.slice(0, -1)}ies`;
    return `${unit}s`;
}
/**
 * The " {unit}" suffix for a quantity, pluralized — "" when there is no unit.
 * Shared by every "used / quota included" line so the SDK card and the
 * template's meter rows read identically.
 */
export function unitSuffix(unit, count) {
    return unit ? ` ${pluralizeUnit(unit, count)}` : "";
}
/**
 * The usage card's period line. A window whose start and end render as the SAME
 * date is not a period — core emitted a degenerate window (a free plan whose
 * allowance is a 30-day NAMED window has no billing period of its own), and
 * "Period Sep 14, 2026 – Sep 14, 2026" told the subscriber nothing true. Fall
 * back to the open-ended "Since …" rather than print a zero-length range.
 * Returns null when there is nothing to say.
 */
export function usagePeriodLabel(periodStart, periodEnd) {
    if (periodStart && periodEnd && periodStart !== periodEnd)
        return `Period ${periodStart} – ${periodEnd}`;
    if (periodStart)
        return `Since ${periodStart}`;
    if (periodEnd)
        return `Resets ${periodEnd}`;
    return null;
}
/** Month-window quota lines for public plan cards ("{capacity} {dimension}/mo"). */
export function quotaLines(plan) {
    return plan.limits
        .filter((rule) => rule.window.type === "named" && rule.window.name === "month")
        .map((rule) => ({
        key: `limit:${rule.dimension}:month`,
        text: `${rule.capacity.toLocaleString()} ${rule.dimension}/mo`,
    }));
}
// ── Usage / quota rows (progress) ────────────────────────────────────────────
/** Monthly included quota for a dimension on a plan, or null when none — the
 *  plan's month-window limit rule for that dimension. (Plans carry no meter
 *  money, so there is no other source of an included allowance here; funded
 *  allowances come from the bill preview.) */
export function quotaForDimension(plan, dimension) {
    const rule = plan?.limits.find((r) => r.dimension === dimension && windowName(r) === "month");
    return rule?.capacity ?? null;
}
/** Progress-bar percentage + a coarse status color name for `used / total`. */
export function computeProgressBar(used, total) {
    const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
    const status = pct >= 90 ? "error" : pct >= 70 ? "warning" : "ok";
    return { pct, status };
}
const TOKEN_DIMENSIONS = new Set(["input_tokens", "output_tokens", "tokens"]);
export function isTokenBusiness(meters) {
    return meters.some((d) => TOKEN_DIMENSIONS.has(d.key));
}
function totalQuota(plan, meters) {
    let sum = 0;
    for (const dim of meters) {
        const q = quotaForDimension(plan, dim.key);
        if (q != null)
            sum += q;
    }
    return sum;
}
function totalUsed(summary, meters) {
    let sum = 0;
    for (const dim of meters) {
        sum += summary[dim.key] ?? 0;
    }
    return sum;
}
export function buildDimensionBreakdown(summary, meters) {
    if (meters.length <= 1)
        return null;
    const parts = meters.map((dim) => {
        const used = summary[dim.key] ?? 0;
        return `${used.toLocaleString()} ${meterLabel(dim).toLowerCase()}`;
    });
    return parts.join(" · ");
}
/** The row title for a meter (see {@link meterLabel}).
 *
 *  The bare `requests` meter is titled "Requests" — ALWAYS. It used to relabel
 *  to "Usage" on a weighted (`billingBasis === "usage"`) product to signal that
 *  a call can cost more than one unit, but the result was a row literally
 *  titled "Usage" inside a card also titled "Usage", counting requests
 *  (observed on stage 2026-09-14). The weighting belongs in the quantity line,
 *  not in a title that hides WHAT is being counted — see {@link
 *  weightedUnitFor}.
 *
 *  A meter with no distinct `display` (an unpublished builder measure, whose
 *  display falls back to its own key) is humanized rather than titled with the
 *  raw key. */
function meterRowLabel(meter) {
    return meterLabel(meter);
}
/** The unit noun for the bare `requests` meter on a WEIGHTED product.
 *
 *  This is where the old "Usage" relabel's information moves to: when the
 *  product bills usage, the `requests` total is a summed WEIGHT, not a call
 *  count, so the quantity reads "8 units this period" under a row still
 *  honestly titled "Requests". Returns undefined for every other case, so a
 *  builder-authored unit always wins. */
function weightedUnitFor(key, billingBasis) {
    return key === "requests" && billingBasis === "usage" ? "unit" : undefined;
}
export function buildPrimaryUsage(plan, summary, meters, billingBasis) {
    if (isTokenBusiness(meters)) {
        const tokenMeters = meters.filter((m) => TOKEN_DIMENSIONS.has(m.key));
        const used = totalUsed(summary, tokenMeters);
        const quota = totalQuota(plan, tokenMeters);
        return {
            label: "Tokens",
            value: used.toLocaleString(),
            progress: quota > 0 ? { used, total: quota } : null,
            breakdown: buildDimensionBreakdown(summary, tokenMeters),
            detail: quota > 0
                ? `${used.toLocaleString()} / ${quota.toLocaleString()} included`
                : "This billing period",
        };
    }
    const dim = meters[0];
    const dimKey = dim?.key ?? "requests";
    const dimDisplay = dim ? meterRowLabel(dim) : "Requests";
    const dimUnit = dim?.unit ?? weightedUnitFor(dimKey, billingBasis);
    const used = summary[dimKey] ?? 0;
    const quota = quotaForDimension(plan, dimKey);
    return {
        label: dimDisplay,
        value: used.toLocaleString(),
        progress: quota != null && quota > 0 ? { used, total: quota } : null,
        breakdown: null,
        detail: quota != null && quota > 0
            ? `${used.toLocaleString()} / ${quota.toLocaleString()}${unitSuffix(dimUnit, quota)} included`
            : "This billing period",
    };
}
/** A limit dimension (a meter IDENTITY) as it reads now: the catalog meter's
 *  label (its current name after a rename), else the raw dimension. */
function dimensionName(dimension, meters) {
    const meter = meters.find((d) => d.key === dimension);
    return meter ? meterLabel(meter) : dimension;
}
export function buildRateLimits(plan, meters) {
    if (!plan?.limits)
        return [];
    const rateLimitRules = plan.limits.filter((r) => {
        const name = windowName(r);
        return name !== "month" && name !== "week";
    });
    if (rateLimitRules.length === 0)
        return [];
    const groups = new Map();
    for (const rule of rateLimitRules) {
        const name = formatPlanLimitWindow(rule.window);
        const existing = groups.get(name) ?? [];
        existing.push(rule);
        groups.set(name, existing);
    }
    const lines = [];
    for (const [limitWindow, rules] of groups) {
        const capacities = new Set(rules.map((r) => r.capacity));
        if (capacities.size === 1 && rules.length > 1) {
            const capacity = rules[0]?.capacity ?? 0;
            lines.push({
                text: `${capacity.toLocaleString()} / ${limitWindow} per dimension`,
            });
        }
        else if (rules.length === 1) {
            const rule = rules[0];
            const dimDisplay = dimensionName(rule.dimension, meters);
            lines.push({
                text: `${rule.capacity.toLocaleString()} ${dimDisplay.toLowerCase()} / ${limitWindow}`,
            });
        }
        else {
            for (const rule of rules) {
                const dimDisplay = dimensionName(rule.dimension, meters);
                lines.push({
                    text: `${rule.capacity.toLocaleString()} ${dimDisplay.toLowerCase()} / ${limitWindow}`,
                });
            }
        }
    }
    return lines;
}
export function formatRateLimitText(plan, meters) {
    const lines = buildRateLimits(plan, meters);
    if (lines.length === 0)
        return null;
    return lines.map((l) => l.text).join(" · ");
}
/**
 * Combine a plan's monthly quotas with a usage summary into render-ready rows —
 * one per meter that has a quota OR non-zero usage. Sorted: quota'd meters
 * first (by label), then no-quota meters by usage descending. Mirrors the SSR
 * portal's `buildAllMeterUsage`.
 *
 * `meters` is the product-level meter catalog (for labels/units); when empty,
 * the summary keys are used directly.
 */
export function buildMeterUsageRows(plan, summary, meters, billingBasis) {
    // Union of catalog dimensions and any builder-metered dimension present in the
    // summary. The built-in `dollars` credit/cost dimension the gateway records is
    // NOT a product meter — only surface it if the builder explicitly defined a
    // meter for it (then it's already in the catalog above). (`bandwidth_bytes`
    // was removed from the meter model — `requests` is the only native meter.)
    const TELEMETRY_DIMENSIONS = new Set(["dollars"]);
    const byKey = new Map();
    const catalogKeys = new Set();
    for (const m of meters) {
        byKey.set(m.key, m);
        catalogKeys.add(m.key);
    }
    for (const key of Object.keys(summary)) {
        if (byKey.has(key) || TELEMETRY_DIMENSIONS.has(key))
            continue;
        // Not a published meter — a builder MEASURE. Humanize it rather than
        // titling the row with the raw key (`ocr_pages`), and mark it secondary so
        // the surfaces render it as a breakdown line, not a peer meter row.
        byKey.set(key, { key, display: humanizeMeasureKey(key) });
    }
    const rows = [];
    for (const meter of byKey.values()) {
        // The summary adds readings up, which says nothing about the newest one.
        if (meter.aggregation === "LATEST")
            continue;
        const used = summary[meter.key] ?? 0;
        const quota = quotaForDimension(plan, meter.key);
        const unit = meter.unit ?? weightedUnitFor(meter.key, billingBasis);
        // Every catalog meter renders — a fresh subscriber sees "0 this period"
        // (or "0 / N included") rather than an empty usage card.
        rows.push({
            key: meter.key,
            label: meterRowLabel(meter),
            used,
            quota,
            ...(unit ? { unit } : {}),
            // A measure with its OWN included allowance is a real allowance row —
            // only an un-quota'd, un-published measure demotes to a breakdown.
            ...(catalogKeys.has(meter.key) || (quota != null && quota > 0)
                ? {}
                : { secondary: true }),
        });
    }
    rows.sort((a, b) => {
        const aHasQuota = a.quota != null && a.quota > 0 ? 0 : 1;
        const bHasQuota = b.quota != null && b.quota > 0 ? 0 : 1;
        if (aHasQuota !== bHasQuota)
            return aHasQuota - bHasQuota;
        if (aHasQuota === 0)
            return a.label.localeCompare(b.label);
        return b.used - a.used;
    });
    return rows;
}
/**
 * The catalog's meters, counted as the subscriber's pinned plan counts them. A
 * meter the pinned plan reads as `LATEST` stays known after the catalog drops
 * it, so a sum of its readings is never shown as usage.
 */
export function metersAsPinned(meters, subscriber) {
    const pinned = subscriber?.meterAggregations ?? {};
    const known = new Set(meters.map(({ key }) => key));
    const dropped = Object.keys(pinned).filter((key) => !known.has(key) && pinned[key] === "LATEST");
    return [
        ...meters.map((meter) => {
            const aggregation = pinned[meter.key];
            if (aggregation === undefined)
                return meter;
            return { ...meter, aggregation };
        }),
        ...dropped.map((key) => ({
            key,
            display: humanizeMeasureKey(key),
            aggregation: "LATEST",
        })),
    ];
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
export function buildPinnedMeterUsageRows(pinned, summary, meters, billingBasis) {
    const displayDims = Array.isArray(pinned?.displayDims)
        ? pinned.displayDims.filter((d) => typeof d === "string")
        : [];
    const rules = Array.isArray(pinned?.rules) ? pinned.rules : [];
    // Month-window quota per dimension name (the included allowance).
    const quotaByDim = new Map();
    for (const rule of rules) {
        if (rule.w !== MONTH_WINDOW_SECONDS ||
            typeof rule.d !== "number" ||
            typeof rule.c !== "number") {
            continue;
        }
        const dim = displayDims[rule.d];
        if (typeof dim !== "string")
            continue;
        // If two month rules name the same dimension, keep the larger allowance.
        quotaByDim.set(dim, Math.max(quotaByDim.get(dim) ?? 0, rule.c));
    }
    const byKey = new Map();
    for (const m of meters)
        byKey.set(m.key, m);
    // Render order: the pinned display dimensions first (their declared order),
    // then any extra dimension carrying non-zero usage (e.g. telemetry not in the
    // plan). `dollars` telemetry is suppressed unless it's an explicit meter.
    const TELEMETRY_DIMENSIONS = new Set(["dollars"]);
    const orderedKeys = [];
    const seen = new Set();
    for (const dim of displayDims) {
        if (!seen.has(dim)) {
            seen.add(dim);
            orderedKeys.push(dim);
        }
    }
    for (const key of Object.keys(summary)) {
        if (seen.has(key) || TELEMETRY_DIMENSIONS.has(key))
            continue;
        if ((summary[key] ?? 0) > 0) {
            seen.add(key);
            orderedKeys.push(key);
        }
    }
    const rows = [];
    for (const key of orderedKeys) {
        const used = summary[key] ?? 0;
        const quota = quotaByDim.has(key) ? quotaByDim.get(key) : null;
        if (quota == null && used <= 0)
            continue;
        const meter = byKey.get(key);
        if (meter?.aggregation === "LATEST")
            continue;
        const unit = meter?.unit ?? weightedUnitFor(key, billingBasis);
        rows.push({
            key,
            label: meterRowLabel(meter ?? { key }),
            used,
            quota,
            ...(unit ? { unit } : {}),
            // A dimension the PINNED plan DISPLAYS is a first-class row; an extra
            // dimension that only showed up in the summary is a measure breakdown.
            ...(displayDims.includes(key) || quota != null
                ? {}
                : { secondary: true }),
        });
    }
    return rows;
}
/** Sentence-case an UPPER_SNAKE / lower-snake status into a label. */
function humanizeStatus(status) {
    const words = status
        .replace(/[_-]+/g, " ")
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
    if (words.length === 0)
        return status;
    const [first, ...rest] = words;
    return [first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(" ");
}
// Tone per known lifecycle status. Unknown statuses fall through to "muted".
const STATUS_TONE = {
    ACTIVE: "success",
    TRIALING: "info",
    TRIAL: "info",
    ONBOARDING: "info",
    PAST_DUE: "danger",
    SUSPENDED: "danger",
    INCOMPLETE: "warning",
    INCOMPLETE_EXPIRED: "danger",
    UNPAID: "danger",
    CANCELLED: "muted",
    CANCELED: "muted",
    PAUSED: "warning",
    SCHEDULED_TRANSITION: "info",
};
const STATUS_LABEL = {
    PAST_DUE: "Past due",
    SCHEDULED_TRANSITION: "Plan change pending",
};
/**
 * Render-ready status chip (label + tone) for a subscription — the single
 * source the BillingSummary card and any W10 status pill share so every surface
 * labels/colors a subscription identically. A pending `cancelAtPeriodEnd`
 * overrides the lifecycle tone with a "Cancels soon" warning.
 */
export function subscriptionStatusChip(sub) {
    if (sub.cancelAtPeriodEnd) {
        return { label: "Cancels soon", tone: "warning" };
    }
    const key = sub.status.toUpperCase();
    const tone = STATUS_TONE[key] ?? "muted";
    const label = STATUS_LABEL[key] ?? humanizeStatus(sub.status);
    return { label, tone };
}
/** Whole calendar days remaining until `trialEndsAt` (rounded UP), or null when
 *  there's no future trial end. Pure — pass a `now` for deterministic tests. */
export function trialDaysRemaining(sub, now = Date.now()) {
    if (!sub.trialEndsAt)
        return null;
    const end = Date.parse(sub.trialEndsAt);
    if (!Number.isFinite(end))
        return null;
    const ms = end - now;
    if (ms <= 0)
        return null;
    return Math.ceil(ms / 86_400_000);
}
/** Human label for a {@link PlanLimit}'s window — a named window verbatim
 *  ("month", "minute"), a custom window mapped to second/minute/hour when it's a
 *  round multiple, else `Ns`. Pure (the rate-limit display helper for W10). */
export function formatPlanLimitWindow(window) {
    if (window.type === "named")
        return window.name;
    const s = window.seconds;
    if (s === 1)
        return "second";
    if (s === 60)
        return "minute";
    if (s === 3600)
        return "hour";
    if (s === 86_400)
        return "day";
    return `${s}s`;
}
/** One-line "capacity dimension / window" for a {@link PlanLimit} (e.g.
 *  "600 requests / minute") — the rate-limit row display for W10. */
/** `limit.dimension` is a meter IDENTITY; pass the product `meters` catalog
 *  to name it by its current name (a renamed meter never reads by its old
 *  name or identity). Without a catalog the raw dimension is shown. */
export function describePlanLimit(limit, meters = []) {
    const name = meters.some((m) => m.key === limit.dimension)
        ? dimensionName(limit.dimension, meters).toLowerCase()
        : limit.dimension;
    return `${limit.capacity.toLocaleString()} ${name} / ${formatPlanLimitWindow(limit.window)}`;
}
/**
 * Derive a coarse payment-health state + a remediation CTA from the
 * subscription's `paymentHealth` / `status`. `past_due` and `incomplete` both
 * point the subscriber at the billing portal to fix a payment; `ok` carries no
 * CTA. `<PaymentRequiredGate>` (mounted by the Root) renders this.
 */
export function paymentHealth(sub) {
    // Core's wire vocabulary, verbatim: paymentHealth is CURRENT | GRACE_PERIOD
    // | OVERDUE (services/portal-customer/subscription-shared.ts), and `status`
    // falls back to the subscription lifecycle. This helper previously tested
    // for "past_due"/"incomplete" — values core never emits — so a subscriber in
    // grace or cut off read as perfectly healthy.
    const health = (sub.paymentHealth ?? "").toUpperCase();
    const status = (sub.status ?? "").toUpperCase();
    // SUBSCRIPTION ENDED — a distinct state from a payment failure. CANCELLED
    // arrives with paymentHealth CURRENT: nothing is owed, the subscription
    // simply ended (a free-plan cancel reaches this with NO billing customer on
    // file at all). Lumping it into `blocked` sent the subscriber to the Stripe
    // billing portal to "update a payment method" — which errors with "No
    // billing customer on file" for free plans and is the wrong remedy even for
    // paid ones — while the payment interstitial covered every route including
    // the plans view, stranding them permanently (observed live on stage,
    // tidepool 2026-09-02). The correct landing is the app's own plans /
    // subscribe surface; `<PaymentRequiredGate>` passes this state through.
    if (status === "CANCELLED") {
        return {
            state: "cancelled",
            cta: "Your subscription has ended. Choose a plan to resubscribe.",
        };
    }
    // ACCESS IS GONE — mirror the states the EDGE actually refuses, nothing
    // wider. `lifecycle_block` (entitlement-compiler.ts) hard-403s on SUSPENDED,
    // and UNPAID means Stripe exhausted its payment retries.
    if (status === "SUSPENDED" || status === "UNPAID") {
        return {
            state: "blocked",
            cta: "Your access is paused because a payment failed. Update your payment method to restore it.",
        };
    }
    // Payment failed, but access CONTINUES — show the CTA, do not gate the app.
    //
    // OVERDUE belongs here, not above. Core maps it to TRACK_ONLY on purpose
    // ("dunning: serve-and-track; lifecycle is still ACTIVE so lifecycle_block
    // does not fire" — services/edge/enforcement-mode.ts) and reaches it on a
    // funds-withdrawn dispute that deliberately does NOT cancel. Treating it as
    // blocked locked a subscriber out of an application the platform was still
    // serving them.
    if (health === "OVERDUE" ||
        health === "GRACE_PERIOD" ||
        status === "PAST_DUE") {
        return {
            state: "past_due",
            cta: "Your payment failed — update your payment method to keep access.",
        };
    }
    const incomplete = health === "INCOMPLETE" ||
        status === "INCOMPLETE" ||
        status === "INCOMPLETE_EXPIRED";
    if (incomplete) {
        return {
            state: "incomplete",
            cta: "Finish setting up your payment method to activate your subscription.",
        };
    }
    return { state: "ok", cta: null };
}
const APPROACHING_THRESHOLD_PCT = 80;
export function buildResourceLimitRows(plan, usage) {
    const limits = plan.resourceLimits ?? null;
    if (!limits)
        return [];
    const rows = [];
    for (const [key, limit] of Object.entries(limits)) {
        const used = usage[key] ?? null;
        let warning = null;
        if (used != null && limit > 0) {
            if (used >= limit) {
                warning = "exhausted";
            }
            else if ((used / limit) * 100 >= APPROACHING_THRESHOLD_PCT) {
                warning = "approaching";
            }
        }
        rows.push({
            key,
            label: labelResourceLimitKey(key),
            limit,
            used,
            warning,
        });
    }
    rows.sort((a, b) => {
        return a.label.localeCompare(b.label);
    });
    return rows;
}
// ── PUBLIC catalog terms ─────────────────────────────────────────────────────
//
// Everything below renders a plan's PUBLISHED terms — the rates, included
// value and top-up packs the builder authored for everyone to read, delivered
// by Core as `plan.pricingDisplay` and `plan.funding`. Nothing here DERIVES
// money: no rate is multiplied by a usage count, no bill is estimated, no
// allowance is drawn down, and no amount is ever parsed to a float. Those stay
// exclusive to Core's bill preview, which owns the disclosure policy. A plan
// whose builder declared `fs.disclosure.opaque` arrives with
// `pricingDisplay === null` and renders the catalog pointer instead.
/**
 * Shift a decimal string's point `places` to the right, exactly.
 *
 * String surgery, not arithmetic: catalog rates are exact rationals projected
 * to decimal, and parsing one to a float to multiply by a million is precisely
 * the rounding this whole pipeline exists to avoid.
 */
function shiftDecimalRight(decimal, places) {
    const [whole = "0", fraction = ""] = decimal.split(".");
    const padded = fraction.padEnd(places, "0");
    const moved = padded.slice(0, places);
    let end = padded.length;
    while (end > places && padded[end - 1] === "0")
        end -= 1;
    const rest = padded.slice(places, end);
    const shifted = `${whole}${moved}`.replace(/^0+(?=\d)/, "");
    return rest ? `${shifted}.${rest}` : shifted;
}
/** Fraction position of the first significant digit ("0.004" → 3), or 0 when
 *  the value has a non-zero whole part. */
function firstSignificantFractionDigit(decimal) {
    const [whole = "0", fraction = ""] = decimal.split(".");
    if (whole !== "0")
        return 0;
    const index = fraction.search(/[1-9]/);
    return index === -1 ? 0 : index + 1;
}
/** Units per "per million" quote. */
const PER_MILLION = 1_000_000;
/** Group a decimal string's whole part ("15000" → "15,000") without parsing
 *  it: amounts and tier bounds can exceed 2^53. */
function groupDecimal(decimal) {
    const [whole = "0", fraction = ""] = decimal.split(".");
    return { whole: groupThousands(whole), fraction };
}
/** Single-pass equivalent of `/\B(?=(\d{3})+(?!\d))/g` → ",": a comma goes at
 *  each non-word-boundary whose following digit run is a whole number of
 *  triples. The lookahead form rescans the rest of the run at every position
 *  (quadratic on a long caller-supplied digit string). */
function groupThousands(whole) {
    const isWord = (index) => index >= 0 && index < whole.length && /\w/.test(whole[index]);
    const digitsFrom = new Array(whole.length + 1).fill(0);
    for (let index = whole.length - 1; index >= 0; index -= 1)
        digitsFrom[index] = /\d/.test(whole[index])
            ? digitsFrom[index + 1] + 1
            : 0;
    let grouped = "";
    for (let index = 0; index < whole.length; index += 1) {
        const run = digitsFrom[index];
        if (run > 0 && run % 3 === 0 && isWord(index - 1) === isWord(index))
            grouped += ",";
        grouped += whole[index];
    }
    return grouped;
}
/** Drop trailing zeros in one backward pass; a `/0+$/` scan is quadratic. */
function trimTrailingZeros(digits) {
    let end = digits.length;
    while (end > 0 && digits.charCodeAt(end - 1) === 48)
        end -= 1;
    return digits.slice(0, end);
}
/**
 * Format an exact decimal-string amount as currency WITHOUT parsing it to a
 * float. Keeps every significant digit the catalog published — a rate is not a
 * bill line and must not be rounded to cents. `trimWhole` renders a whole
 * amount without a fraction ("$25" rather than "$25.00").
 */
function formatDecimalCurrency(decimal, opts, trimWhole = false) {
    const { whole, fraction } = groupDecimal(decimal);
    const currency = opts?.currency ?? "USD";
    const significant = trimTrailingZeros(fraction);
    // Money reads as money at two digits minimum; a sub-cent rate keeps its own.
    const digits = trimWhole && significant === ""
        ? ""
        : fraction.length >= 2
            ? fraction
            : fraction.padEnd(2, "0");
    const body = digits ? `${whole}.${digits}` : whole;
    return currency === "USD" ? `$${body}` : `${body} ${currency}`;
}
/** The display noun for a usage unit: "AI credits" for `ai_credits`
 *  ("AI credit" when `count` is 1). USD has no noun; callers format it as
 *  currency. */
export function usageUnitLabel(unit, count = 2) {
    if (unit.displayName)
        return unit.displayName;
    if (unit.kind === "usd")
        return "USD";
    if (unit.kind === "money")
        return unit.code.toUpperCase();
    const words = entitlementWords(unit.key);
    const last = words.pop();
    if (last === undefined)
        return unit.key;
    return [...words, count === 1 ? singularizeMeasure(last) : last].join(" ");
}
/**
 * Format an exact usage-unit amount as authored — "$25", "$0.003",
 * "1,000 AI credits". Never parses the amount: the string is grouped and
 * printed digit for digit, so a large or sub-cent value is never rounded.
 */
export function formatUsageAmount(amount, unit, opts) {
    if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(amount))
        return "";
    if (unit.kind === "usd" || unit.kind === "money") {
        const code = unit.kind === "usd" ? "USD" : unit.code.toUpperCase();
        const formatted = formatDecimalCurrency(amount, { ...opts, currency: code }, true);
        return unit.displayName && unit.displayName !== code
            ? `${formatted} ${unit.displayName}`
            : formatted;
    }
    const { whole, fraction } = groupDecimal(amount);
    const significant = trimTrailingZeros(fraction);
    const body = significant ? `${whole}.${significant}` : whole;
    return `${body} ${usageUnitLabel(unit, body === "1" ? 1 : 2)}`;
}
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
export function formatCatalogRate(amount, measurementKey, opts) {
    const perMillion = firstSignificantFractionDigit(amount.decimal) >= 5;
    const decimal = perMillion
        ? shiftDecimalRight(amount.decimal, 6)
        : amount.decimal;
    const measure = singularizeMeasure(measurementKey);
    const unit = opts?.unit ?? { kind: "usd" };
    const price = unit.kind === "usd"
        ? formatDecimalCurrency(decimal, opts)
        : unit.kind === "money"
            ? formatDecimalCurrency(decimal, {
                ...opts,
                currency: unit.code.toUpperCase(),
            })
            : formatUsageAmount(decimal, unit);
    const approx = amount.rounded ? "~" : "";
    return perMillion
        ? `${approx}${price} per million ${pluralizeMeasure(measure)}`
        : `${approx}${price}/${measure}`;
}
/** A measure's plural: the last word of a phrase takes it, so "output token"
 *  reads "output tokens" (a phrase used to stay singular). */
function pluralizeMeasure(measure) {
    const words = measure.split(" ");
    const last = words.pop() ?? "";
    return [...words, pluralizeUnit(last, PER_MILLION)].join(" ");
}
/**
 * The singular unit noun for a measure key. The commerce manifest carries NO
 * per-measure display name (`measures` is `{ key }` under a strict schema), so
 * the key IS the label — `digital_pages` reads as "digital page". Naive inverse
 * of {@link pluralizeUnit}; a measure keyed oddly comes back verbatim rather
 * than mangled by a guess.
 */
export function singularizeMeasure(measurementKey) {
    const spaced = measurementKey.replace(/[_-]+/g, " ").trim();
    if (!/^[a-zA-Z ]+$/.test(spaced))
        return spaced;
    if (/ies$/.test(spaced))
        return `${spaced.slice(0, -3)}y`;
    if (/(x|z|ch|sh)es$/.test(spaced))
        return spaced.slice(0, -2);
    if (/ss$/.test(spaced))
        return spaced;
    if (/s$/.test(spaced))
        return spaced.slice(0, -1);
    return spaced;
}
/** The qualifier that distinguishes one catalog rule from its siblings — the
 *  dimension values it applies at, or its catalog-item namespace. "" when the
 *  rule needs no qualifier. */
export function catalogRuleQualifier(rule) {
    const dimensions = rule.where.map((condition) => condition.value.replace(/[_-]+/g, " "));
    if (dimensions.length > 0)
        return dimensions.join(" ");
    if (rule.item)
        return `${rule.item.provider}/${rule.item.model}`;
    return "";
}
/** One catalog rule as a card line: "$0.004/page (digital)", or the tier ladder
 *  "$0.004/page up to 15,000, then $0.003/page". */
export function formatCatalogRule(rule, opts) {
    const qualifier = catalogRuleQualifier(rule);
    // Set apart from the rate: "$15.00 per million output tokens (accurate)",
    // not "…output token accurate", which reads as one run-on noun.
    const suffix = qualifier ? ` (${qualifier})` : "";
    if (rule.kind === "perUnit") {
        return `${formatCatalogRate(rule.amount, rule.measurementKey, opts)}${suffix}`;
    }
    const brackets = rule.tiers.map((tier, index) => {
        const rate = formatCatalogRate(tier.amount, rule.measurementKey, opts);
        // The open-ended final tier. "then $X" only reads as a ladder when
        // something came before it.
        if (tier.upTo === null)
            return index === 0 ? rate : `then ${rate}`;
        return `${rate} up to ${formatUnitCount(tier.upTo)}`;
    });
    const accumulation = rule.accumulation;
    const window = accumulation?.window;
    const named = {
        second: "every second",
        minute: "every minute",
        hour: "hourly",
        day: "daily",
        week: "weekly",
        month: "monthly",
    };
    let reset = "each billing period";
    if (window?.type === "named")
        reset = named[window.name];
    if (window?.type === "custom") {
        const seconds = window.seconds;
        const unit = seconds % 3600 === 0
            ? [3600, "hour"]
            : seconds % 60 === 0
                ? [60, "minute"]
                : [1, "second"];
        const count = seconds / unit[0];
        reset = `every ${count} ${unit[1]}${count === 1 ? "" : "s"}`;
    }
    const anchor = accumulation?.resetTrigger === "subscription_start"
        ? " from your subscription start"
        : "";
    return `${brackets.join(", ")}${suffix} · Tiers reset ${reset}${anchor}`;
}
/** Group a decimal-string unit count for display ("15000" → "15,000") without
 *  parsing it: a tier bound can exceed 2^53. */
function formatUnitCount(count) {
    const { whole, fraction } = groupDecimal(count);
    return fraction ? `${whole}.${fraction}` : whole;
}
/** The "Includes …" line for a plan's included grants, or null when it has
 *  none. "Includes $10 of usage each billing period · 500 AI credits once". */
export function formatIncludedFunding(funding, opts) {
    const parts = funding.included
        .filter((grant) => /[1-9]/.test(grant.amount))
        .map((grant) => {
        const value = formatUsageAmount(grant.amount, grant.unit, opts);
        const what = grant.unit.kind === "usd" ? `${value} of usage` : value;
        return grant.cadence === "membership_period"
            ? `${what} each billing period`
            : `${what} once`;
    });
    return parts.length > 0 ? `Includes ${parts.join(" · ")}` : null;
}
/** One top-up pack as a buyer reads it. A dollar pack grants exactly its
 *  price, so it reads "$10 of usage" rather than repeating the amount; a
 *  pack in another unit names both sides: "$10 for 500 AI credits". */
export function formatTopUpOffer(topUp, opts) {
    const price = formatCents(topUp.priceCents, opts);
    const value = formatUsageAmount(topUp.grant.amount, topUp.grant.unit, opts);
    if (topUp.grant.unit.kind !== "usd")
        return `${price} for ${value}`;
    return price === value
        ? `${value} of usage`
        : `${price} for ${value} of usage`;
}
/** When a family's paid usage is charged, in a buyer's words. */
export function formatFamilyTiming(timing) {
    switch (timing) {
        case "admission":
            return "Usage is paid from your balance; requests stop when it runs out";
        case "billing_period":
            return "Usage is billed at the end of each billing period";
        default:
            return null;
    }
}
/** One pricing family's rate line: its catalog rates, or "Included at no
 *  charge". */
export function formatPricingFamily(family, opts) {
    if (family.pricing === "free")
        return "Included at no charge";
    return family.rules.map((rule) => formatCatalogRule(rule, opts)).join(", ");
}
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
export function prepaidBalanceNanos(preview) {
    if (!preview || preview.disclosure !== "transparent")
        return null;
    // A transparent preview lists every bucket: no spendable top-up is a known
    // zero. Only a spendable bucket whose amount cannot be read is unknown.
    let total = 0n;
    for (const allowance of preview.allowances) {
        if (allowance.kind !== "prepaid")
            continue;
        if (allowance.state !== "AVAILABLE")
            continue;
        const raw = allowance.remainingNanos;
        if (typeof raw !== "string" || !/^-?\d+$/.test(raw.trim()))
            return null;
        total += BigInt(raw.trim());
    }
    return total.toString();
}
/**
 * The unit a plan's usage is denominated in, from its published terms: the
 * rate card's unit, else the unit its funding grants. `null` when the plan
 * publishes neither (an opaque plan with no funding).
 */
export function planUsageUnit(plan) {
    return (plan.pricingDisplay?.usageUnit ??
        plan.funding.included[0]?.unit ??
        plan.funding.topUps[0]?.grant.unit ??
        null);
}
/** Round a non-negative money amount half-up to cents, or to six digits when
 *  it is below one cent, in nano-units. Bigint only. */
function roundMoneyNanos(abs) {
    const step = abs >= 10000000n ? 10000000n : 1000n;
    return ((abs + step / 2n) / step) * step;
}
/**
 * Format a bill-preview nano-unit balance in the plan's usage unit: currency
 * for USD ({@link formatNanos}), an exact credit count otherwise. Bigint and
 * string arithmetic only — never a float. "" for malformed input.
 */
export function formatUsageNanos(nanos, unit, opts) {
    if (unit.kind === "usd") {
        const formatted = formatNanos(nanos, opts);
        return unit.displayName && unit.displayName !== "USD"
            ? `${formatted} ${unit.displayName}`
            : formatted;
    }
    let value;
    if (typeof nanos === "bigint")
        value = nanos;
    else if (/^-?\d+$/.test(nanos.trim()))
        value = BigInt(nanos.trim());
    else
        return "";
    const negative = value < 0n;
    const abs = negative ? -value : value;
    // A balance or running total in a currency reads as money: cents, or six
    // digits below a cent, like the built-in dollar unit above. Printing every
    // digit Core holds gave "$24.9835195 remaining" on a plan whose unit is
    // declared as a currency. Credits stay exact: they are counted, not rounded.
    const shown = unit.kind === "money" ? roundMoneyNanos(abs) : abs;
    const whole = (shown / NANOS_PER_UNIT).toString();
    const fraction = (shown % NANOS_PER_UNIT)
        .toString()
        .padStart(9, "0")
        .replace(/0+$/, "");
    const text = formatUsageAmount(fraction
        ? `${whole}.${fraction.padEnd(unit.kind === "money" ? 2 : 0, "0")}`
        : whole, unit);
    return negative && abs > 0n ? `-${text}` : text;
}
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
export function catalogPricingLines(plan) {
    const opts = { currency: plan.currency };
    const lines = [];
    const included = formatIncludedFunding(plan.funding, opts);
    if (included)
        lines.push(included);
    const pricing = plan.pricingDisplay;
    if (pricing) {
        const unitOpts = { ...opts, unit: pricing.usageUnit };
        // "then" reads the included value as spent before the first priced rate.
        const firstCatalog = pricing.families.findIndex((family) => family.pricing === "catalog");
        // One line per rate: a family with four rates used to be one sentence of
        // four prices joined by commas, which nobody can compare.
        pricing.families.forEach((family, index) => {
            if (family.pricing === "free")
                return;
            family.rules.forEach((rule, ruleIndex) => {
                const rate = formatCatalogRule(rule, unitOpts);
                lines.push(included && index === firstCatalog && ruleIndex === 0
                    ? `Then ${rate}`
                    : rate);
            });
        });
        // Free families say it once. A card with three of them printed
        // "Included at no charge" three times, naming nothing.
        const free = pricing.families.filter((f) => f.pricing === "free").length;
        if (free > 0) {
            lines.push(free === pricing.families.length
                ? "No usage charges"
                : "Other usage included at no charge");
        }
        const timings = [
            ...new Set(pricing.families.flatMap((family) => family.timing ? [family.timing] : [])),
        ];
        for (const timing of timings) {
            const note = formatFamilyTiming(timing);
            if (note)
                lines.push(note);
        }
    }
    if (plan.funding.topUps.length > 0) {
        lines.push(`Top up: ${plan.funding.topUps.map((t) => formatTopUpOffer(t, opts)).join(" · ")}`);
    }
    return lines;
}
/** Purchase terms shown before a customer chooses a plan. */
export function planPurchaseNotices(plan) {
    const notices = [];
    if (plan.billingInterval !== null && plan.canCharge) {
        const period = plan.billingInterval === "year" ? "year" : "month";
        notices.push(`Renews automatically each ${period} until cancelled.`);
        if (plan.trialDays > 0) {
            notices.push(`After the ${plan.trialDays}-day free trial, the plan starts and is charged automatically unless you cancel first.`);
            if (plan.billsUsage)
                notices.push(plan.trialUsage === "unlimited"
                    ? "Usage during the trial is free, within the plan's limits."
                    : "Usage during the trial is free up to what the plan includes; after that, paid features pause until the trial ends or you start the plan.");
        }
    }
    else if (plan.billingInterval === null && plan.funding.topUps.length > 0) {
        notices.push("Top-ups are one-off purchases with no billing period.");
    }
    if (plan.canCharge)
        notices.push("Tax may be added at checkout.");
    return notices;
}
/** Every required notice for `plan`, as text. */
export function planRequiredNotices(plan) {
    return { purchase: planPurchaseNotices(plan) };
}
/** What cancelling does, shown before the customer confirms. */
export function cancellationNotice(subscription) {
    return subscription.hasBillingPeriod
        ? "This schedules cancellation for the end of your current billing period. Your API keys stay active until then."
        : "This cancels your subscription now, and your API keys stop working.";
}
/**
 * Per action, the notices it requires — read from a flow's action list
 * (`requires` on each descriptor). An action that requires none maps to `[]`.
 */
export function actionRequiredNotices(actions) {
    const out = {};
    for (const name of Object.keys(actions)) {
        out[name] = actions[name].requires ?? [];
    }
    return out;
}
