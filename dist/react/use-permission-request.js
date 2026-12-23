"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isRolesUnused } from "../flows/access-shared.js";
import { isValidPermissionRequirement } from "../permissions.js";
import { useOptionalFsAuth } from "./mounted-context.js";
import { useOptionalReadScope } from "./scope.js";
import { useResourceRead } from "./use-async.js";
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
export function usePermissionRequest(permission) {
    const auth = useOptionalFsAuth();
    const { fs, businessId, organizationId } = useOptionalReadScope();
    // Ask where the permission is missing: `RequestScopedFsAuth` may name
    // another organization than the selected one.
    const target = auth?.organizationId;
    const missing = fs !== null &&
        auth !== null &&
        auth.signedIn &&
        auth.authzLoaded &&
        isValidPermissionRequirement(permission) &&
        !auth.hasPermission(permission)
        ? permission
        : null;
    const asking = missing !== null;
    const own = useResourceRead(async ({ signal }) => fs && asking
        ? fs.rbac.accessRequests.mine({ organizationId: target, signal })
        : null, [businessId, organizationId, target, asking], ["accessRequests", "me", businessId, organizationId, target, asking], "accessRequests");
    // What was just sent, until a read made after it answers: the read may be
    // slow or fail, and the member must still see that their request went out.
    const [filed, setFiled] = useState(null);
    useEffect(() => {
        if (filed && own.data && own.data !== filed.before)
            setFiled(null);
    }, [filed, own.data]);
    const justFiled = filed !== null &&
        filed.permission === missing &&
        filed.organizationId === organizationId &&
        filed.target === target &&
        // Another account may have signed in behind the same client.
        filed.identity === fs?.context.identityVersion;
    const shown = useRef(own.data);
    useEffect(() => {
        shown.current = own.data;
    }, [own.data]);
    const request = useCallback(async (input) => {
        if (!fs || missing === null)
            return;
        const note = input?.note?.trim();
        const identity = fs.context.identityVersion;
        await fs.rbac.accessRequests.create({
            permission: missing,
            ...(note ? { note } : {}),
            ...(target === undefined ? {} : { organizationId: target }),
        });
        // A read that landed while the request was out does not know about it.
        const before = shown.current;
        setFiled({
            permission: missing,
            organizationId,
            target,
            identity,
            before,
        });
    }, [fs, missing, target, organizationId]);
    // The open request if there is one, else the last answered one.
    const latest = own.data?.requests.find((entry) => entry.permission === missing)?.status;
    let status;
    if (missing === null || isRolesUnused(own.error))
        status = "unavailable";
    else if (justFiled || latest === "PENDING")
        status = "requested";
    else if (own.data && !own.data.permissions.includes(missing))
        status = "unavailable";
    else if (latest === "DENIED")
        status = "denied";
    // Asking again for an open request returns that request, so a failed read
    // still lets the member ask.
    else
        status = own.data || own.error ? "available" : "loading";
    return { status, request };
}
