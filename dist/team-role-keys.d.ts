/** Keys a custom team role may never take. Keys starting with `account_` are
 *  reserved too. */
export declare const RESERVED_TEAM_ROLE_KEYS: readonly string[];
/** A custom team role key: lowercase snake, 2–48 chars, starts with a letter. */
export declare const TEAM_ROLE_KEY_PATTERN: RegExp;
/** Most custom team roles one team may define. */
export declare const MAX_CUSTOM_TEAM_ROLES = 50;
/**
 * Checks whether a key can name a new custom team role, and explains why not.
 * The platform applies the same rules.
 *
 * A key must be 2–48 lowercase letters, digits, or underscores, starting with
 * a letter, and must not be reserved (`owner`, `admin`, `member`, `viewer`, or
 * anything starting with `account_`).
 *
 * @param key - The proposed role key.
 * @returns A message describing the problem, or `null` when the key is valid.
 * @category Team
 */
export declare function customTeamRoleKeyProblem(key: string): string | null;
/**
 * Derives a role key from a role name, e.g. `"Billing viewer"` becomes
 * `billing_viewer`. The platform derives keys the same way.
 *
 * The result can still be reserved or invalid, so check it with
 * {@link customTeamRoleKeyProblem}.
 *
 * @param name - The role's display name.
 * @returns The derived key, at most 48 characters.
 * @category Team
 */
export declare function deriveTeamRoleKey(name: string): string;
