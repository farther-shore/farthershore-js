"use client";
import { useMemo } from "react";
import { createBillPreviewFlow, resolveBillPreviewCopy, } from "../flows/bill-preview.js";
import { useFlow, useScopedFlow } from "./flow.js";
import { usePlanFreeFlowAccess } from "./usage-flow-access.js";
/**
 * The customer's bill so far for the current period, with no markup: the
 * recurring fee, totals, rating windows and allowances, already formatted in
 * the business's usage unit. An opaque plan gives shares only, never amounts.
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example Allowances only
 * ```tsx
 * import { useBillPreviewFlow } from "@farthershore/farthershore-js/react";
 *
 * export function Allowances() {
 *   const bill = useBillPreviewFlow();
 *   if (bill.status !== "ready") return null;
 *   return (
 *     <ul>
 *       {bill.data.allowances.map((allowance) => (
 *         <li key={allowance.key}>
 *           {allowance.kindLabel}: {bill.copy.remaining(allowance.remaining)}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useBillPreviewFlow(options = {}) {
    // No component gate and no plan prompt: the card has never had either.
    const access = usePlanFreeFlowAccess(null);
    const flow = useScopedFlow(options.flow, createBillPreviewFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveBillPreviewCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
