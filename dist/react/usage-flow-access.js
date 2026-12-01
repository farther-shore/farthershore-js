"use client";
// The access input of the usage, usage-limits, balance, bill-preview, plans
// and cancel flows.
//
// `useFlowAccess` (./flow.ts) also folds in the customer's plan and the `/me`
// read, because the features it was written for show a plan prompt. These
// surfaces never have: a usage card renders for a customer between plans, and
// a failed `/me` read shows the card's own error; the plans picker is what a
// customer WITHOUT a plan uses, and cancelling has no plan gate either. So
// their access is the component gate, the read-only gate and the member's
// permissions only. It reads no data, so it works without a provider above.
import { useContext, useMemo } from "react";
import { componentGateState, PassedGateContext, permissionActionAllowed, usePermissionReadOnly, } from "./gate-context.js";
import { useOptionalFsAuth } from "./mounted-context.js";
/**
 * Build a flow's access input from the member's permissions and gates, with
 * no plan requirement. Fail-closed while the component gate is unsettled.
 *
 * @param componentId - The managed component id whose access policy governs
 *   the feature (`"usage_card"`), or `null` for a surface with no component
 *   gate (the balance and bill-preview cards).
 */
export function usePlanFreeFlowAccess(componentId) {
    const auth = useOptionalFsAuth();
    const readOnly = usePermissionReadOnly();
    const passed = useContext(PassedGateContext);
    // A gate above already decided to show this feature (granted, or shown
    // disabled / read-only): the flow must not hide what the gate shows.
    const shown = componentId !== null && passed.has(componentId);
    return useMemo(() => {
        const gate = componentId === null
            ? { settled: true, granted: true }
            : componentGateState(auth, componentId);
        return {
            hasPermission: (permission) => permissionActionAllowed(auth, permission),
            readOnly,
            hasPlanAccess: true,
            canView: shown || gate.granted,
            settled: shown || gate.settled,
        };
    }, [auth, componentId, readOnly, shown]);
}
