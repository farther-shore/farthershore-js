export interface ResourceLimitUsageCardProps {
    /** Appended to the root card. */
    className?: string;
    /** Heading text. Defaults to "Plan usage". */
    title?: string;
}
declare function ResourceLimitUsageCardArrangement({ className, title, }?: ResourceLimitUsageCardProps): import("react").JSX.Element;
/**
 * Shows "N of M used" with a progress bar for each resource your plans cap,
 * such as "3 of 5 API keys". Works with no props. It is the default
 * arrangement of the `ResourceLimits` parts.
 *
 * Renders nothing when the customer's plan caps no resources, so you can
 * mount it unconditionally.
 *
 * @example
 * ```tsx
 * import { ResourceLimitUsageCard } from "@farthershore/farthershore-js/components";
 *
 * export function OverviewLimits() {
 *   return <ResourceLimitUsageCard title="Plan limits" />;
 * }
 * ```
 * @category Usage
 */
export declare const ResourceLimitUsageCard: typeof ResourceLimitUsageCardArrangement;
export {};
