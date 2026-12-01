import { type BalanceCopy, type BalanceFlow, type BalanceSnapshot } from "../flows/balance.js";
export interface UseBalanceFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useBalanceFlow()` call returned. Omit it to get a flow for the current
     *  business and organization. */
    flow?: BalanceFlow;
    /** Replace any of the default strings. */
    copy?: Partial<BalanceCopy>;
}
/** What {@link useBalanceFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface BalanceFlowState extends BalanceSnapshot {
    actions: BalanceFlow["actions"];
    /** The flow behind this state. Pass it to another `useBalanceFlow({ flow })`
     *  or `<Balance.Root flow>` to share it. */
    flow: BalanceFlow;
    copy: BalanceCopy;
}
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
export declare function useBalanceFlow(options?: UseBalanceFlowOptions): BalanceFlowState;
