"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsCustomerDataExport / FsCustomerDataErasure — the default arrangements of
// the `Account.DataExport` and `Account.Erasure` parts.
import { Account } from "./parts/account.js";
/** Downloads the signed-in customer's data for this site as JSON, with an announced result.
 * @category Account
 * @example Profile page
 * ```tsx
 * import { FsCustomerDataExport } from "@farthershore/farthershore-js/components";
 * export function ExportData() { return <FsCustomerDataExport />; }
 * ```
 */
export function FsCustomerDataExport() {
    return (_jsxs(Account.DataExport.Root, { children: [_jsx(Account.DataExport.Button, {}), _jsx(Account.DataExport.Status, {}), _jsx(Account.DataExport.Error, {})] }));
}
/** Erases the customer's data for this site after typed confirmation. Team members can
 * remove their own data; team managers can also erase the organization. Billing
 * and usage evidence remain without personal details; shared sign-in is retained.
 * Calls onCompleted after completion and sign-out; use it to show a public confirmation page.
 * @category Account
 * @example Profile danger zone
 * ```tsx
 * import { FsCustomerDataErasure } from "@farthershore/farthershore-js/components";
 * export function DeleteData() {
 *   return <FsCustomerDataErasure onCompleted={() => { window.location.assign("/data-erased"); }} />;
 * }
 * ```
 */
export function FsCustomerDataErasure({ onCompleted, }) {
    return (_jsxs(Account.Erasure.Root, { onCompleted: onCompleted, children: [_jsx(Account.Erasure.Title, {}), _jsx(Account.Erasure.Description, {}), _jsx(Account.Erasure.Status, {}), _jsx(Account.Erasure.ReadError, {}), _jsx(Account.Erasure.Refusal, {}), _jsx(Account.Erasure.Attention, {}), _jsx(Account.Erasure.EraseButton, {}), _jsx(Account.Erasure.EraseButton, { scope: "customer" }), _jsx(Account.Erasure.Confirm, {}), _jsx(Account.Erasure.Error, {})] }));
}
