import type { FartherShoreClient } from "../client.js";
import { type PlanRequiredNotices } from "../format/catalog-display.js";
import { type PlanChangeDirection } from "../format/plan-transition.js";
import { type StartOnboardingInput } from "../resources/plans.js";
import type { OnboardingResult, Plan } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the plans flow offers. */
export declare const plansActions: Readonly<{
    readonly checkout: {
        readonly input: {
            readonly successUrl: {
                readonly type: "string";
                readonly description: "Where to return after a paid checkout. Defaults to the site root.";
            };
            readonly cancelUrl: {
                readonly type: "string";
                readonly description: "Where to return when checkout is abandoned. Defaults to the site root.";
            };
            readonly afterActivation: {
                readonly type: "string";
                readonly description: "What to do when a free plan activates in place: \"reload\" (the default) reloads the page, \"stay\" leaves it to you.";
            };
            readonly planId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The plan's id.";
            };
        };
        readonly label: "Subscribe";
        readonly requires: readonly ["purchase"];
    };
    readonly changePlan: {
        readonly input: {
            readonly planId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The plan's id.";
            };
        };
        readonly label: "Change plan";
        readonly requires: readonly ["purchase"];
    };
    readonly startOnboarding: {
        readonly input: {
            readonly organizationId: {
                readonly type: "string";
                readonly description: "The organization the subscription is for. Omit for the customer's default subscription.";
            };
            readonly successUrl: {
                readonly type: "string";
                readonly description: "Where to return after a paid checkout. Defaults to the current page.";
            };
            readonly cancelUrl: {
                readonly type: "string";
                readonly description: "Where to return when checkout is abandoned. Defaults to the current page.";
            };
            readonly planId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The plan's id.";
            };
        };
        readonly label: "Get started";
        readonly requires: readonly ["purchase"];
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type PlansAction = ActionName<typeof plansActions>;
/** Every `Plans.*` part and the state attributes it emits. */
export declare const plansParts: import("./index.js").PartsDefinition<{
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly empty: readonly ["reason"];
    readonly "action-error": readonly ["code"];
    readonly grid: readonly ["count", "status"];
    readonly card: readonly ["featured", "pending", "variant"];
    readonly badge: readonly [];
    readonly billing: readonly [];
    readonly name: readonly [];
    readonly description: readonly [];
    readonly price: readonly ["auto"];
    readonly trial: readonly [];
    readonly features: readonly [];
    readonly "purchase-notice": readonly ["auto"];
    readonly "checkout-button": readonly ["disabled", "pending", "featured"];
    readonly "change-button": readonly ["disabled", "pending", "direction"];
    readonly "change-note": readonly [];
    readonly "start-button": readonly ["disabled", "pending", "inert"];
    readonly "limit-card": readonly ["status"];
    readonly "limit-message": readonly [];
    readonly "choose-prompt": readonly ["reason"];
    readonly "choose-title": readonly [];
    readonly "choose-message": readonly [];
    readonly "choose-link": readonly [];
    readonly "choose-button": readonly [];
}>;
/** Stable codes for this flow's failures. */
export type PlansErrorCode = "load_failed" | "checkout_failed" | "change_failed" | "start_failed";
/** Every string the plan surfaces show. Override any of them through `copy`
 *  on a `Plans` root or `usePlansFlow({ copy })`. */
export interface PlansCopy {
    loading: string;
    /** The featured badge on a plan-table card. */
    featuredBadge: string;
    /** The featured chip on a pricing card. */
    featuredChip: string;
    /** The trial line; `usage` is how the trial treats usage, given only on a
     *  plan that charges for usage. */
    trial: (days: number, usage?: "capped" | "unlimited") => string;
    usagePriced: string;
    /** The words before the docs link when a plan withholds its rates. */
    usagePricedSeeDocs: string;
    seeDocs: string;
    checkoutFree: string;
    checkout: (planName: string) => string;
    activating: string;
    redirecting: string;
    startingUpgrade: string;
    schedulingChange: string;
    emptyOnFreePlan: string;
    emptyOnlyFreePlan: string;
    empty: string;
    limitTitle: string;
    limitUnavailable: string;
    /** The onboarding rail's button for a plan that activates in place. */
    startFree: (planName: string) => string;
    startActivating: string;
    startRedirecting: string;
    /** The onboarding rail's note when no plan is offered. */
    startEmpty: string;
    choosePlan: string;
    choosePlanFor: (action: string) => string;
    choosePaused: string;
    choosePausedNote: string;
    chooseEndedNote: string;
    chooseNoPlanForAction: string;
    chooseNoPlan: string;
    /** Text for a failure code. Replaces the default message. */
    errors: Partial<Record<PlansErrorCode, string>>;
}
export declare const plansCopy: PlansCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolvePlansCopy(overrides?: Partial<PlansCopy>): PlansCopy;
/** One plan on offer, with everything a control needs already worked out. */
export interface PlanOffer {
    readonly plan: Plan;
    readonly id: string;
    /** Its position among the plans shown. */
    readonly index: number;
    readonly featured: boolean;
    /** The plan can never charge: it activates in place, with no checkout. */
    readonly neverCharges: boolean;
    /** The text of each notice required before buying or switching to it. */
    readonly notices: PlanRequiredNotices;
    /** How a move to this plan from the current plan reads. */
    readonly change: {
        readonly direction: PlanChangeDirection;
        /** False when the move lands at the end of the billing period. */
        readonly immediate: boolean;
        readonly label: string;
        readonly timingNote: string | null;
    };
}
/** Why no plan is on offer. */
export type PlansEmptyReason = "onFreePlan" | "onlyFreePlan" | "none";
export interface PlansData {
    /** The plans on offer, in display order. */
    readonly plans: readonly PlanOffer[];
    /** Set when `plans` is empty and the catalog has loaded. */
    readonly emptyReason: PlansEmptyReason | null;
}
/** What the last finished action led to. */
export interface PlansOutcome {
    /** `redirecting`: the browser is leaving for checkout, nothing is complete
     *  yet. `activated`: a free plan started in place. `changed`: the plan
     *  change completed in place. `scheduled`: the move takes effect at the end
     *  of the current period (`effectiveAt`); the current plan stays until then. */
    readonly kind: "redirecting" | "activated" | "changed" | "scheduled";
    readonly planId: string;
    /** For `scheduled`: the ISO 8601 instant the move takes effect, when known. */
    readonly effectiveAt?: string | null;
    /** After `startOnboarding` activated a plan: the first API key created
     *  for the customer, if any. Show it once and never put it in a URL. */
    readonly autoApiKey?: unknown;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), an action in flight (`checkingOut` / `changing`),
 * `loading`, `error`, `empty`, `idle`.
 */
