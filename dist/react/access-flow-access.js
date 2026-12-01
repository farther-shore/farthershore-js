"use client";
// The access input of the access-management flows (roles, members,
// invitations, access requests, component access).
//
// Unlike API keys or the audit log, these surfaces are not behind a managed
// component policy: each decides from the member's own permission claims and
// from what the platform says the caller may do on the team. So the access
// they hand their flow carries exactly what the pre-flow components read —
// `useOptionalFsAuth().hasPermission`, and the surrounding read-only gate only
// where the component honored it — and adds no plan or render gate of its own.
// Fail-closed: no auth layer means no permission.
//
// It stays here rather than in ./flow.ts: it reads the raw permission claims
// (no component policy resolution, unlike `useFlowAccess`), which is what
// these surfaces alone have always decided from.
import { useMemo } from "react";
import { usePermissionReadOnly } from "./gate-context.js";
import { useOptionalFsAuth } from "./mounted-context.js";
/**
 * Build an access-management flow's access input.
 *
 * @param options.honorReadOnly - Apply the surrounding read-only gate. The
 *   role editor and the component access panel never did; every other
 *   access surface does.
 */
export function useAccessFlowAccess(options) {
    const auth = useOptionalFsAuth();
    const gateReadOnly = usePermissionReadOnly();
    const readOnly = options.honorReadOnly && gateReadOnly;
    return useMemo(() => ({
        hasPermission: (permission) => auth?.hasPermission(permission) === true,
        readOnly,
        hasPlanAccess: true,
        canView: true,
        settled: true,
    }), [auth, readOnly]);
}
