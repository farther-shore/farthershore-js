export interface AuditLogTableProps {
    /** Appended to the root card. */
    className?: string;
    /**
     * Heading text.
     * @default "Audit log"
     */
    title?: string;
    /**
     * The organization whose audit log to read, without changing the
     * organization selected for the rest of the portal. Pass `null` for the
     * customer's default subscription. Omit it to use the selected
     * organization.
     */
    organizationId?: string | null;
}
/** @param props - Optional heading, organization, and class name. */
declare function AuditLogTableImpl({ className, title, organizationId, }?: AuditLogTableProps): import("react").JSX.Element;
/**
 * The customer's audit log: one row per action with its time, actor, action
 * and whether it was allowed or denied, including denied requests. Customers
 * can filter by action, decision and actor, load older entries, and export
 * the loaded rows as CSV.
 *
 * It needs no props. The component checks the `audit_log` access setting
 * itself.
 *
 * @category Access
 * @example Audit log page for the default subscription
 * ```tsx
 * import { AuditLogTable } from "@farthershore/farthershore-js/components";
 *
 * export function AuditLogPage() {
 *   return (
 *     <main>
 *       <h1>Audit log</h1>
 *       <AuditLogTable organizationId={null} />
 *     </main>
 *   );
 * }
 * ```
 */
export declare const AuditLogTable: typeof AuditLogTableImpl;
export {};
