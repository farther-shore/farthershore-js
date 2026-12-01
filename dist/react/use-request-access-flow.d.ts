import { type RequestAccessCopy, type RequestAccessFlow, type RequestAccessSnapshot } from "../flows/request-access.js";
export interface UseRequestAccessFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useRequestAccessFlow()` call returned. */
    flow?: RequestAccessFlow;
    /** Replace any of the default strings. */
    copy?: Partial<RequestAccessCopy>;
}
/** What {@link useRequestAccessFlow} returns: the flow's snapshot, plus its
 *  actions, the flow itself and the resolved strings. */
export interface RequestAccessFlowState extends RequestAccessSnapshot {
    actions: RequestAccessFlow["actions"];
    /** The flow behind this state. Pass it to `<RequestAccess.Root flow>`. */
    flow: RequestAccessFlow;
    copy: RequestAccessCopy;
}
/**
 * The whole request-access flow with no markup: the business's permissions,
 * the member's own requests, and the form that asks for one. Inside a
 * read-only gate the form cannot be sent.
 *
 * @param options - A flow to share, and string overrides.
 * @category Access
 * @example Ask for one permission
 * ```tsx
 * import { useRequestAccessFlow } from "@farthershore/farthershore-js/react";
 *
 * export function AskForReports() {
 *   const request = useRequestAccessFlow();
 *   if (request.status === "hidden" || request.status === "loading") return null;
 *   return (
 *     <button
 *       type="button"
 *       disabled={!request.can.submit || request.pending !== null}
 *       onClick={() => request.actions.submit({ permission: "reports:read" })}
 *     >
 *       Ask for reports
 *     </button>
 *   );
 * }
 * ```
 */
export declare function useRequestAccessFlow(options?: UseRequestAccessFlowOptions): RequestAccessFlowState;
