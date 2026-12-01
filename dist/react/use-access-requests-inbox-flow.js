"use client";
import { useMemo } from "react";
import { createAccessRequestsInboxFlow, resolveAccessRequestsInboxCopy, } from "../flows/access-requests-inbox.js";
import { useAccessFlowAccess } from "./access-flow-access.js";
import { useFlow, useOptionedFlow } from "./flow.js";
/**
 * The access-requests inbox with no markup: members' pending requests and
 * approving or denying each. Nothing is read unless `canManage` is passed;
 * inside a read-only gate nothing can be resolved.
 *
 * @param options - The manage flag, a flow to share, and string overrides.
 * @category Access
 * @example Count of pending requests
 * ```tsx
 * import { useAccessRequestsInboxFlow } from "@farthershore/farthershore-js/react";
 *
 * export function PendingBadge() {
 *   const inbox = useAccessRequestsInboxFlow({ canManage: true });
 *   return inbox.status === "ready" ? (
 *     <span>{inbox.data.pending.length}</span>
 *   ) : null;
 * }
 * ```
 */
export function useAccessRequestsInboxFlow(options = {}) {
    const access = useAccessFlowAccess({ honorReadOnly: true });
    const flow = useOptionedFlow(options.flow, createAccessRequestsInboxFlow, access, { canManage: options.canManage ?? false });
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveAccessRequestsInboxCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
