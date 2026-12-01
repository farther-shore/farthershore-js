"use client";
import { useMemo } from "react";
import { createComponentAccessFlow, resolveComponentAccessCopy, } from "../flows/component-access.js";
import { useAccessFlowAccess } from "./access-flow-access.js";
import { useFlow, useOptionedFlow } from "./flow.js";
/**
 * The component access editor with no markup: every portal component with
 * the permission it requires and what members without it see, editing a
 * row, and saving it. Nothing is read, and `status` stays `hidden`, unless
 * the viewer may manage roles.
 *
 * @param options - A flow to share, string overrides and the manage flag.
 * @category Access
 * @example Custom component access list
 * ```tsx
 * import { useComponentAccessFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyComponentAccess() {
 *   const access = useComponentAccessFlow();
 *   if (access.status !== "ready" && access.status !== "saving") return null;
 *   return (
 *     <ul>
 *       {access.data.components.map((row) => (
 *         <li key={row.componentKey}>
 *           {row.componentKey}: {row.gateMode}
 *           <button
 *             type="button"
 *             disabled={access.pending?.id === row.componentKey}
 *             onClick={() =>
 *               access.actions.save({ componentKey: row.componentKey })
 *             }
 *           >
 *             Save
 *           </button>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useComponentAccessFlow(options = {}) {
    // The panel never honored a surrounding read-only gate.
    const access = useAccessFlowAccess({ honorReadOnly: false });
    // A shared flow keeps the options its owner gave it.
    const flow = useOptionedFlow(options.flow, createComponentAccessFlow, access, { canManage: options.canManage });
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveComponentAccessCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
