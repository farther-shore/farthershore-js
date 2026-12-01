import { type ReactNode, type Ref } from "react";
import { type LimitExceededError } from "../../errors/index.js";
import { type PlanOffer, type PlansCopy, type PlansFlow } from "../../flows/plans.js";
import { type PlansFlowState } from "../../react/use-plans-flow.js";
import { type UpgradeTarget } from "../../react/use-upgrade.js";
import type { Plan } from "../../types.js";
import { type PartProps, type PartStateValue } from "./part.js";
/** The upgrade that resolves a limit error, under `<Plans.Offer limit>`. */
interface LimitScope {
    loading: boolean;
    target: UpgradeTarget | null;
    dimensionLabel: string;
}
/** What every `Plans` part reads. Under `Plans.Display` there is no flow:
 *  `flow` and `actions` are `null` and every `can` is false. */
export type PlansPartsState = Omit<PlansFlowState, "flow" | "actions"> & {
    flow: PlansFlow | null;
    actions: PlansFlow["actions"] | null;
    limit: LimitScope | null;
};
/** Which class family a card and its parts emit: `"table"` (`fs-plan*`),
 *  `"pricing"` (`site-plancard*`) or `"rail"` (`app-plancard*`, the
 *  onboarding rail). */
export type PlansCardVariant = "table" | "pricing" | "rail";
type RootChildren = ReactNode | ((plans: PlansPartsState) => ReactNode);
interface CommonRootProps {
    /** The parts, or a function given the flow state for wrapper markup that
     *  depends on it. */
    children?: RootChildren;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<PlansCopy>;
}
export interface PlansRootProps extends CommonRootProps {
    /** Use this flow instead of creating one — the `flow` a `usePlansFlow()`
     *  call returned. Its plans and current plan then come from that call. */
    flow?: PlansFlow;
    /** Eligibility-scoped plans, for example `/me.availablePlans`. When
     *  omitted, the public catalog is used. */
    plans?: readonly Plan[];
    /** The customer's current plan. When given, every plan except this one is
     *  offered; when omitted, every plan except the free one. */
    currentPlan?: Plan | null;
    /** The plan to feature. Defaults to the one your business configured. */
    featuredPlanId?: string | null;
    /** Shown instead when the member may not see the plans. By default the
     *  `plans_table` access setting decides. */
    denied?: ReactNode;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The top of a plan-table arrangement. It runs the plans flow (or takes
 * one) and provides it to every part below, behind a contained error notice
 * and the `plans_table` access check. It renders no element of its own.
 */
declare function Root({ denied, crashed, ...rest }: PlansRootProps): import("react").JSX.Element;
declare namespace Root {
    var displayName: string;
}
export interface PlansOfferProps extends CommonRootProps {
    flow?: PlansFlow;
    /** Exactly the plans to offer (no filtering). */
    plans?: readonly Plan[];
    /** Offer the cheapest plan that resolves this limit error instead; see
     *  `Plans.LimitCard`. */
    limit?: LimitExceededError;
    /** The customer's current plan, so a change can say whether it is an
     *  upgrade and when it takes effect. */
    currentPlan?: Plan | null;
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * A root for plans you name yourself: a plan-change button for one plan, or
 * the upgrade that resolves a limit (`limit`). It has no access setting of
 * its own — the change button checks the member's permission.
 */
declare function Offer({ crashed, ...rest }: PlansOfferProps): import("react").JSX.Element;
declare namespace Offer {
    var displayName: string;
}
export interface PlansDisplayProps extends CommonRootProps {
    /** The plans to present. */
    plans: readonly Plan[];
    /** The plan to feature. `null` / omitted features the second of several. */
    featuredPlanId?: string | null;
}
/**
 * A root that only presents the plans you pass: no provider, no data, no
 * actions, safe to render on the server. Put your own call to action in the
 * card. `Plans.CheckoutButton` and `Plans.ChangeButton` need a `Plans.Root`
 * or `Plans.Offer` instead.
 */
declare function Display({ plans, featuredPlanId, copy, children }: PlansDisplayProps): import("react").JSX.Element;
declare namespace Display {
    var displayName: string;
}
/** `"rail"` is the onboarding rail's alert; `"table"` (the default) the
 *  plan table's note. */
type ListVariant = "table" | "rail";
type ListOwn = {
    variant?: ListVariant;
};
type GridOwn = ListOwn & {
    /** Renders one plan. Defaults to `<Plans.Card planId={offer.id} />` (with
     *  `variant="rail"` on the rail). */
    children?: (offer: PlanOffer) => ReactNode;
};
type GridProps = Omit<PartProps<"div", Record<string, PartStateValue>>, "children"> & GridOwn & {
    ref?: Ref<HTMLElement>;
};
type Skinned<Own extends object = Record<never, never>> = (props: PartProps<"div", Record<string, PartStateValue>, Own> & {
    ref?: Ref<HTMLElement>;
}) => ReactNode;
export interface PlansPlanProps {
    /** The plan the parts inside are for. */
    planId: string;
    /** The class family the parts inside emit. @default "table" */
    variant?: PlansCardVariant;
    children?: ReactNode;
}
/**
 * Scopes plan-level parts to one plan without rendering an element — for a
 * lone button outside a card. `Plans.Card` is this plus the card element.
 */
declare function PlanScopeProvider({ planId, variant, children, }: PlansPlanProps): import("react").JSX.Element | null;
declare namespace PlanScopeProvider {
    var displayName: string;
}
type CardOwn = {
    /** The plan this card presents. */
    planId: string;
    /** The class family: `"table"` (`fs-plan*`), `"pricing"`
     *  (`site-plancard*`) or `"rail"` (`app-plancard*`). @default "table" */
    variant?: PlansCardVariant;
};
type PriceOwn = {
    /**
     * Show the price only when no other `Plans.Price` for this plan is placed
     * under the root, and never for a plan that cannot charge. For a button
     * that must state the exact price before it is clicked but may also sit
     * inside a card that already shows it.
     */
    unlessShown?: boolean;
};
type FeaturesOwn = {
    /** The "see the docs" link shown when a usage-priced plan withholds its
     *  rates (pricing cards). Defaults to a plain link to `/docs`. */
    docsLink?: ReactNode;
};
/** How an action part treats the purchase notice. */
type NoticeOwn = {
    /**
     * `"shown-elsewhere"` says you present this plan's purchase terms your own
     * way, so the button does not add them. Leave it out and the button shows
     * the notice itself whenever no `Plans.PurchaseNotice` is mounted for the
     * plan.
     */
    purchaseNotice?: "shown-elsewhere";
};
type CheckoutOwn = {
    /** Where to return after a paid checkout. Defaults to the site root. */
    successUrl?: string;
    /** Where to return when checkout is abandoned. Defaults to the site root. */
    cancelUrl?: string;
    /** Called when a free plan activates in place. Without it the page
     *  reloads. Never called before a redirect to checkout. */
    onActivated?: (plan: Plan) => void;
    /** Called when the plan starts at the end of the current billing period
     *  instead of now (nothing has changed yet), with the instant it takes
     *  effect when known. */
    onScheduled?: (plan: Plan, effectiveAt: string | null) => void;
};
type ChangeOwn = {
    /** Overrides the label, which otherwise names the plan and whether the
     *  move is an upgrade or a switch. */
    label?: string;
    /** Called after a change that completed in place (never before a redirect
     *  to checkout). */
    onChanged?: (plan: Plan) => void;
    /** Called when the change waits for the end of the current period (a move
     *  to a cheaper plan): the current plan stays until `effectiveAt`. */
    onScheduled?: (plan: Plan, effectiveAt: string | null) => void;
};
type StartOwn = {
    /** The organization the subscription is for; `null` / omitted is the
     *  customer's default subscription. Also added to the return URLs. */
    organizationId?: string | null;
    /** Where to return after a paid checkout. Defaults to the current page. */
    successUrl?: string;
    /** Where to return when checkout is abandoned. Defaults to the current
     *  page. */
    cancelUrl?: string;
    /** Called when the plan activated in place (no checkout). */
    onActivated?: () => void;
    /** Called when the plan starts at the end of the current billing period
     *  instead of now (nothing has changed yet), with the instant it takes
     *  effect when known. */
    onScheduled?: (effectiveAt: string | null) => void;
    /** Receives the first API key created when the plan activated, if any.
     *  Show it once and never put it in a URL. */
    onAutoApiKey?: (autoApiKey: unknown) => void;
    /** Called when starting the plan failed, with words to show and the error
     *  as raised (check its `code` to recover from a specific failure). */
    onError?: (message: string, error: unknown) => void;
};
export interface PlansOnboardingProps extends CommonRootProps {
    /** The plans to offer, in display order. All of them are offered. */
    plans: readonly Plan[];
    /** The plan to feature. Nothing is featured when omitted. */
    featuredPlanId?: string | null;
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * A root for choosing a first plan: exactly the plans you pass, each started
 * with `Plans.StartButton`. It has no access setting and checks no
 * permission — the platform decides who may start a first subscription — and
 * a read-only gate disables the buttons.
 */
declare function Onboarding({ crashed, ...rest }: PlansOnboardingProps): import("react").JSX.Element;
declare namespace Onboarding {
    var displayName: string;
}
export interface PlansChoosePromptProps {
    /** Link to your plan picker. */
    href?: string;
    /** Called when "Choose a plan" is clicked, so your router can navigate.
     *  With `href` it handles plain left-clicks only; without `href` the
     *  prompt renders a button. */
    onChoosePlan?: () => void;
    /** The action that needs a plan, such as "create API keys". */
    action?: string;
    /** Replace any of the default strings. */
    copy?: Partial<PlansCopy>;
    className?: string;
    /** The parts inside. Defaults to the title, message and link. */
    children?: ReactNode;
}
/**
 * A card asking a customer without a plan to choose one: its own root. It
 * renders nothing once the customer has access, and says so when their plan
 * has ended or their access is paused.
 */
declare function ChoosePrompt(props: PlansChoosePromptProps): import("react").JSX.Element;
declare namespace ChoosePrompt {
    var displayName: string;
}
type LimitOwn = {
    /** Called with the chosen upgrade after a change that completed in place. */
    onUpgraded?: (target: UpgradeTarget) => void;
};
/**
 * Plan cards, checkout and plan change as parts you arrange yourself. Put
 * them under `Plans.Root` (the plan table), `Plans.Offer` (plans you name,
 * or the upgrade for a limit error) or `Plans.Display` (presentation only).
 * Every part takes `className`, DOM props, a ref and `render` to swap its
 * element, and carries `data-slot="plans-<part>"` plus its state as `data-*`
 * attributes.
 *
 * The purchase notice travels with the action: leave `Plans.PurchaseNotice`
 * out and the checkout, change or start button shows it. `<PlansTable>`,
 * `<PricingPlanCard>`, `<UpgradePrompt>` and `<FsOnboardingPlanRail>` are
 * arrangements of these parts.
 *
 * @category Billing
 * @example Plan cards with your own layout
 * ```tsx
 * import { Plans } from "@farthershore/farthershore-js/components";
 *
 * export function MyPlans() {
 *   return (
 *     <Plans.Root>
 *       <Plans.Loading />
 *       <Plans.Error />
 *       <Plans.Empty />
 *       <Plans.ActionError />
 *       <Plans.Grid>
 *         {(offer) => (
 *           <Plans.Card planId={offer.id}>
 *             <Plans.Name />
 *             <Plans.Price />
 *             <Plans.Features />
 *             <Plans.CheckoutButton />
 *             <Plans.PurchaseNotice className="fine-print" />
 *           </Plans.Card>
 *         )}
 *       </Plans.Grid>
 *     </Plans.Root>
 *   );
 * }
 * ```
 */
export declare const Plans: {
    Root: typeof Root;
    Offer: typeof Offer;
    Display: typeof Display;
    Loading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Empty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children" | "variant"> & ListOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActionError: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children" | "variant"> & {
        /** `"inline"` (the default) is the alert above a plan grid; `"note"`
         *  is the note beside a single button. */
        variant?: "inline" | "note";
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Grid: (props: GridProps) => ReactNode;
    Plan: typeof PlanScopeProvider;
    Card: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | keyof CardOwn> & CardOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Badge: Skinned<Record<never, never>>;
    Billing: Skinned<Record<never, never>>;
    Name: Skinned<Record<never, never>>;
    Description: Skinned<Record<never, never>>;
    Price: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "unlessShown"> & PriceOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Trial: Skinned<Record<never, never>>;
    Features: Skinned<FeaturesOwn>;
    PurchaseNotice: import("react").ForwardRefExoticComponent<Omit<PartProps<"p", Record<string, PartStateValue>>, "children"> & {
        /** The plan the notice is for. Defaults to the surrounding card's plan;
         *  required anywhere else under the root. */
        planId?: string;
    } & import("react").RefAttributes<HTMLElement>>;
    CheckoutButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "purchaseNotice" | keyof CheckoutOwn> & CheckoutOwn & NoticeOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChangeButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "purchaseNotice" | keyof ChangeOwn> & ChangeOwn & NoticeOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChangeNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Onboarding: typeof Onboarding;
    StartButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children" | "purchaseNotice" | keyof StartOwn> & StartOwn & NoticeOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<Record<string, PartStateValue>> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    LimitCard: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children" | "onUpgraded"> & LimitOwn & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    LimitMessage: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChoosePrompt: typeof ChoosePrompt;
    ChooseTitle: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChooseMessage: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChooseLink: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChooseButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
