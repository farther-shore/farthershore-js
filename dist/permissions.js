// Managed-RBAC client-side permission checks (FAR-700).
//
// The permission strings come SERVER-RESOLVED from `GET /me` (the same
// row-backed source the gateway-token mint uses) — the SDK never decodes
// tokens client-side. `"*"` is the full-access claim (personal orgs and
// RBAC-off products always resolve to `["*"]`), so it grants EVERY key.
//
// ⚠️ UX ONLY: gating rendered UI on these checks hides affordances a user
// can't exercise, but the gateway's `permission` constraint is the security
// boundary — a request without the required permission is denied at the edge
// regardless of what the client renders.
// `permissionGrants` (exact-membership check) was DELETED with the
// permissions-kernel port: `permissionSatisfies` is the ONE grant rule (a
// strict superset — it adds the `<subject>:*` rung). Hosts that imported
// `permissionGrants` migrate by renaming the call.
/**
 * Checks whether a string is a well-formed permission: the global wildcard
 * `*`, or a non-empty subject and a non-empty verb separated by the first `:`
 * (e.g. `"invoice:read"`).
 *
 * Subjects derived from routes may contain dots, spaces, slashes, and further
 * colons.
 *
 * @param permission - The value to check.
 * @returns `true` when `permission` is a well-formed permission string.
 * @category Access
 */
export function isValidPermissionRequirement(permission) {
    if (typeof permission !== "string")
        return false;
    if (permission === "*")
        return true;
    const separator = permission.indexOf(":");
    if (separator <= 0 || separator === permission.length - 1) {
        return false;
    }
    const subject = permission.slice(0, separator);
    return subject !== "*";
}
/**
 * Checks whether a set of granted permissions satisfies a required one. Use it
 * to hide UI the user cannot act on; the gateway still enforces permissions on
 * every request.
 *
 * A requirement is met by the global grant `"*"`, by the subject wildcard
 * `"<subject>:*"`, or by the exact permission. Verbs are never widened: a
 * `billing:write` grant does not satisfy `billing:refund`. A required
 * `"<subject>:*"` is met by any grant on that subject. An empty grant list
 * satisfies nothing.
 *
 * @param required - The permission needed, e.g. `"invoice:read"`.
 * @param granted - The permissions the current user holds.
 * @returns `true` when `granted` satisfies `required`.
 * @category Access
 */
export function permissionSatisfies(required, granted) {
    if (!isValidPermissionRequirement(required))
        return false;
    if (granted.includes("*"))
        return true;
    if (granted.includes(required))
        return true;
    const idx = required.indexOf(":");
    if (idx > 0 && idx < required.length - 1) {
        const subject = required.slice(0, idx);
        // A literal "*" subject never takes the subject-wildcard rung — only the
        // bare "*" grant is global (canonical parity; corpus vector `*:read ["*:*"]`).
        if (subject !== "*" && granted.includes(`${subject}:*`))
            return true;
        if (required.slice(idx + 1) === "*" && subject !== "*") {
            const prefix = `${subject}:`;
            return granted.some((permission) => isValidPermissionRequirement(permission) &&
                permission.startsWith(prefix));
        }
    }
    return false;
}
