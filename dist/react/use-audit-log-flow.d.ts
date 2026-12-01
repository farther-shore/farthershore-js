import { type AuditLogCopy, type AuditLogFlow, type AuditLogSnapshot } from "../flows/audit-log.js";
export interface UseAuditLogFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useAuditLogFlow()` call returned. */
    flow?: AuditLogFlow;
    /** Replace any of the default strings. */
    copy?: Partial<AuditLogCopy>;
    /** Read another organization's log without changing the selected one.
     *  `null` reads the customer's default subscription; omit it to use the
     *  selected organization. */
    organizationId?: string | null;
}
/** What {@link useAuditLogFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface AuditLogFlowState extends AuditLogSnapshot {
    actions: AuditLogFlow["actions"];
    /** The flow behind this state. Pass it to `<AuditLog.Root flow>` to share it. */
    flow: AuditLogFlow;
    copy: AuditLogCopy;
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
export declare function useAuditLogFlow(options?: UseAuditLogFlowOptions): AuditLogFlowState;