export type PlansStatus = "closed" | "checkingOut" | "changing" | "loading" | "error" | "empty" | "idle";
export interface PlansSnapshot extends FlowSnapshot<PlansStatus, PlansData, PlansAction> {
    /** Per action, the notices it requires (see each plan's `notices`). */
    readonly requires: Readonly<Record<PlansAction, readonly string[]>>;
    /** The plan the last failed action was for. */
    readonly errorPlanId: string | null;
    /** The error the last failed action raised, as the SDK raised it — check
     *  its `code` to recover from a specific failure. `errors.action` carries
     *  the words to show. */
    readonly failure: unknown;
    readonly outcome: PlansOutcome | null;
}
export type PlansFlow = Flow<PlansSnapshot, typeof plansActions> & {
    /** Replace what the host supplies (plans, the current plan, the featured
     *  plan). Fields left out fall back to their defaults. */
    setInput(input: PlansInput): void;
};
/** What the host tells the flow. All optional. */
export interface PlansInput {
    /** The public catalog read, when the host already has it. Omit it and the
     *  flow reads `fs.plans.list()` itself. */
    catalog?: {
        plans: readonly Plan[] | null | undefined;
        loading: boolean;
        error: unknown;
    };
    /** Eligibility-scoped plans (for example `/me.availablePlans`). Shown
     *  instead of the public catalog. */
    plans?: readonly Plan[];
    /** The customer's current plan. When given, every plan except this one is
     *  offered; when omitted, every plan except the free floor. */
    currentPlan?: Plan | null;
    /** The plan to feature. `null` / omitted features the second of several
     *  unless `featureFallback` is false. */
    featuredPlanId?: string | null;
    /** With no `featuredPlanId`, feature the second of several plans.
     *  @default true */
    featureFallback?: boolean;
    /** `"all"` offers exactly the plans given, with no filtering.
     *  @default "selectable" */
    show?: "selectable" | "all";
}
/** The little of the browser the flow needs, so it can run anywhere. */
export interface PlansBrowser {
    origin(): string;
    href(): string | undefined;
    redirect(url: string): void;
    reload(): void;
}
/** What `startOnboarding` calls. */
export type StartOnboarding = (input: StartOnboardingInput) => Promise<Pick<OnboardingResult, "checkoutUrl" | "autoApiKey" | "scheduledTransition">>;
export interface CreatePlansFlowOptions {
    /** The client. Without one the flow only offers the plans it is given and
     *  `startOnboarding` (through `startOnboarding` below). */
    fs?: FartherShoreClient;
    /** Replaces `fs.plans.startOnboarding`. */
    startOnboarding?: StartOnboarding;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
    input?: PlansInput;
    /** Replaces `window.location` (tests, non-browser hosts). */
    browser?: PlansBrowser;
    /** What the flow currently acts on. Defaults to the client's business and
     *  organization. Under another value a late answer is dropped and never
     *  navigated to. */
    scope?: () => unknown;
}
/** @internal Pure seam for the managed checkout-return marker. */
export declare function checkoutSuccessUrlForPlan(currentUrl: string, successUrl: string | undefined, planCanCharge: Plan["canCharge"]): string;
/** @internal Pure seam for organization-scoped checkout destinations. */
export declare function checkoutReturnUrl(currentUrl: string, requestedUrl: string | undefined, organizationId: string | null, checkoutSucceeded: boolean): string;
/**
 * Floor activation can omit its catalog snapshot only when the catalog has
 * exactly one floor plan: Farther Shore then enrols on the business's
 * current floor transactionally. Anything else keeps the card the customer actually chose.
 *
 * @internal Pure seam for onboarding plan selection.
 */
export declare function onboardingCompiledPlanIdForSelection(selectedPlan: Pick<Plan, "id" | "floor">, catalog: readonly Pick<Plan, "id" | "floor">[]): string | undefined;
/** The plans a surface offers, before they are decorated. Exported for the
 *  provider-free `Plans.Display`. */
export declare function selectOfferedPlans(source: readonly Plan[], input: Pick<PlansInput, "currentPlan" | "show">): Plan[];
/** Decorate plans as offers. Pure; shared with `Plans.Display`. */
export declare function toPlanOffers(plans: readonly Plan[], input: Pick<PlansInput, "currentPlan" | "featuredPlanId" | "featureFallback">): PlanOffer[];
/**
 * Create the plans flow for one client and scope.
 *
 * ```ts
 * const flow = createPlansFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * const [offer] = flow.getSnapshot().data.plans;
 * show(offer.notices.purchase); // required before the purchase starts
 * await flow.actions.checkout({ planId: offer.id });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `usePlansFlow()`.
 */
export declare function createPlansFlow(options: CreatePlansFlowOptions): PlansFlow;
