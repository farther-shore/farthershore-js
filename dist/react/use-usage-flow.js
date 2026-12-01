"use client";
import { useMemo } from "react";
import { createUsageFlow, resolveUsageCopy, } from "../flows/usage.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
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
export function useUsageFlow(options = {}) {
    // The usage card renders for a customer between plans, so no plan prompt.
    const access = usePlanFreeFlowAccess("usage_card");
    const flow = useScopedFlow(options.flow, createUsageFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveUsageCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
