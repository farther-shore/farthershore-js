import type { FlowAccess } from "../flows/kit/index.js";
/**
 * Build a flow's access input from the member's permissions and gates, with
 * no plan requirement. Fail-closed while the component gate is unsettled.
 *
 * @param componentId - The managed component id whose access policy governs
 *   the feature (`"usage_card"`), or `null` for a surface with no component
 *   gate (the balance and bill-preview cards).
 */
export declare function usePlanFreeFlowAccess(componentId: string | null): FlowAccess;
