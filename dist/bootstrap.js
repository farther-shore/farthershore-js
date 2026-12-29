// Available-module discovery. `bootstrap()` resolves the business the frontend is
// running for from the portal host — the SAME public endpoint the portal renders
// from — and caches businessId / environmentId / gateway origin on the client so
// every later call knows where to go.
//
// The resolve DTO carries the business's full catalog: the plan list (declared
// kind, recurring fee, trial, min/max spend, structural meters and limit
// rules — NO meter money), business-level meters, and the docs/legal MDX
// origins. `bootstrap()` surfaces ALL of it so a generated or managed
// frontend can render plans/pricing/quotas/docs/legal and a subscribe flow —
// not just an account dashboard.
import { coreFetch } from "./http.js";
import { consumePrimedResolve } from "./boot-primer.js";
import { resolveBootstrapGatewayUrl } from "./config.js";
import { FartherShoreError, FartherShoreNotReadyError, FartherShorePortalAuthorityChangedError, } from "./errors/index.js";
// ── Mappers ───────────────────────────────────────────────────────────────
function mapMeter(m) {
    const key = m.key;
    if (!key || typeof m.display !== "string")
        return null;
    const displayKey = typeof m.displayKey === "string" && m.displayKey !== key
        ? m.displayKey
        : undefined;
    return {
        key,
        ...(displayKey ? { displayKey } : {}),
        // Never fall back to the identity for a renamed meter.
        display: m.display,
        ...(m.unit ? { unit: m.unit } : {}),
        ...(m.aggregation ? { aggregation: m.aggregation } : {}),
    };
}
function mapBranding(p) {
    return {
        displayName: p.displayName ?? p.name,
        iconUrl: p.iconUrl ?? null,
        logoUrl: p.logoUrl ?? null,
        description: p.description ?? null,
    };
}
function mapBusiness(p) {
    const meters = p.meters.map(mapMeter).filter((m) => m !== null);
    return {
        id: p.id,
        slug: p.runtimeHostname.split(".")[0] ?? p.id,
        name: p.name,
        description: p.description ?? null,
        branding: mapBranding(p),
        gatewayHost: p.runtimeHostname,
        portalHost: p.portalHostname,
        docsBaseUrl: p.docsBaseUrl ?? null,
        ...(p.legal ? { legal: p.legal } : {}),
        ...(p.sellerIdentity ? { sellerIdentity: p.sellerIdentity } : {}),
        docsEnabled: p.docsEnabled,
        featuredCompiledPlanId: p.featuredCompiledPlanId ?? null,
        meters,
    };
}
/** The public name of an environment's sign-in strategy. Test personas keep
 *  their name; every other environment signs in on the platform's hosted page
 *  — the platform default, also for an environment that names none. */
function mapAuthStrategy(raw) {
    return raw === "test-personas" ? "test-personas" : "hosted";
}
function mapEnv(e) {
    return {
        id: e.id,
        name: e.name,
        slug: e.slug,
        authStrategy: mapAuthStrategy(e.customerAuthStrategy),
        branch: e.branch ?? null,
        billingMode: e.billingMode ?? null,
    };
}
function mapPlanMeter(m) {
    // Structural only — dimension + aggregation kind. The plan carries NO meter
    // money; rates/allowances come from `fs.billing.getBillPreview()`.
    return {
        dimension: m.dimension,
        ...(m.kind ? { kind: m.kind } : {}),
    };
}
function mapPlanLimit(l) {
    return {
        dimension: l.dimension,
        window: l.window.type === "named"
            ? { type: "named", name: l.window.name }
            : { type: "custom", seconds: l.window.seconds },
        capacity: l.capacity,
        ...(l.enforcement ? { enforcement: l.enforcement } : {}),
    };
}
function mapPricingAmount(a) {
    return {
        num: a.num,
        den: a.den,
        decimal: a.decimal,
        // A reader that drops the flag would present a truncated rate as exact.
        rounded: a.rounded === true,
    };
}
function mapPricingRule(r) {
    const shared = {
        key: r.key,
        measurementKey: r.measurementKey,
        item: r.item ?? null,
        where: r.where ?? [],
    };
    return r.kind === "perUnit"
        ? { ...shared, kind: "perUnit", amount: mapPricingAmount(r.amount) }
        : {
            ...shared,
            kind: "graduated",
            ...(r.accumulation ? { accumulation: r.accumulation } : {}),
            tiers: r.tiers.map((t) => ({
                upTo: t.upTo,
                amount: mapPricingAmount(t.amount),
            })),
        };
}
function mapUsageUnit(u) {
    const label = u.displayName ? { displayName: u.displayName } : {};
    if (u.kind === "credits")
        return { kind: "credits", key: u.key, ...label };
    if (u.kind === "money")
        return { kind: "money", code: u.code, ...label };
    return { kind: "usd", ...label };
}
/** Map the PUBLIC rate card, when Core sent one. Absent means the builder
 *  declared opaque disclosure or the terms could not be verified — both render
 *  as the "priced per the catalog" fallback, never as free. */
