"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Optional plan selection mounted on the host's billing or plan route.
// Plans come from boot.plans; the host owns activation and typed error recovery.
// UNGATED BY DESIGN: who may start an organization's first subscription is an
// organization-level decision Core enforces on the subscribe call; a
// subscriber-plane permission check here would wrongly block authorized admins.
// Honor inherited read-only UI policy without adding a subscription permission.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT of the public `Plans` parts under
// `Plans.Onboarding`, and nothing more (enforced by
// __tests__/plans-wiring.test.ts). Each start button carries its plan's
// purchase notice (renewal, trial and tax terms) just before itself, so the
// terms are on screen before any click; a free plan has none.
//
// HEADLESS: emits app-* classes; the host owns styling.
import { sortPlansForDisplay } from "../format/catalog-display.js";
import { FsIcon } from "./chrome.js";
import { Plans } from "./parts/plans.js";
import { makeSafe } from "./safe.js";
/** @param props - The business, organization, callbacks, and return URLs. */
function FsOnboardingPlanRailImpl({ boot, selectedOrganizationId, onActivated, onError, onAutoApiKey, successUrl, cancelUrl, headingLevel = 1, }) {
    const Heading = headingLevel === 2 ? "h2" : "h1";
    return (_jsxs("div", { className: "app-onboard", children: [_jsxs("div", { className: "app-onboard__head", children: [_jsx("div", { className: "app-onboard__logo", children: _jsx(FsIcon, { alt: boot.branding.displayName }) }), _jsx(Heading, { className: "app-onboard__title", children: "Choose a plan to get started" }), _jsx("p", { className: "app-onboard__sub", children: "You can upgrade or downgrade at any time from your settings." })] }), _jsx("section", { className: "app-onboard__section fs-anim-in", children: _jsx(Plans.Onboarding, { plans: sortPlansForDisplay(boot.plans), featuredPlanId: boot.business.featuredCompiledPlanId ?? null, children: _jsx(Plans.Grid, { variant: "rail", children: (offer) => (_jsxs(Plans.Card, { planId: offer.id, variant: "rail", children: [_jsx(Plans.Badge, {}), _jsxs("div", { children: [_jsx(Plans.Name, {}), _jsx(Plans.Description, {}), _jsx(Plans.Price, {}), _jsx(Plans.Billing, {})] }), _jsx(Plans.Features, {}), _jsx(Plans.StartButton, { organizationId: selectedOrganizationId, successUrl: successUrl, cancelUrl: cancelUrl, onActivated: onActivated, onAutoApiKey: onAutoApiKey, onError: onError })] })) }) }) })] }));
}
/**
 * A "Choose a plan to get started" picker listing your plans as cards.
 * Picking a free plan activates it right away and calls `onActivated`;
 * picking a paid plan sends the customer to checkout and back to
 * `successUrl` or `cancelUrl`.
 *
 * It has no permission check of its own: whether the member may start a
 * plan is checked when they subscribe, and failures reach `onError`. Under a
 * read-only permission gate the buttons are disabled.
 *
 * @category Billing
 * @example `/plans` page
 * ```tsx
 * import type { Bootstrap } from "@farthershore/farthershore-js";
 * import { FsOnboardingPlanRail } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 * declare function showError(message: string): void;
 *
 * export function PlansPage({ boot }: { boot: Bootstrap }) {
 *   return (
 *     <main>
 *       <h1>Plans</h1>
 *       <FsOnboardingPlanRail
 *         headingLevel={2}
 *         boot={boot}
 *         selectedOrganizationId={null}
 *         successUrl="/dashboard"
 *         cancelUrl="/plans"
 *         onActivated={() => navigate("/dashboard")}
 *         onError={(message) => showError(message)}
 *       />
 *     </main>
 *   );
 * }
 * ```
 */
export const FsOnboardingPlanRail = makeSafe("Choose a plan", FsOnboardingPlanRailImpl);
