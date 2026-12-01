"use client";
// The account flows' React hooks: data export, data erasure and email
// preferences. Each feeds its flow (src/flows/*) from the reads and
// permission checks the managed components already make, so a hook, the
// parts and the default components all see the same answer.
import { useEffect, useMemo, useRef } from "react";
import { createDataErasureFlow, resolveDataErasureCopy, } from "../flows/data-erasure.js";
import { createDataExportFlow, resolveDataExportCopy, } from "../flows/data-export.js";
import { createEmailPreferencesFlow, resolveEmailPreferencesCopy, } from "../flows/email-preferences.js";
import { clientScope } from "../flows/kit/index.js";
import { useBootstrap, useFartherShore, useFsAuth, useMe, useNotificationPreferences, useSubscriptionContexts, } from "../react/index.js";
import { useReactiveOrganizationId } from "../react/organization-context.js";
import { useOptionalReadScope } from "../react/scope.js";
import { usePermissionAction } from "./permission-gate.js";
import { useHostedFlow } from "./use-hosted-flow.js";
const NO_INPUT = Object.freeze({});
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
export function useDataExportFlow(options = {}) {
    const fs = useFartherShore();
    const businessId = fs.context.businessId;
    const organizationId = useReactiveOrganizationId();
    const { flow, snapshot } = useHostedFlow(options.flow, () => createDataExportFlow({ fs }), NO_INPUT, 
    // One flow per organization: the old one is disposed on a switch.
    [fs, businessId, organizationId]);
    const copy = useMemo(() => resolveDataExportCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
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
export function useDataErasureFlow(options = {}) {
    const fs = useFartherShore();
    const businessId = fs.context.businessId;
    const organizationId = useReactiveOrganizationId();
    const auth = useFsAuth();
    const boot = useBootstrap();
    const me = useMe();
    const contexts = useSubscriptionContexts();
    const selected = contexts.data?.contexts.find((c) => c.organizationId ===
        (contexts.data?.selectedOrganizationId ??
            contexts.data?.defaultOrganizationId));
    const team = selected?.ownerType === "team_organization";
    const canEraseOrganization = team && auth.authzLoaded && auth.hasPermission("team:assign_product_role");
    const input = useMemo(() => ({
        signedIn: auth.signedIn,
        hasCustomer: !!me.data?.subscriber,
        siteName: boot.data?.branding.displayName ?? "",
        team,
        canEraseOrganization,
        organizationsLoading: contexts.isLoading,
        organizationId: selected?.organizationId ?? null,
    }), [
        auth.signedIn,
        me.data?.subscriber,
        boot.data?.branding.displayName,
        team,
        canEraseOrganization,
        contexts.isLoading,
        selected?.organizationId,
    ]);
    const signOut = useRef(auth.signOut);
    signOut.current = auth.signOut;
    const { flow, snapshot } = useHostedFlow(options.flow, (initial) => createDataErasureFlow({
        fs,
        signOut: () => signOut.current(),
        input: initial,
    }), input, 
    // One flow per organization: a confirmation typed for one is never
    // carried to the next.
    [fs, businessId, organizationId]);
    // The data is gone and the session ended: hand over to the host, once.
    const onCompleted = useRef(options.onCompleted);
    onCompleted.current = options.onCompleted;
    const completed = useRef(false);
    const signedOut = snapshot.data.signedOut;
    useEffect(() => {
        if (!signedOut || completed.current)
            return;
        completed.current = true;
        onCompleted.current?.();
    }, [signedOut]);
    const copy = useMemo(() => resolveDataErasureCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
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
export function useEmailPreferencesFlow(options = {}) {
    const prefs = useNotificationPreferences();
    // notification:read is the concrete self-scoped inbox verb that includes
    // updating the current member's own channel opt-outs.
    const { disabled } = usePermissionAction("notification:read");
    const input = useMemo(() => ({
        preferences: prefs.data ?? null,
        loading: prefs.isLoading === true,
        error: prefs.error ?? null,
        canUpdate: !disabled,
    }), [prefs.data, prefs.isLoading, prefs.error, disabled]);
    const update = useRef(prefs.update);
    update.current = prefs.update;
    const scope = useOptionalReadScope();
    const { flow, snapshot } = useHostedFlow(options.flow, (initial) => createEmailPreferencesFlow({
        update: (patch) => update.current(patch),
        input: initial,
        scope: () => clientScope(scope.fs),
    }), input, [scope.fs, scope.businessId, scope.organizationId]);
    const copy = useMemo(() => resolveEmailPreferencesCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
