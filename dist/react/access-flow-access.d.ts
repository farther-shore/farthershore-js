import type { FlowAccess } from "../flows/kit/index.js";
/**
 * Build an access-management flow's access input.
 *
 * @param options.honorReadOnly - Apply the surrounding read-only gate. The
 *   role editor and the component access panel never did; every other
 *   access surface does.
 */
export declare function useAccessFlowAccess(options: {
    honorReadOnly: boolean;
}): FlowAccess;
