"use client";
import { useMemo } from "react";
import { createRequestAccessFlow, resolveRequestAccessCopy, } from "../flows/request-access.js";
import { useAccessFlowAccess } from "./access-flow-access.js";
import { useFlow, useScopedFlow } from "./flow.js";
/**
 * The whole request-access flow with no markup: the business's permissions,
 * the member's own requests, and the form that asks for one. Inside a
 * read-only gate the form cannot be sent.
 *
 * @param options - A flow to share, and string overrides.
 * @category Access
 * @example Ask for one permission
 * ```tsx
 * import { useRequestAccessFlow } from "@farthershore/farthershore-js/react";
 *
 * export function AskForReports() {
 *   const request = useRequestAccessFlow();
 *   if (request.status === "hidden" || request.status === "loading") return null;
 *   return (
 *     <button
 *       type="button"
 *       disabled={!request.can.submit || request.pending !== null}
 *       onClick={() => request.actions.submit({ permission: "reports:read" })}
 *     >
 *       Ask for reports
 *     </button>
 *   );
 * }
 * ```
 */
export function useRequestAccessFlow(options = {}) {
    const access = useAccessFlowAccess({ honorReadOnly: true });
    const flow = useScopedFlow(options.flow, createRequestAccessFlow, access);
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveRequestAccessCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
