/**
 * Self-managed: with no props it resolves the subscriber's active plan from the
 * session itself. `activeCompiledPlanId` is an optional override.
 */
export interface UsageCardProps {
    /** Override the subscriber's active plan (defaults from the session). */
    activeCompiledPlanId?: string | null;
    /** Appended to the root card. */
    className?: string;
}
/** @param props Optional plan override and class name. */
declare function UsageCardImpl({ activeCompiledPlanId, className, }?: UsageCardProps): import("react").JSX.Element;
/**
 * The customer's usage this billing period, one row per meter with "used / N
 * included" and a progress bar where the plan includes a quota. Works with no
 * props.
 *
 * It shows the period dates, the number of recent events, and an
 * "Approximate" tag when the totals are estimates. Follows the `usage_card`
 * access policy. To change a row, or anything else, arrange the `Usage` parts
 * yourself.
 *
 * @example
 * ```tsx
 * import { Usage } from "@farthershore/farthershore-js/components";
 *
 * export function UsageOverview() {
 *   return (
 *     <Usage.Root>
 *       <Usage.Head />
 *       <Usage.Loading />
 *       <Usage.Error />
 *       <Usage.Body>
 *         <Usage.Rows>
 *           {(row) => (
 *             <p key={row.key}>
 *               {row.label}: {row.used.toLocaleString()}
 *             </p>
 *           )}
 *         </Usage.Rows>
 *       </Usage.Body>
 *       <Usage.Empty />
 *     </Usage.Root>
 *   );
 * }
 * ```
 * @category Usage
 */
export declare const UsageCard: typeof UsageCardImpl;
export {};
