/** A product-level meter definition — the dimension catalog used to label /
 *  format usage (`@farthershore/contracts/metering` `MeterDefinition`). */
export interface MeterDefinitionWire {
    /** Stable dimension key (e.g. "requests", "tokens"). */
    key: string;
    /** Human-friendly label for the dimension. */
    display: string;
    /** Optional unit suffix (e.g. "ms", "token"). */
    unit?: string;
    /** Enforcement type (postpaid / pre-request / settled / concurrency). */
    enforcementType: "exact_pre_request" | "estimated_then_settled" | "postpaid" | "strict_concurrency";
}
/** A metered dimension on a plan.
 *  The dimension identifies what is measured. The aggregation kind
 *  determines how usage is counted. Read rates, allowances, and projected
 *  bills from the bill-preview API. */
export interface PlanMeterWire {
    dimension: string;
    /** Aggregation formula (`linear` sum | `active_count` gauge |
     *  `event_count` per-event). OPTIONAL — absent means `linear`. */
    kind?: "linear" | "active_count" | "event_count";
}
/** A named rate-limit / quota rule on a plan as it appears in the portal plan
 *  DTO (`@farthershore/contracts/limits` `NamedPlanLimitRule` — the window is
 *  always a NAMED window in `PortalPlan.limits`). */
export interface NamedPlanLimitWire {
    dimension: string;
    window: {
        type: "named";
        name: "second" | "minute" | "hour" | "day" | "week" | "month";
    };
    capacity: number;
    enforcement?: "enforce" | "track";
}
/** A rate-limit / quota rule in its FULL wire form
 *  (`@farthershore/contracts/limits` `PlanLimitRule`). The window union also
 *  carries the optional custom-window `label` (the SDK's domain `PlanLimit`
 *  narrows it away). The SDK's tolerant catalog reader accepts this superset. */
export interface PlanLimitWire {
    dimension: string;
    window: {
        type: "named";
        name: "second" | "minute" | "hour" | "day" | "week" | "month";
    } | {
        type: "custom";
        seconds: number;
        label?: string;
    };
    capacity: number;
    enforcement?: "enforce" | "track";
}
/** A purchasable / available plan in the product catalog — core's
 *  `@farthershore/contracts/portal` `PortalPlan` (billing components +
 *  recurring fee). The snake_case wire DTO the SDK's `mapPlan` projects into
 *  the camelCase domain `Plan`. */
export interface PortalPlanWire {
    /** Immutable `CompiledPlan.id` — the pointer passed to `subscribe()`. */
    id: string;
    key: string;
    name: string;
    description?: string | null;
    /** The business's free floor: auto-enrolled at sign-up, the fallback when a
     *  paid plan ends, hidden from plan pickers. Never charges. */
    floor: boolean;
    /** True when the plan can charge at all (fee, paid usage, or funding). */
    canCharge: boolean;
    /** True when the plan includes value or sells top-ups. */
    fundable: boolean;
    /** True when a usage pricing family charges for usage (known even when
     *  opaque disclosure withholds the rates). */
    billsUsage: boolean;
    /** Free-trial length in days before the recurring fee starts (0 = none). */
    trialDays: number;
    /** Present when the plan has a trial: how usage is treated during it. */
    trialUsage?: "capped" | "unlimited";
    /** Recurring fee in USD minor units (0 when the plan has none). */
    recurring_fee_cents: number;
    /** Billing cadence of the fee (`month` | `year`). OMITTED when monthly;
     *  null when the plan has no billing period. */
    billing_interval?: "month" | "year" | null;
    /** ISO 4217 currency of every USD money field. OPTIONAL — USD-only platform
     *  today, so cores omit it; readers default an absent value to "USD". */
    currency?: string;
    /** Structural metered dimensions (no money). */
    meters: PlanMeterWire[];
    /** Quota + rate-limit rules (named windows — `PortalPlan.limits`). */
    limits?: NamedPlanLimitWire[] | null;
    rateLimitMaxUnitsPerWindow?: number | null;
    rateLimitWindowSizeSeconds?: number | null;
    /** Builder-authored feature bullets shown on the plan card. */
    planDetails?: string[];
    /** Control-plane resource limits — `key → maxCount` caps. */
    resource_limits?: Record<string, number>;
    /** PUBLIC usage rates per pricing family, projected from the served
     *  commercial release. Omitted for opaque plans. A published PRICE LIST —
     *  never a subscriber's bill, which stays exclusive to the bill-preview API. */
    offerFingerprint?: string;
    pricingDisplay?: PlanPricingDisplayWire;
    /** Included value and purchasable top-ups. Omitted when the plan has none. */
    funding?: PlanFundingDisplayWire;
}
/** The unit a business's usage is denominated in
 *  (`@farthershore/contracts/portal` `PortalUsageUnit`). */
