import type { Bootstrap } from "../types.js";
export interface FsOnboardingPlanRailProps {
    /**
     * Heading level for the picker title. Use `2` when your page already has
     * an `h1`.
     * @default 1
     */
    headingLevel?: 1 | 2;
    /** The resolved business: its plans, branding and featured plan. */
    boot: Bootstrap;
    /** The organization the subscription is for, or `null` for the
     *  customer's default subscription. It is also added to the checkout
     *  return URLs. */
    selectedOrganizationId: string | null;
    /** Called when a free plan activates (no checkout needed). Refresh the
     *  customer's account data and navigate on from here. */
    onActivated: () => void;
    /** Called when subscribing fails, with a message you can show and the
     *  original error. To react differently to different failures (for
     *  example a plan that no longer exists versus a payment failure), check
     *  the error's `code` rather than the message text. */
    onError: (message: string, error: unknown) => void;
    /** Receives the API key created automatically when a free plan
     *  activates, if any. Show it once and never put it in a URL. */
    onAutoApiKey?: (autoApiKey: unknown) => void;
    /** Where to return after a successful paid checkout. Absolute or relative
     *  to the current page. Defaults to the current page. */
    successUrl?: string;
    /** Where to return when the customer cancels a paid checkout. Absolute or
     *  relative to the current page. Defaults to the current page. */
    cancelUrl?: string;
}
/** @param props - The business, organization, callbacks, and return URLs. */
declare function FsOnboardingPlanRailImpl({ boot, selectedOrganizationId, onActivated, onError, onAutoApiKey, successUrl, cancelUrl, headingLevel, }: FsOnboardingPlanRailProps): import("react").JSX.Element;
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
export declare const FsOnboardingPlanRail: typeof FsOnboardingPlanRailImpl;
export {};