function mapPricingDisplay(d) {
    if (!d)
        return null;
    return {
        usageUnit: mapUsageUnit(d.usageUnit),
        families: d.families.map((f) => ({
            key: f.key,
            meterKey: f.meterKey ?? null,
            pricing: f.pricing,
            timing: f.timing ?? null,
            rules: f.rules.map(mapPricingRule),
        })),
    };
}
/** Map the plan's funding terms. Absent on the wire means none. */
function mapFunding(f) {
    return {
        included: (f?.included ?? []).map((g) => ({
            unit: mapUsageUnit(g.unit),
            amount: g.amount,
            cadence: g.cadence,
        })),
        topUps: (f?.topUps ?? []).map((t) => ({
            key: t.key,
            priceCents: t.priceCents,
            grant: { unit: mapUsageUnit(t.grant.unit), amount: t.grant.amount },
        })),
    };
}
/** Map a snake_case wire `PortalPlan` → the camelCase domain {@link Plan}.
 *  INTERNAL helper shared by `resolveBootstrap` (catalog) and the `/me`
 *  account surface (`availablePlans`) — NOT part of the public API. */
export function mapPlan(p) {
    if (!Array.isArray(p.meters)) {
        throw new FartherShoreError("Invalid plan payload: meters is required");
    }
    return {
        id: p.id,
        key: p.key,
        name: p.name,
        description: p.description ?? null,
        floor: p.floor,
        canCharge: p.canCharge,
        fundable: p.fundable,
        billsUsage: p.billsUsage,
        recurringFeeCents: p.recurring_fee_cents,
        // The platform omits `billing_interval` for monthly plans (the default),
        // so absent means "month"; null means the plan has no billing period.
        billingInterval: p.billing_interval === null
            ? null
            : p.billing_interval === "year"
                ? "year"
                : "month",
        // USD-only platform omits `currency` today; default it so the normalized
        // model always carries one.
        currency: p.currency ?? "USD",
        trialDays: p.trialDays,
        ...(p.trialUsage !== undefined ? { trialUsage: p.trialUsage } : {}),
        meters: p.meters.map(mapPlanMeter),
        limits: (p.limits ?? []).map(mapPlanLimit),
        planDetails: p.planDetails ?? [],
        resourceLimits: p.resource_limits ?? {},
        ...(p.offerFingerprint ? { offerFingerprint: p.offerFingerprint } : {}),
        pricingDisplay: mapPricingDisplay(p.pricingDisplay),
        funding: mapFunding(p.funding),
    };
}
/** Map the resolve DTO's declared-resource catalog into the SDK domain type,
 *  enriching each entry with its per-plan numeric `cap`. The cap is NOT on the
 *  catalog wire shape — it lives on each plan's `resource_limits[<name>]`
 *  (the BARE resource name, e.g. `widgets`, NOT `resource:widgets`). We resolve
 *  it from the FEATURED plan when one is set, else the first plan that caps it,
 *  so the catalog carries a sensible default ceiling for display. A `true`
 *  (unlimited) or non-numeric entry leaves `cap` undefined; a resource no plan
 *  caps stays uncapped. The authoritative live cap for the SUBSCRIBER's pinned
 *  plan still comes from `fs.resources(name).count()` (W5.2). */
