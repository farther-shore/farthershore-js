export interface FsSubscriberStatusProps {
    /** `summary` for compact headers (plan name and status tag), `details`
     *  for account cards (plan, status and an explanation), or `notices` for
     *  scheduled plan changes, a pending cancellation, and active promotions.
     *  Defaults to `summary`. */
    variant?: "summary" | "details" | "notices";
    /** Appended to the component root. */
    className?: string;
}
declare function FsSubscriberStatusArrangement({ variant, className, }?: FsSubscriberStatusProps): import("react").JSX.Element | null;
/**
 * The signed-in customer's plan and subscription status, including trials and
 * pending cancellations. Choose a `variant` for a compact header, an account
 * card, or a list of notices. Each variant is an arrangement of the
 * `SubscriberStatus` parts.
 *
 * Renders nothing when there is no subscriber, and the `notices` variant
 * shows nothing while loading or when the subscription cannot be loaded.
 * Follows the `subscriber_status` access policy.
 *
 * @example
 * ```tsx
 * import { FsSubscriberStatus } from "@farthershore/farthershore-js/components";
 *
 * export function AccountCard() {
 *   return (
 *     <section>
 *       <FsSubscriberStatus variant="details" />
 *       <FsSubscriberStatus variant="notices" />
 *     </section>
 *   );
 * }
 * ```
 * @category Billing
 */
export declare const FsSubscriberStatus: typeof FsSubscriberStatusArrangement;
export {};
