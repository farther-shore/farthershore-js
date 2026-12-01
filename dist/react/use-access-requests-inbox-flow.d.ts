import { type AccessRequestsInboxCopy, type AccessRequestsInboxFlow, type AccessRequestsInboxSnapshot } from "../flows/access-requests-inbox.js";
export interface UseAccessRequestsInboxFlowOptions {
    /** Share one flow between distant components. */
    flow?: AccessRequestsInboxFlow;
    /** Whether the viewer may approve or deny requests. When `false` nothing
     *  is read and nothing is shown. @default false */
    canManage?: boolean;
    /** Replace any of the default strings. */
    copy?: Partial<AccessRequestsInboxCopy>;
}
/** What {@link useAccessRequestsInboxFlow} returns. */
export interface AccessRequestsInboxFlowState extends AccessRequestsInboxSnapshot {
    actions: AccessRequestsInboxFlow["actions"];
    /** The flow behind this state. Pass it to `<AccessRequests.Root flow>`. */
    flow: AccessRequestsInboxFlow;
    copy: AccessRequestsInboxCopy;
}
/**
 * The access-requests inbox with no markup: members' pending requests and
 * approving or denying each. Nothing is read unless `canManage` is passed;
 * inside a read-only gate nothing can be resolved.
 *
 * @param options - The manage flag, a flow to share, and string overrides.
 * @category Access
 * @example Count of pending requests
 * ```tsx
 * import { useAccessRequestsInboxFlow } from "@farthershore/farthershore-js/react";
 *
 * export function PendingBadge() {
 *   const inbox = useAccessRequestsInboxFlow({ canManage: true });
 *   return inbox.status === "ready" ? (
 *     <span>{inbox.data.pending.length}</span>
 *   ) : null;
 * }
 * ```
 */
export declare function useAccessRequestsInboxFlow(options?: UseAccessRequestsInboxFlowOptions): AccessRequestsInboxFlowState;
