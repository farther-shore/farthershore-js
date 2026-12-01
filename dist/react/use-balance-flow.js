"use client";
import { useMemo } from "react";
import { createBalanceFlow, resolveBalanceCopy, } from "../flows/balance.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
/**
 * What the customer's account has left to spend, with no markup: one entry
 * per usage unit, already formatted. A plan that discloses pricing gives
 * amounts; an opaque plan gives only the share used and left.
 * `data.addFunds` says whether a spent balance may link to where funds are
 * added (the plan sells top-ups and the member may pay).
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example Custom balance line
 * ```tsx
 * import { useBalanceFlow } from "@farthershore/farthershore-js/react";
 *
 * export function BalanceLine() {
 *   const balance = useBalanceFlow();
 *   if (balance.status !== "ready") return null;
 *   return (
 *     <ul>
 *       {balance.data.balances.map((entry) => (
 *         <li key={entry.key}>
 *           {entry.displayName}:{" "}
 *           {entry.kind === "amount" ? entry.available : entry.remaining}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useBalanceFlow(options = {}) {
    // No component gate and no plan prompt: the card has never had either.
    const access = usePlanFreeFlowAccess(null);
    const flow = useScopedFlow(options.flow, createBalanceFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveBalanceCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
