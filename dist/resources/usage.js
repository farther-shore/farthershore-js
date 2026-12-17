import { FartherShoreError } from "../errors/index.js";
import { coreFetch } from "../http.js";
import { cachedRead } from "../cache.js";
import { USAGE_TRAFFIC_CLASSES } from "../types.js";
import { mePath, requireBusinessId } from "./_shared.js";
const TRAFFIC_CLASS_SET = new Set(USAGE_TRAFFIC_CLASSES);
const POLICY_SOURCES = new Set([
    "declared",
    "inherited",
    "defaulted",
    "inferred",
]);
const LIMIT_PROFILES = new Set([
    "customer_usage",
    "business_capacity",
    "control_plane",
    "admin_internal",
    "platform_abuse_only",
    "healthcheck",
    "none",
]);
const CHARGEABLE_OUTCOMES = new Set([
    "success_only",
    "success_and_partial",
    "attempted",
    "trusted_actual_usage_only",
]);
const UPGRADE_LIMIT_CLASSES = new Set(["quota", "spend"]);
function normalizeMeterLabels(value) {
    const out = {};
    if (!value || typeof value !== "object")
        return out;
    for (const [identity, entry] of Object.entries(value)) {
        if (entry &&
            typeof entry.displayKey === "string" &&
            typeof entry.label === "string") {
            out[identity] = { displayKey: entry.displayKey, label: entry.label };
        }
    }
    return out;
}
function normalizeNumericDimensions(value) {
    const out = {};
    if (!value || typeof value !== "object") {
        return out;
    }
    for (const [key, raw] of Object.entries(value)) {
        if (typeof raw === "number" && Number.isFinite(raw)) {
            out[key] = raw;
        }
        else if (raw === null) {
            out[key] = null;
        }
    }
    return out;
}
function eventDimensions(item) {
    return normalizeNumericDimensions(item.dimensions);
}
function stringFrom(value) {
    return typeof value === "string" && value.length > 0 ? value : null;
}
function numberFrom(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function boolFrom(value) {
    return typeof value === "boolean" ? value : null;
}
function oneOf(value, allowed) {
    return typeof value === "string" && allowed.has(value) ? value : null;
}
/** Wire keys that describe the business's own upstream costs. They are never
 *  surfaced to a subscriber, not even through `raw`. */
const INTERNAL_COST_KEYS = new Set([
    "providerCostTracked",
    "providerSettlements",
]);
function normalizeUsagePolicy(item) {
    const fs = Object.fromEntries(Object.entries(item._fs && typeof item._fs === "object" ? item._fs : {}).filter(([key]) => !INTERNAL_COST_KEYS.has(key)));
    const raw = {
        ...fs,
        ...Object.fromEntries([
            "usagePolicyId",
            "policySource",
            "trafficClass",
            "limitProfile",
            "customerBillable",
            "billable",
            "chargeableOutcomes",
            "meterKey",
            "resetAt",
            "retryAfterSeconds",
        ]
            .map((key) => [key, item[key]])
            .filter(([, value]) => value !== undefined)),
    };
    const rawTrafficClass = stringFrom(raw.trafficClass);
    const trafficClass = oneOf(rawTrafficClass, TRAFFIC_CLASS_SET);
    const customerBillable = boolFrom(raw.customerBillable) ?? boolFrom(raw.billable);
    const limitClass = stringFrom(raw.limitClass);
    const upgradePrompt = customerBillable === true ||
        (typeof limitClass === "string" && UPGRADE_LIMIT_CLASSES.has(limitClass));
    const freeButLimited = customerBillable === false &&
        (oneOf(raw.limitProfile, LIMIT_PROFILES) === "customer_usage" ||
            stringFrom(raw.limitClass) === "quota" ||
            trafficClass === "customer_operation");
    return {
        usagePolicyId: stringFrom(raw.usagePolicyId),
        trafficClass,
        ...(rawTrafficClass && !trafficClass
            ? { unknownTrafficClass: rawTrafficClass }
            : {}),
        policySource: oneOf(raw.policySource, POLICY_SOURCES),
        limitProfile: oneOf(raw.limitProfile, LIMIT_PROFILES),
        customerBillable,
        chargeableOutcomes: oneOf(raw.chargeableOutcomes, CHARGEABLE_OUTCOMES),
        meterKey: stringFrom(raw.meterKey),
        cooldownResetAt: numberFrom(raw.resetAt),
        retryAfterSeconds: numberFrom(raw.retryAfterSeconds),
        freeButLimited,
        upgradePrompt,
        creditPrompt: upgradePrompt &&
            (limitClass === "spend" ||
                stringFrom(raw.userAction) === "buy_credits" ||
                stringFrom(raw.devAction)?.includes("credit") === true),
        genericMessage: trafficClass
            ? usagePolicyLabel(trafficClass, customerBillable)
            : "Usage policy unavailable for this operation.",
        raw,
    };
}
function usagePolicyLabel(trafficClass, customerBillable) {
    if (customerBillable)
        return "Billable usage";
    if (trafficClass === "customer_operation")
        return "Free but limited usage";
    if (trafficClass === "control_plane")
        return "Control-plane usage";
    if (trafficClass === "admin_internal")
        return "Internal usage";
    if (trafficClass === "healthcheck")
        return "Healthcheck usage";
    return "Non-billable usage";
}
export function createUsageResource(ctx) {
    async function fetchUsage(range, includeEvents = true, options) {
        // Read-through cached per range (cache.ts): summary/events/snapshot all
        // share it, and a hover-prefetch warms the page's exact request. The
        // cache owns the fetch lifecycle (no per-caller AbortSignal).
        //
        // `includeEvents:false` asks Core to skip the recent-activity feed, which
        // is an R2 SQL scan over the event archive. The summary itself is a
        // Postgres aggregate, so a caller that only renders the quota counter gets
        // it without waiting on the archive. It is a DISTINCT cache key: the two
        // responses differ (one carries `items`), so they must not alias.
        const businessId = requireBusinessId(ctx);
        return cachedRead(ctx, [
            "usage",
            businessId,
            range?.from ?? "",
            range?.to ?? "",
            includeEvents ? "full" : "summary",
        ], () => coreFetch(ctx, {
            method: "GET",
            path: mePath(businessId, "/usage"),
            query: {
                from: range?.from,
                to: range?.to,
                ...(includeEvents ? {} : { events: "false" }),
            },
        }), options);
    }
    function toEvent(i) {
        const dimensions = eventDimensions(i);
        return {
            id: i.id,
            timestamp: i.timestamp,
            operation: i.operation,
            ...(typeof i.route === "string" && i.route ? { route: i.route } : {}),
            apiKeyPrefix: i.apiKeyPrefix ?? null,
            statusCode: i.statusCode ?? null,
            status: i.status,
            type: i.type ?? null,
            latencyMs: i.latencyMs ?? null,
            dimensions,
            usagePolicy: normalizeUsagePolicy(i),
        };
    }
    return {
        async summary(range) {
            // Summary only — never pays for the archive scan.
            return (await fetchUsage(range, false)).summary;
        },
        async events(range) {
            return (await fetchUsage(range)).items.map(toEvent);
        },
        async snapshot(range, opts) {
            const raw = await fetchUsage(range, opts?.includeEvents !== false, opts);
            if (typeof raw.exact !== "boolean" ||
                typeof raw.sampledEvents !== "number" ||
                !("periodStart" in raw) ||
                !("periodEnd" in raw) ||
                (raw.billingBasis !== "requests" && raw.billingBasis !== "usage") ||
                !raw.meterLabels ||
                typeof raw.meterLabels !== "object") {
                throw new FartherShoreError("Invalid usage payload: exact, sampledEvents and period bounds are required");
            }
            return {
                summary: raw.summary,
                meterLabels: normalizeMeterLabels(raw.meterLabels),
                events: raw.items.map(toEvent),
                itemsScope: raw.itemsScope,
                billingBasis: raw.billingBasis,
                exact: raw.exact,
                sampledEvents: raw.sampledEvents,
                periodStart: raw.periodStart,
                periodEnd: raw.periodEnd,
                usagePolicy: raw.items.length
                    ? normalizeUsagePolicy(raw.items[0])
                    : null,
            };
        },
    };
}
