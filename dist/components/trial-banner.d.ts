export interface TrialBannerProps {
    /** Appended to the root banner. */
    className?: string;
    /** Optional click handler for the call-to-action (e.g. open the plans page).
     *  When omitted, no action button is rendered (banner is informational). */
    onUpgrade?: () => void;
    /** CTA label. Defaults to "Upgrade now". */
    upgradeLabel?: string;
}
/** The default arrangement of the `Trial` parts. */
declare function TrialBannerImpl({ className, onUpgrade, upgradeLabel, }?: TrialBannerProps): import("react").JSX.Element;
/**
 * A slim banner counting down the days left in the customer's free trial,
 * with an optional upgrade button. Renders nothing when the customer is not
 * on a trial, so you can mount it unconditionally.
 *
 * @example
 * ```tsx
 * import { TrialBanner } from "@farthershore/farthershore-js/components";
 *
 * export function DashboardHeader() {
 *   return (
 *     <TrialBanner
 *       upgradeLabel="See plans"
 *       onUpgrade={() => window.location.assign("/plans")}
 *     />
 *   );
 * }
 * ```
 * @category Billing
 */
export declare const TrialBanner: typeof TrialBannerImpl;
export {};