export type UsageUnitWire = {
    kind: "usd";
    displayName?: string;
} | {
    kind: "money";
    code: string;
    displayName?: string;
} | {
    kind: "credits";
    key: string;
    displayName?: string;
};
/** A catalog rate in the usage unit per unit of measure. Carries the EXACT
 *  reduced rational alongside its decimal projection because rates like 1/3
 *  have no finite decimal form (`@farthershore/contracts/portal`
 *  `PortalPricingAmount`). */
export interface PricingAmountWire {
    num: string;
    den: string;
    /** `num / den` long-divided; exact where the expansion terminates. */
    decimal: string;
    /** Present (true) only when `decimal` was truncated. */
    rounded?: true;
}
/** One PUBLIC catalog rule, projected for display
 *  (`@farthershore/contracts/portal` `PortalPricingRuleDisplay`). */
export type PricingRuleWire = {
    /** Stable catalog-entry key — the builder's semantic rule id. */
    key: string;
    /** Measure this rule prices (`pages`, `tokens`). The unit label is derived
     *  from this key: the commerce manifest carries no per-measure display name. */
    measurementKey: string;
    /** Builder-authored catalog-item namespace, when the rule is item scoped. */
    item?: {
        provider: string;
        model: string;
        modality?: string;
    };
    /** Dimension conditions that select this rule (`mode = ocr`). */
    where?: Array<{
        dimensionKey: string;
        value: string;
    }>;
} & ({
    kind: "perUnit";
    amount: PricingAmountWire;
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
    tiers: Array<{
        upTo: string | null;
        amount: PricingAmountWire;
    }>;
});
/** How one usage pricing family charges
 *  (`@farthershore/contracts/portal` `PortalPricingFamilyDisplay`). */
export interface PricingFamilyWire {
    key: string;
    meterKey?: string;
    /** `free` | `catalog` (published rates). */
    pricing: "free" | "catalog";
    /** `admission` — paid from the balance before work runs; `billing_period`
     *  — billed at period end. Absent for free families. */
    timing?: "admission" | "billing_period";
    /** Rates in deterministic precedence order, most specific first. */
    rules: PricingRuleWire[];
}
/** PUBLIC usage rates for a plan
 *  (`@farthershore/contracts/portal` `PortalPlanPricingDisplay`). */
export interface PlanPricingDisplayWire {
    usageUnit: UsageUnitWire;
    families: PricingFamilyWire[];
}
/** A plan's funding terms
 *  (`@farthershore/contracts/portal` `PortalPlanFundingDisplay`). */
export interface PlanFundingDisplayWire {
    included: Array<{
        unit: UsageUnitWire;
        /** Exact decimal amount in `unit`, as authored. */
        amount: string;
        cadence: "membership_period" | "once";
    }>;
    topUps: Array<{
        key: string;
        /** Purchase price in USD minor units. */
        priceCents: number;
        grant: {
            unit: UsageUnitWire;
            amount: string;
        };
    }>;
}
