// Custom team role keys — the rules the Team page uses to preview and check a
// new role's key before it is sent.
//
// FAITHFUL COPY of `deriveTeamRoleKey`, `customTeamRoleKeyProblem`,
// `TEAM_ROLE_KEY_PATTERN`, `RESERVED_TEAM_ROLE_KEYS` and
// `MAX_CUSTOM_TEAM_ROLES` in `@farthershore/contracts` (`rbac.ts`). The
// published SDK bundle must stay contracts-free
// (`scripts/check-dist-contracts-free.mjs`), so a TEST-ONLY parity guard
// (`test/team-roles-contract-drift.test.ts`) asserts this copy agrees with the
// canonical functions over a shared golden table. The platform applies the
// same rules, so the key previewed here is the key the role gets.
/** Keys a custom team role may never take. Keys starting with `account_` are
 *  reserved too. */
export const RESERVED_TEAM_ROLE_KEYS = [
    "owner",
    "admin",
    "member",
    "viewer",
];
/** A custom team role key: lowercase snake, 2–48 chars, starts with a letter. */
export const TEAM_ROLE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,47}$/;
/** Most custom team roles one team may define. */
export const MAX_CUSTOM_TEAM_ROLES = 50;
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
export function customTeamRoleKeyProblem(key) {
    if (!TEAM_ROLE_KEY_PATTERN.test(key)) {
        return "Role key must be 2-48 lowercase letters, digits or underscores, starting with a letter.";
    }
    if (RESERVED_TEAM_ROLE_KEYS.includes(key) || key.startsWith("account_")) {
        return `Role key '${key}' is reserved.`;
    }
    return null;
}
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
export function deriveTeamRoleKey(name) {
    return name
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^[^a-z]+/, "")
        .slice(0, 48)
        .replace(/_+$/, "");
}
