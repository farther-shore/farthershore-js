"use client";
import { useContext, useMemo } from "react";
import { createAuditLogFlow, resolveAuditLogCopy, } from "../flows/audit-log.js";
import { useFlow, useFlowAccess, useOptionedFlow } from "./flow.js";
import { componentGateState, PassedGateContext } from "./gate-context.js";
import { useOptionalFsAuth } from "./mounted-context.js";
const AUDIT_LOG = "audit_log";
/**
 * The audit log's access: exactly the `audit_log` access setting the table
 * has always been gated on. The log has never asked for a plan or waited for
 * the member's own record, so neither closes this flow.
 */
function useAuditLogAccess() {
    const base = useFlowAccess(AUDIT_LOG);
    const auth = useOptionalFsAuth();
    const shown = useContext(PassedGateContext).has(AUDIT_LOG);
    return useMemo(() => {
        const gate = componentGateState(auth, AUDIT_LOG);
        return {
            hasPermission: base.hasPermission,
            readOnly: base.readOnly,
            hasPlanAccess: true,
            canView: shown || gate.granted,
            settled: shown || gate.settled,
        };
    }, [base, auth, shown]);
}
/**
 * The whole audit log with no markup: the loaded entries, the three filters,
 * loading older entries and the CSV export. Nothing is read while the member
 * may not see the audit log.
 *
 * @param options - A flow to share, string overrides and an organization.
 * @category Access
 * @example Denied requests only
 * ```tsx
 * import { useEffect } from "react";
 * import { useAuditLogFlow } from "@farthershore/farthershore-js/react";
 *
 * export function Denials() {
 *   const log = useAuditLogFlow();
 *   useEffect(() => {
 *     void log.actions.setFilter({ decision: "DENY" });
 *   }, [log.actions]);
 *   return (
 *     <ul>
 *       {log.data.entries.map((entry) => (
 *         <li key={entry.id}>
 *           {entry.displayTime} — {entry.actorLabel}: {entry.action}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useAuditLogFlow(options = {}) {
    const access = useAuditLogAccess();
    const flow = useOptionedFlow(options.flow, createAuditLogFlow, access, {
        requestOrganizationId: options.organizationId,
    });
    const snapshot = useFlow(flow);
    const copy = useMemo(() => resolveAuditLogCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
