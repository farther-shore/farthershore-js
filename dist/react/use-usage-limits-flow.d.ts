import { type UsageLimitsCopy, type UsageLimitsFlow, type UsageLimitsSnapshot } from "../flows/usage-limits.js";
export interface UseUsageLimitsFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useUsageLimitsFlow()` call returned. Omit it to get a flow for the
     *  current business and organization. */
    flow?: UsageLimitsFlow;
    /** Replace any of the default strings. */
    copy?: Partial<UsageLimitsCopy>;
}
/** What {@link useUsageLimitsFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface UsageLimitsFlowState extends UsageLimitsSnapshot {
    actions: UsageLimitsFlow["actions"];
    /** The flow behind this state. Pass it to another
     *  `useUsageLimitsFlow({ flow })` or `<UsageLimits.Root flow>` to share it. */
    flow: UsageLimitsFlow;
    copy: UsageLimitsCopy;
}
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
export declare function useUsageLimitsFlow(options?: UseUsageLimitsFlowOptions): UsageLimitsFlowState;
