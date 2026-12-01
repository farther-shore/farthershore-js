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
export declare function isValidPermissionRequirement(permission: string | null | undefined): permission is string;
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
export declare function permissionSatisfies(required: string, granted: readonly string[]): boolean;
