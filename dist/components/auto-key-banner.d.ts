export interface AutoKeyBannerProps {
    /** Appended to the banner root. */
    className?: string;
    /**
     * Heading shown above the key.
     * @default "Your API key"
     */
    title?: string;
}
/**
 * Shows the API key that was created automatically when a customer activated
 * a free plan, exactly once. It renders nothing when there is no new key, so
 * you can always mount it on your dashboard or onboarding page. Dismissing it
 * clears the key for good.
 *
 * @param props - Optional heading and class name.
 * @category Auth
 * @example Mount it at the top of the dashboard
 * ```tsx
 * import {
 *   ApiKeysPanel,
 *   AutoKeyBanner,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function DashboardPage() {
 *   return (
 *     <>
 *       <AutoKeyBanner />
 *       <ApiKeysPanel />
 *     </>
 *   );
 * }
 * ```
 */
export declare function AutoKeyBanner({ className, title, }?: AutoKeyBannerProps): import("react").JSX.Element | null;
