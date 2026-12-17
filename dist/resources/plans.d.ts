import type { ReadOptions } from "../cache.js";
import { type ClientContext } from "../config.js";
import type { AutoApiKeyError, Bootstrap, OnboardingResult, Plan } from "../types.js";
/** Input to `subscribe()`. `compiledPlanId` is the `Plan.id` (immutable
 *  CompiledPlan pointer). */
export interface SubscribeInput {
    /** The plan to subscribe to — pass `plan.id`. */
    compiledPlanId: string;
    /** Owning org for org-owned subscriptions (forwarded as the
     *  `organizationId` query + header). */
    organizationId?: string | null;
    /** Where the subscriber is sent after a successful paid checkout. */
    successUrl?: string;
    /** Where the subscriber is sent if they abandon checkout. */
    cancelUrl?: string;
    /** OPTIONAL price confirmation: the `offerFingerprint` from
     *  `getPlanOffers()`. Checks that the price the customer saw is still the
     *  price they will be charged before checkout starts. When provided and the
     *  plan's pricing changed since the offer was rendered, the request fails with
     *  409 PLAN_OFFER_CHANGED (typed as `FartherShorePlanOfferChangedError`) and
     *  creates NO session — catch it, refetch offers, and re-present the price.
     *  Omit for today's unguarded behavior. */
    offerFingerprint?: string;
}
/** Input to `startOnboarding()`. Unlike direct checkout, the plan is optional:
 * omitting it asks Core to select the business's single declared zero-price
 * plan. This is the safest zero-price onboarding path because a client cannot
 * accidentally name a billable plan. */
export interface StartOnboardingInput extends Omit<SubscribeInput, "compiledPlanId"> {
    compiledPlanId?: string;
}
/** One entry from `getPlanOffers()` — a currently-purchasable plan version. */
export interface PlanOffer {
    /** The immutable CompiledPlan version id (equals `plan.id`). */
    compiledPlanId: string;
    /** The plan, in the same wire shape as `list()` / the portal catalog. */
    plan: Plan;
    /** The billing fingerprint of THIS plan version's economic content. Pass it
     *  to `subscribe()` / `startOnboarding()` as `offerFingerprint` to get a
     *  409 PLAN_OFFER_CHANGED instead of a silent price change. */
    offerFingerprint: string;
}
/** Result of `subscribe()`. For a PAID plan, `url` is the hosted checkout URL to
 *  navigate to. For a FREE plan, there is no `url` — the subscriber was
 *  activated directly and `subscriber` describes the new row. */
export interface SubscribeResult {
    /** Hosted checkout URL (paid plans only). Undefined for free activations. */
    url?: string;
    /** The activated subscriber (free plans only). Undefined for paid checkout. */
    subscriber?: {
        id: string;
        businessId?: string | null;
        status: string;
    };
    /** Server-side checkout-attempt id, when returned. */
    checkoutAttemptId?: string;
    /** Best-effort initial API key minted on free-plan activation, when present. */
    autoApiKey?: string;
    /** Set when the subscriber activated but the first-key mint FAILED — surfaced
     *  (not swallowed) so the caller can prompt a manual key creation. */
    autoApiKeyError?: AutoApiKeyError;
    /** Set when the choice takes effect at the end of the current period
     *  instead of now (a move to a cheaper plan): nothing has changed yet. */
    scheduledTransition?: ScheduledPlanTransition;
}
/** A plan move that waits for the end of the current period. */
export interface ScheduledPlanTransition {
    /** The plan the subscription moves to, or null for a cancellation. */
    compiledPlanId: string | null;
    /** ISO 8601 instant the move takes effect, when known. */
    effectiveAt: string | null;
    /** The kind of move (`DOWNGRADE`, `UPGRADE`, `SIDEGRADE` or `CANCEL`). */
    kind: string | null;
}
/** The pending move an answer carries (`subscription.scheduledTransition` on
 *  a checkout answer, `scheduledTransition` on a subscription), or null. */
export declare function scheduledTransitionOf(subscription: unknown): ScheduledPlanTransition | null;
export interface PlansResource {
    /** The product's available plans (resolved via bootstrap). Empty when the
     *  product has no published, self-serve plans. */
    list(): Promise<Plan[]>;
    /** The currently-purchasable plan versions for the signed-in subscriber
     *  (including their pinned plan version), each with the `offerFingerprint`
     *  to echo back at `subscribe()` for price-change consent. Unlike `list()`,
     *  this is a live core read (not bootstrap-cached). */
    getPlanOffers(): Promise<PlanOffer[]>;
    /** Start checkout for a plan. Paid → `{ url }` (navigate to checkout). Free →
     *  `{ subscriber }` (activated directly). Pass `offerFingerprint` (from
     *  `getPlanOffers()`) to fail 409 PLAN_OFFER_CHANGED on a stale price. */
    subscribe(input: SubscribeInput): Promise<SubscribeResult>;
    /** The dashboard onboarding path (`POST /onboarding`) the SSR portal's
     *  onboarding view uses. Differs from `subscribe()`: paid plans return
     *  `checkoutUrl` (not `url`), and free activations may include a one-time
     *  `autoApiKey` (drives the auto-created-key banner). */
    startOnboarding(input?: StartOnboardingInput): Promise<OnboardingResult>;
}
export declare function createPlansResource(ctx: ClientContext, ensureBootstrap: (options?: ReadOptions) => Promise<Bootstrap>): PlansResource;
