"use client";
import { useMemo } from "react";
import { createApiKeysFlow, resolveApiKeysCopy, } from "../flows/api-keys.js";
import { useFlow, useFlowAccess, useScopedFlow } from "./flow.js";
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
export function useApiKeysFlow(options = {}) {
    const access = useFlowAccess("api_keys_panel");
    const flow = useScopedFlow(options.flow, createApiKeysFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveApiKeysCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
