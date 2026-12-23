/**
 * Where asking for a permission stands:
 *  - `unavailable`: there is nothing to ask for or nobody to ask. The member
 *    already holds the permission, is signed out, no permission was given,
 *    owners and admins cannot grant it, or the business does not use roles.
 *  - `loading`: the member's own requests are being read.
 *  - `available`: the member can ask.
 *  - `requested`: a request is open and waits for an owner or admin.
 *  - `denied`: an owner or admin denied the member's latest request. They can
 *    ask again.
 */
export type PermissionRequestStatus = "unavailable" | "loading" | "available" | "requested" | "denied";
/** What {@link usePermissionRequest} returns. */
export interface PermissionRequest {
    status: PermissionRequestStatus;
    /** Ask the organization's owners and admins for the permission. Rejects
     *  when the request could not be sent. */
    request(input?: {
        note?: string;
    }): Promise<void>;
}
/**
 * Ask for one permission the signed-in member lacks, and know whether they
 * already did. `AccessDenied`, a denied `PermissionGate` and
 * `RequestAccessButton` use it; use it yourself beside a control you disabled
 * or after a request was refused.
 *
 * @param permission - The missing permission, as `<subject>:<verb>`. Pass
 *   null while nothing is missing.
 * @returns Where the request stands, and the function that sends it.
 * @category Access
 * @example Offer a request after a refused action
 * ```tsx
 * import { PermissionDeniedError } from "@farthershore/farthershore-js/errors";
 * import { usePermissionRequest } from "@farthershore/farthershore-js/react";
 *
 * export function RefusedNotice({ error }: { error: unknown }) {
 *   const access = usePermissionRequest(
 *     error instanceof PermissionDeniedError ? error.permission : null,
 *   );
 *   if (access.status === "requested") return <p>Request sent.</p>;
 *   if (access.status !== "available" && access.status !== "denied") return null;
 *   return (
 *     <button type="button" onClick={() => void access.request()}>
 *       {access.status === "denied" ? "Denied. Ask again" : "Request access"}
 *     </button>
 *   );
 * }
 * ```
 */
export declare function usePermissionRequest(permission: string | null | undefined): PermissionRequest;
