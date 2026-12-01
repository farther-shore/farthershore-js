"use client";
import { useMemo, useRef } from "react";
import { createBillingSummaryFlow, resolveBillingSummaryCopy, } from "../flows/billing-summary.js";
import { clientScope } from "../flows/kit/index.js";
import { useBilling, useBillPreview, usePinnedPlan } from "../react/index.js";
import { useOptionalReadScope } from "../react/scope.js";
import { usePermissionAction } from "./permission-gate.js";
import { useHostedFlow } from "./use-hosted-flow.js";
/**
 * The billing summary with no markup: the plan and subscription status, a
 * scheduled cancellation (and `keepSubscription` to take it back), the
 * remaining prepaid balance, and the money actions — `manageBilling` opens
 * the billing portal and `buyTopUp` starts a top-up checkout. `can` says
 * which the member may run.
 *
 * @param options - A flow to share, and string overrides.
 * @category Billing
 * @example A custom billing line
 * ```tsx
 * import { useBillingSummaryFlow } from "@farthershore/farthershore-js/components";
 *
 * export function PlanLine() {
 *   const billing = useBillingSummaryFlow();
 *   return (
 *     <p>
 *       {billing.data.planName ?? "—"}
 *       {billing.can.manageBilling && (
 *         <button type="button" onClick={() => void billing.actions.manageBilling()}>
 *           Manage
 *         </button>
 *       )}
 *     </p>
 *   );
 * }
 * ```
 */
export function useBillingSummaryFlow(options = {}) {
    const { fs, businessId, organizationId } = useOptionalReadScope();
    const billing = useBilling();
    // The billing portal and top-ups change payment state (the platform gates
    // them on invoice:pay); taking back a scheduled cancellation rides the
    // permission the platform enforces for it, subscription:restore.
    const { allowed: canPay } = usePermissionAction("invoice:pay");
    const { allowed: canRestore } = usePermissionAction("subscription:restore");
    const { plan } = usePinnedPlan();
    const preview = useBillPreview();
    const input = useMemo(() => ({
        subscription: billing.data ?? null,
        loading: billing.isLoading === true,
        error: billing.error ?? null,
        plan: plan ?? null,
        preview: preview.data ?? null,
        canPay,
        canRestore,
    }), [
        billing.data,
        billing.isLoading,
        billing.error,
        plan,
        preview.data,
        canPay,
        canRestore,
    ]);
    const latest = useRef(billing);
    latest.current = billing;
    const { flow, snapshot } = useHostedFlow(options.flow, (initial) => createBillingSummaryFlow({
        openBillingPortal: (request) => latest.current.openBillingPortal(request),
        addFunds: (request) => latest.current.addFunds(request),
        restore: () => latest.current.restore(),
        returnUrl: () => typeof window !== "undefined" ? window.location.href : undefined,
        navigate: (url, destination) => {
            if (typeof window === "undefined")
                return;
            if (destination === "portal")
                window.location.href = url;
            else
                window.location.assign(url);
        },
        input: initial,
        // A portal or checkout URL fetched for one organization must not be
        // opened once the customer has switched to another.
        scope: () => clientScope(fs),
    }), input, 
    // One flow per organization: the old one is disposed on a switch.
    [fs, businessId, organizationId]);
    const copy = useMemo(() => resolveBillingSummaryCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
