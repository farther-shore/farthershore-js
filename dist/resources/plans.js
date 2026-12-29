// The plans/catalog + purchase surface. `fs.plans.list()` returns the product's
// available plans (from bootstrap — the same DTO the portal renders from), and
// `fs.plans.subscribe()` starts checkout: paid plans return a Stripe Checkout
// URL the caller navigates to; free plans activate the subscriber directly and
// return the created subscriber (no URL).
//
// This is the ONLY purchase path the SDK exposes — it POSTs to the existing core
// endpoint `/portal/businesses/:businessId/me/checkout-session`, the same route the
// SSR portal uses.
import { coreFetch } from "../http.js";
import { assertIdentity, bustEntitlementCaches } from "../cache.js";
import { storeAutoApiKey } from "../auto-key.js";
import { requireBusinessId, mePath } from "./_shared.js";
import { mapPlan } from "../bootstrap.js";
/** The pending move an answer carries (`subscription.scheduledTransition` on
 *  a checkout answer, `scheduledTransition` on a subscription), or null. */
export function scheduledTransitionOf(subscription) {
    if (!subscription || typeof subscription !== "object")
        return null;
    const raw = subscription
        .scheduledTransition;
    if (!raw || typeof raw !== "object")
        return null;
    const move = raw;
    const text = (value) => (typeof value === "string" ? value : null);
    return {
        compiledPlanId: text(move.compiledPlanId),
        effectiveAt: text(move.effectiveAt),
        kind: text(move.kind),
    };
}
// Maps the raw wire subscriber to the SDK's public subscriber shape
// (businessId) — see the FS-WIRE comment below for the wire field it reads.
function mapSubscriber(
// FS-WIRE: core serializes this as businessId (route param is businessId); mapped to the SDK's businessId here.
raw) {
    if (!raw)
        return undefined;
    // FS-WIRE: core serializes this as businessId (route param is businessId); mapped to the SDK's businessId here.
    return { id: raw.id, businessId: raw.businessId ?? null, status: raw.status };
}
export function createPlansResource(ctx, ensureBootstrap) {
    return {
        async list(options) {
            return (await ensureBootstrap(options)).plans;
        },
        async getPlanOffers() {
            const businessId = requireBusinessId(ctx);
            // Core returns the PortalPlan WIRE shape (snake_case). Map each offer's
            // plan through the same normalizer as list()/bootstrap so consumers get
            // the SDK Plan model (recurringFeeCents, billingInterval, presenter-ready).
            const raw = await coreFetch(ctx, {
                method: "GET",
                path: mePath(businessId, "/plan-offers"),
            });
            return raw.map((offer) => ({
                compiledPlanId: offer.compiledPlanId,
                plan: mapPlan({
                    ...offer.plan,
                    offerFingerprint: offer.offerFingerprint,
                }),
                offerFingerprint: offer.offerFingerprint,
            }));
        },
        async subscribe(input) {
            const businessId = requireBusinessId(ctx);
            const generation = ctx.identityVersion;
            const scope = { businessId, environmentId: ctx.environmentId };
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/checkout-session"),
                query: input.organizationId
                    ? { organizationId: input.organizationId }
                    : undefined,
                body: {
                    compiledPlanId: input.compiledPlanId,
                    organizationId: input.organizationId ?? undefined,
                    successUrl: input.successUrl,
                    cancelUrl: input.cancelUrl,
                    offerFingerprint: input.offerFingerprint,
                },
            });
            // W6.3 — subscribe can move the subscriber's entitlement (free-plan
            // inline activation, or a returning checkout). Bust BOTH the read cache
            // AND the gateway context token (this path previously busted neither) so
            // the next read + next feature call reflect the new entitlement.
            //
            // NOT when the answer is a checkout page to leave for: nothing has
            // changed yet (the return from checkout reconciles), and the wake
            // re-runs every mounted read, which re-renders the page that asked. That
            // ended the plan flow's operation before it could follow the link, so
            // "Upgrade" spun and stayed on the billing page.
            assertIdentity(ctx, generation);
            if (!raw.url)
                bustEntitlementCaches(ctx);
            const scheduledTransition = scheduledTransitionOf(raw.subscription);
            // M6 — AUTO-stash the one-time onboarding key so the developer wires
            // NOTHING: <AutoKeyBanner/> reveals it from this client
            // only, bound to the scope captured before the request.
            storeAutoApiKey(ctx, raw.autoApiKey, scope);
            return {
                ...(raw.url ? { url: raw.url } : {}),
                ...(raw.subscriber
                    ? { subscriber: mapSubscriber(raw.subscriber) }
                    : {}),
                ...(raw.checkoutAttemptId
                    ? { checkoutAttemptId: raw.checkoutAttemptId }
                    : {}),
                ...(raw.autoApiKey ? { autoApiKey: raw.autoApiKey } : {}),
                // Partial-success: the sub activated but the first-key mint failed —
                // surface it rather than silently dropping the signal.
                ...(raw.autoApiKeyError
                    ? { autoApiKeyError: raw.autoApiKeyError }
                    : {}),
                ...(scheduledTransition ? { scheduledTransition } : {}),
            };
        },
        async startOnboarding(input = {}) {
            const businessId = requireBusinessId(ctx);
            const generation = ctx.identityVersion;
            const scope = { businessId, environmentId: ctx.environmentId };
            const raw = await coreFetch(ctx, {
                method: "POST",
                path: `/portal/businesses/${encodeURIComponent(businessId)}/onboarding`,
                query: input.organizationId
                    ? { organizationId: input.organizationId }
                    : undefined,
                body: {
                    compiledPlanId: input.compiledPlanId,
                    organizationId: input.organizationId ?? undefined,
                    successUrl: input.successUrl,
                    cancelUrl: input.cancelUrl,
                    offerFingerprint: input.offerFingerprint,
                },
            });
            const autoApiKey = raw?.autoApiKey ?? null;
            assertIdentity(ctx, generation);
            bustEntitlementCaches(ctx);
            // M6 — auto-stash for <AutoKeyBanner/> (the onboarding path, symmetric with
            // subscribe()). normalizeAutoApiKey inside the store handles the
            // string | { secret } shapes; a null is a no-op.
            storeAutoApiKey(ctx, autoApiKey, scope);
            return {
                checkoutUrl: raw?.checkoutUrl ??
                    raw?.url ??
                    null,
                subscriber: raw?.subscriber,
                autoApiKey,
                // Surface the partial-success first-key failure consistently with
                // subscribe() instead of swallowing it.
                autoApiKeyError: raw?.autoApiKeyError ?? null,
                scheduledTransition: scheduledTransitionOf(raw?.subscription),
                raw,
            };
        },
    };
}
