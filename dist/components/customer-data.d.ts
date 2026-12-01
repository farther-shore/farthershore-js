/** Downloads the signed-in customer's data for this site as JSON, with an announced result.
 * @category Account
 * @example Profile page
 * ```tsx
 * import { FsCustomerDataExport } from "@farthershore/farthershore-js/components";
 * export function ExportData() { return <FsCustomerDataExport />; }
 * ```
 */
export declare function FsCustomerDataExport(): import("react").JSX.Element;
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
export declare function FsCustomerDataErasure({ onCompleted, }: {
    /** Called after the completed request has signed the customer out. */
    onCompleted: () => void;
}): import("react").JSX.Element;
