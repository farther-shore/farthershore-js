export interface CancelSubscriptionProps {
    /** Appended to the trigger button. */
    className?: string;
    /** Called after a cancellation succeeds. Use it to refresh any
     *  subscription data you show elsewhere. */
    onCancelled?: () => void;
}
/** @param props - Optional class name and success callback. */
declare function CancelSubscriptionImpl({ className, onCancelled, }?: CancelSubscriptionProps): import("react").JSX.Element;
/**
 * A "Cancel subscription" button that opens a confirmation dialog. Confirming
 * cancels the subscription and the dialog shows when it ends; a paid plan
 * runs until the end of the current billing period.
 *
 * It renders nothing when there is nothing to cancel: no subscription, one
 * already scheduled to cancel or already ended, or a plan that cannot be
 * cancelled. The button is disabled for members without the
 * `subscription:cancel` permission. To arrange it yourself, use the
 * `Cancel` parts.
 *
 * @category Billing
 * @example Danger zone on the profile page
 * ```tsx
 * import { CancelSubscription } from "@farthershore/farthershore-js/components";
 *
 * declare function refreshAccount(): void;
 *
 * export function DangerZone() {
 *   return (
 *     <section className="danger-zone">
 *       <h2>Danger zone</h2>
 *       <CancelSubscription onCancelled={refreshAccount} />
 *     </section>
 *   );
 * }
 * ```
 */
export declare const CancelSubscription: typeof CancelSubscriptionImpl;
export {};
