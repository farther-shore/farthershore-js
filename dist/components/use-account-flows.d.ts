import { type DataErasureCopy, type DataErasureFlow, type DataErasureSnapshot } from "../flows/data-erasure.js";
import { type DataExportCopy, type DataExportFlow, type DataExportSnapshot } from "../flows/data-export.js";
import { type EmailPreferencesCopy, type EmailPreferencesFlow, type EmailPreferencesSnapshot } from "../flows/email-preferences.js";
export interface UseDataExportFlowOptions {
    /** Share one flow between distant components. */
    flow?: DataExportFlow;
    copy?: Partial<DataExportCopy>;
}
/** What {@link useDataExportFlow} returns. */
export interface DataExportFlowState extends DataExportSnapshot {
    actions: DataExportFlow["actions"];
    flow: DataExportFlow;
    copy: DataExportCopy;
}
/**
 * Downloading the signed-in customer's data for this site, with no markup.
 * `actions.download()` saves it as a JSON file.
 *
 * @param options - A flow to share, and string overrides.
 * @category Account
 * @example Custom download button
 * ```tsx
 * import { useDataExportFlow } from "@farthershore/farthershore-js/components";
 *
 * export function ExportButton() {
 *   const exporter = useDataExportFlow();
 *   return (
 *     <button
 *       type="button"
 *       disabled={!exporter.can.download}
 *       onClick={() => void exporter.actions.download()}
 *     >
 *       Export my data
 *     </button>
 *   );
 * }
 * ```
 */
export declare function useDataExportFlow(options?: UseDataExportFlowOptions): DataExportFlowState;
export interface UseDataErasureFlowOptions {
    /** Share one flow between distant components. */
    flow?: DataErasureFlow;
    copy?: Partial<DataErasureCopy>;
    /** Called once, after a completed request has signed the customer out. */
    onCompleted?: () => void;
}
/** What {@link useDataErasureFlow} returns. */
export interface DataErasureFlowState extends DataErasureSnapshot {
    actions: DataErasureFlow["actions"];
    flow: DataErasureFlow;
    copy: DataErasureCopy;
}
/**
 * Deleting the signed-in customer's data for this site, with no markup.
 * Always two steps: `actions.erase()` opens the confirm step, and
 * `actions.confirm()` sends the request once the customer has typed the
 * site's name (`actions.updateConfirmation`). A team manager may also erase
 * the organization's data (`erase({ scope: "customer" })`).
 *
 * @param options - A flow to share, string overrides and a completion callback.
 * @category Account
 */
export declare function useDataErasureFlow(options?: UseDataErasureFlowOptions): DataErasureFlowState;
export interface UseEmailPreferencesFlowOptions {
    /** Share one flow between distant components. */
    flow?: EmailPreferencesFlow;
    copy?: Partial<EmailPreferencesCopy>;
}
/** What {@link useEmailPreferencesFlow} returns. */
export interface EmailPreferencesFlowState extends EmailPreferencesSnapshot {
    actions: EmailPreferencesFlow["actions"];
    flow: EmailPreferencesFlow;
    copy: EmailPreferencesCopy;
}
/**
 * Which emails the customer receives, with no markup: one switch for all
 * email and one per notification category. A change applies at once and is
 * reverted if saving fails.
 *
 * @param options - A flow to share, and string overrides.
 * @category Team
 * @example One switch for marketing email
 * ```tsx
 * import { useEmailPreferencesFlow } from "@farthershore/farthershore-js/components";
 *
 * export function MarketingSwitch() {
 *   const prefs = useEmailPreferencesFlow();
 *   const marketing = prefs.data.categories.find((c) => c.key === "marketing");
 *   if (!marketing) return null;
 *   return (
 *     <label>
 *       <input
 *         type="checkbox"
 *         checked={marketing.enabled}
 *         disabled={!prefs.can.setCategory}
 *         onChange={(event) =>
 *           void prefs.actions.setCategory({
 *             category: "marketing",
 *             enabled: event.target.checked,
 *           })
 *         }
 *       />
 *       News and offers
 *     </label>
 *   );
 * }
 * ```
 */
export declare function useEmailPreferencesFlow(options?: UseEmailPreferencesFlowOptions): EmailPreferencesFlowState;
