"use client";
import { useMemo } from "react";
import { createUsageLimitsFlow, resolveUsageLimitsCopy, } from "../flows/usage-limits.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
/**
 * The whole usage-limits flow with no markup: the organization's limits, the
 * create / edit form with its validation, saving and removing. `can` says
 * which actions the member may run; nothing is returned while they have no
 * access.
 *
 * @param options - A flow to share, and string overrides.
 * @category Usage
 * @example Custom limit list
 * ```tsx
 * import { useUsageLimitsFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyLimits() {
 *   const limits = useUsageLimitsFlow();
 *   return (
 *     <ul>
 *       {limits.data.limits.map((limit) => (
 *         <li key={limit.id}>
 *           {limit.quantityLabel}: {limit.cap.toLocaleString()}
 *           <button
 *             type="button"
 *             disabled={!limits.can.remove || limits.pending !== null}
 *             onClick={() => limits.actions.remove({ limitId: limit.id })}
 *           >
 *             Remove
 *           </button>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useUsageLimitsFlow(options = {}) {
    const access = usePlanFreeFlowAccess("usage_limits");
    const flow = useScopedFlow(options.flow, createUsageLimitsFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveUsageLimitsCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