function mapDeclaredResources(raw, plans, featuredCompiledPlanId) {
    if (!Array.isArray(raw))
        return [];
    const featured = featuredCompiledPlanId
        ? plans.find((p) => p.id === featuredCompiledPlanId)
        : undefined;
    function capFor(name) {
        const fromFeatured = featured?.resourceLimits[name];
        if (typeof fromFeatured === "number")
            return fromFeatured;
        for (const plan of plans) {
            const value = plan.resourceLimits[name];
            if (typeof value === "number")
                return value;
        }
        return undefined;
    }
    return raw
        .filter((r) => !!r && typeof r.name === "string")
        .map((r) => {
        const cap = capFor(r.name);
        return {
            name: r.name,
            ...(r.display ? { display: r.display } : {}),
            scope: r.scope === "subject" ? "subject" : "subscription",
            ...(r.subjectType ? { subjectType: r.subjectType } : {}),
            ...(cap !== undefined ? { cap } : {}),
        };
    });
}
/** Derive coarse resource keys from the resolved business + plans so a
 *  managed frontend can branch on what the business actually offers (instead of
 *  the previously hard-coded empty array).
 *
 *  Read from each plan's billing components (`canCharge`, `billsUsage`), never
 *  from the structural meter list: `plan.meters` carries no money, so a usage
 *  plan priced only through commerce bindings still bills usage, and a free
 *  plan carrying a limits meter does not. */
function deriveAvailableModules(business, plans) {
    const caps = new Set();
    if (plans.length > 0)
        caps.add("plans");
    const billsUsage = plans.some((p) => p.billsUsage);
    if (plans.some((p) => p.canCharge)) {
        caps.add("billing");
    }
    if (billsUsage)
        caps.add("usage-metered");
    if (plans.some((p) => p.limits.some((l) => l.window.type === "named" && l.window.name === "month"))) {
        caps.add("usage-quota");
    }
    if (business.docsBaseUrl)
        caps.add("docs");
    if (Object.keys(business.legal?.documents ?? {}).length > 0)
        caps.add("legal");
    return [...caps];
}
/** Resolve + cache the business/env/gateway onto `ctx`. Safe to call
 *  repeatedly; the client memoizes the result. */
const resolvedScopes = new WeakMap();
export async function resolveBootstrap(ctx, assertCurrent) {
    if (!ctx.portalHost) {
        throw new FartherShoreNotReadyError("no portalHost to bootstrap from — set config.portalHost (or run in a browser).");
    }
    // An HTML boot primer may have started this exact round-trip before the
    // bundle parsed (see boot-primer.ts) — adopt it; else fetch normally.
    const primed = (await consumePrimedResolve(ctx.portalHost));
    const raw = primed ??
        (await coreFetch(ctx, {
            method: "GET",
            path: "/portal/public/resolve",
            query: { host: ctx.portalHost },
            auth: "none",
        }));
    if (typeof raw.schemaVersion !== "number" ||
        !Number.isFinite(raw.schemaVersion)) {
        throw new FartherShoreError("Invalid bootstrap payload: schemaVersion is required");
    }
    const rawBusiness = raw.business;
    if (typeof rawBusiness.docsEnabled !== "boolean" ||
        !Array.isArray(rawBusiness.meters) ||
        !Array.isArray(rawBusiness.declaredResources) ||
        !Array.isArray(raw.plans)) {
        throw new FartherShoreError("Invalid bootstrap payload: docsEnabled, meters, declaredResources and plans are required");
    }
    const business = mapBusiness(rawBusiness);
    const environment = raw.environment ? mapEnv(raw.environment) : null;
    const plans = raw.plans.map(mapPlan);
    // This synchronous commit must still belong to the caller's current
    // bootstrap revision, before any context or first accepted scope changes.
    assertCurrent();
    const previous = resolvedScopes.get(ctx);
    const environmentId = environment?.id ?? null;
    if ((ctx.businessId !== null && ctx.businessId !== business.id) ||
        (ctx.environmentId !== null && ctx.environmentId !== environmentId) ||
        (previous &&
            (previous.businessId !== business.id ||
                previous.environmentId !== environmentId))) {
        throw new FartherShorePortalAuthorityChangedError();
    }
    resolvedScopes.set(ctx, { businessId: business.id, environmentId });
    // Cache routing facts for subsequent calls (config values still win).
    ctx.businessId = ctx.businessId ?? business.id;
    if (environment)
        ctx.environmentId = ctx.environmentId ?? environment.id;
    ctx.gatewayUrl = resolveBootstrapGatewayUrl(ctx, `https://${business.gatewayHost}`);
    return {
        schemaVersion: raw.schemaVersion,
        business,
        environment,
        branding: business.branding,
        plans,
        frontendReleaseHash: raw.frontendReleaseHash ?? null,
        availableModules: deriveAvailableModules(business, plans),
        declaredResources: mapDeclaredResources(rawBusiness.declaredResources, plans, business.featuredCompiledPlanId),
    };
}
