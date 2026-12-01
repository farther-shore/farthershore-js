import { type ApiKeysCopy, type ApiKeysFlow, type ApiKeysSnapshot } from "../flows/api-keys.js";
export interface UseApiKeysFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useApiKeysFlow()` call returned. Omit it to get a flow for the current
     *  business and organization. */
    flow?: ApiKeysFlow;
    /** Replace any of the default strings. */
    copy?: Partial<ApiKeysCopy>;
}
/** What {@link useApiKeysFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface ApiKeysFlowState extends ApiKeysSnapshot {
    actions: ApiKeysFlow["actions"];
    /** The flow behind this state. Pass it to another `useApiKeysFlow({ flow })`
     *  or `<ApiKeys.Root flow>` to share it. */
    flow: ApiKeysFlow;
    copy: ApiKeysCopy;
}
/**
 * The whole API keys flow with no markup: the member's keys, creating one,
 * the one-time secret, rotating, and revoking behind a confirm step; and, for
 * a member who may see them, the organization's service accounts and the
 * approval requests they can decide. `can` says which actions the member may
 * run; nothing is returned while they have no access or no plan.
 *
 * @param options - A flow to share, and string overrides.
 * @category Auth
 * @example Custom key list
 * ```tsx
 * import { useApiKeysFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyKeys() {
 *   const keys = useApiKeysFlow();
 *   if (keys.revealed) {
 *     return (
 *       <p>
 *         <code>{keys.revealed.secret}</code>
 *         <button type="button" onClick={() => keys.actions.dismissReveal()}>
 *           Done
 *         </button>
 *       </p>
 *     );
 *   }
 *   return (
 *     <ul>
 *       {keys.data.keys.map((key) => (
 *         <li key={key.id}>{key.keyPrefix}</li>
 *       ))}
 *       <li>
 *         <button
 *           type="button"
 *           disabled={!keys.can.create || keys.pending !== null}
 *           onClick={() => keys.actions.create()}
 *         >
 *           New key
 *         </button>
 *       </li>
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useApiKeysFlow(options?: UseApiKeysFlowOptions): ApiKeysFlowState;
