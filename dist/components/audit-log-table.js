"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// AuditLogTable — the subscriber audit log: a row per entry (time · action ·
// decision · actor), filter controls for action / decision / actor, a "Load
// older" button that APPENDS the next page, and a CSV export of the rows
// loaded so far (escaped via the formula-injection guard). Self-managed under
// <FartherShoreRoot> (zero props).
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more: it is built only
// from the public `AuditLog` parts (enforced by
// __tests__/audit-log-wiring.test.ts), so anything it does a builder can do
// by arranging the same parts. The behavior lives in the audit log flow
// (../flows/audit-log.ts).
//
// a11y: every filter control is labeled (action/actor inputs via <label>, the
// decision filter is a labeled radiogroup of chips), the rows render as a real
// <table> with column headers + a caption, and the loading/loadingMore state is
// announced via aria-busy / aria-live.
import { AuditLog } from "./parts/audit-log.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/** @param props - Optional heading, organization, and class name. */
function AuditLogTableImpl({ className, title = "Audit log", organizationId, } = {}) {
    return (_jsxs(AuditLog.Root, { className: className, ...(organizationId !== undefined ? { organizationId } : {}), children: [_jsxs("div", { className: "fs-card__head", children: [_jsx(AuditLog.Title, { children: title }), _jsx(AuditLog.ExportButton, {})] }), _jsx(AuditLog.Filters, {}), _jsx(AuditLog.Loading, {}), _jsx(AuditLog.Error, {}), _jsx(AuditLog.Table, {}), _jsx(AuditLog.More, {}), _jsx(AuditLog.Empty, {})] }));
}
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
// Exported with its own error boundary, so a render throw shows a contained
// notice instead of unmounting the host's page.
// Wave 5 — self-gated: the component resolves its OWN render gate from the
// component-policy resolver (id "audit_log"); hosts mount it with zero wiring.
export const AuditLogTable = makeSafe("Audit log", withGate(AuditLogTableImpl, "audit_log"));
