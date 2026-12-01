import { type UsageCopy, type UsageCopyOverrides, type UsageFlow, type UsageFlowSnapshot } from "../flows/usage.js";
export interface UseUsageFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useUsageFlow()` call returned. Omit it to get a flow for the current
     *  business and organization. */
    flow?: UsageFlow;
    /** Replace any of the default strings. */
    copy?: UsageCopyOverrides;
}
/** What {@link useUsageFlow} returns: the flow's snapshot, plus its actions,
 *  the flow itself and the resolved strings. */
export interface UsageFlowState extends UsageFlowSnapshot {
    actions: UsageFlow["actions"];
    /** The flow behind this state. Pass it to another `useUsageFlow({ flow })`
     *  or `<Usage.Root flow>` to share it. */
    flow: UsageFlow;
    copy: UsageCopy;
}
/**
 * The customer's usage with no markup: one row per meter against the plan's
 * included quota, whether the totals are exact, the period window, and the
 * recent usage events with a time range (`actions.setRange`) and paging
 * (`actions.setPageSize`, `nextPage`, `previousPage`). Follows the
 * `usage_card` access policy.
 *
 * @param options - A flow to share, and string overrides.
 * @category Usage
 * @example Usage as a plain list
 * ```tsx
 * import { useUsageFlow } from "@farthershore/farthershore-js/react";
 *
 * export function UsageList() {
 *   const usage = useUsageFlow();
 *   if (usage.status !== "ready") return null;
 *   return (
 *     <ul>
 *       {usage.data.rows.map((row) => (
 *         <li key={row.key}>
 *           {row.label}: {row.used.toLocaleString()}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useUsageFlow(options?: UseUsageFlowOptions): UsageFlowState;
