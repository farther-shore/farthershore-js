// Team roles — the typed client surface the Team page's role UI talks to
// (`fs.team.roles`). See `TeamRolesResource` in ./account.ts for the contract.
//
// WIRE (portal `/me` routes; shapes are `@farthershore/contracts/rbac`
// `TeamRolesDto` / `TeamRoleDto` / `DeleteTeamRoleResponse`, projected into
// the SDK's own contracts-free types — the drift guard is
// test/team-roles-contract-drift.test.ts):
//
//   list()     GET    /me/team-roles               → { catalog, roles, caller }
//   create()   POST   /me/team-roles               { name, key?, permissions }
//   update()   PATCH  /me/team-roles/:roleKey      { expectedRevision, name?, permissions? }
//   remove()   DELETE /me/team-roles/:roleKey      → { deleted, reassignedMemberCount }
//   assign()   PATCH  /me/team/:membershipId       { teamRole }
import { FartherShoreApiError } from "../errors/index.js";
import { readAccount, mePath, requireBusinessId, writeAccount, } from "./_shared.js";
function strings(value) {
    return Array.isArray(value)
        ? value.filter((item) => typeof item === "string")
        : [];
}
function record(value) {
    return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : null;
}
const KINDS = ["owner", "builtin", "custom"];
/** One wire role → a team role, or null when the row is malformed (dropped
 *  rather than coerced into something the UI could act on). */
export function parseTeamRole(raw) {
    const row = record(raw);
    if (!row || typeof row.key !== "string" || row.key.length === 0)
        return null;
    const kind = KINDS.find((k) => k === row.kind);
    if (!kind ||
        typeof row.revision !== "string" ||
        !row.revision.length ||
        row.revision.length > 256 ||
        !Number.isSafeInteger(row.version) ||
        row.version < 0)
        return null;
    return {
        key: row.key,
        version: row.version,
        revision: row.revision,
        name: typeof row.name === "string" && row.name ? row.name : row.key,
        kind,
        permissions: strings(row.permissions),
        ...(Array.isArray(row.defaultPermissions)
            ? { defaultPermissions: strings(row.defaultPermissions) }
            : {}),
        memberCount: typeof row.memberCount === "number" && row.memberCount >= 0
            ? row.memberCount
            : 0,
    };
}
function parseGroup(raw) {
    const row = record(raw);
    if (!row || typeof row.resource !== "string")
        return null;
    return {
        resource: row.resource,
        title: typeof row.title === "string" && row.title ? row.title : row.resource,
        permissions: strings(row.permissions),
    };
}
/** Parse the `GET /me/team-roles` body. Order is the platform's (owner,
 *  admin, member, then custom roles by name). */
export function parseTeamRoles(raw) {
    const body = record(raw);
    const catalog = (Array.isArray(body?.catalog) ? body.catalog : [])
        .map(parseGroup)
        .filter((group) => group !== null);
    const roles = (Array.isArray(body?.roles) ? body.roles : [])
        .map(parseTeamRole)
        .filter((role) => role !== null);
    // A missing ceiling grants nothing (fail closed: the UI greys every
    // permission and the platform decides).
    const caller = record(body?.caller);
    return {
        catalog,
        roles,
        caller: {
            ownerTier: caller?.ownerTier === true,
            independentOwner: caller?.independentOwner === true,
            grantable: strings(caller?.grantable),
            actions: strings(caller?.actions),
        },
    };
}
function requireRole(raw, action) {
    const role = parseTeamRole(raw);
    if (!role) {
        // Keep a garbled 2xx inside the SDK error model (the resources.ts
        // precedent) rather than handing the UI a half-parsed role.
        throw new FartherShoreApiError(502, "invalid_response", `team.roles.${action}: the response was not a team role`, raw);
    }
    return role;
}
export function createTeamRolesResource(ctx) {
    const rolePath = (businessId, key) => mePath(businessId, `/team-roles/${encodeURIComponent(key)}`);
    return {
        async list(opts) {
            const businessId = requireBusinessId(ctx);
            const raw = await readAccount(ctx, "teamRoles", {
                method: "GET",
                path: mePath(businessId, "/team-roles"),
                recoverAuth: false,
            }, opts);
            return parseTeamRoles(raw);
        },
        async create(input) {
            const businessId = requireBusinessId(ctx);
            const raw = await writeAccount(ctx, "teamRoles", {
                method: "POST",
                path: mePath(businessId, "/team-roles"),
                body: {
                    name: input.name,
                    ...(input.key !== undefined ? { key: input.key } : {}),
                    permissions: input.permissions,
                },
            });
            return requireRole(raw, "create");
        },
        async update(key, input) {
            const businessId = requireBusinessId(ctx);
            const raw = await writeAccount(ctx, "teamRoles", {
                method: "PATCH",
                path: rolePath(businessId, key),
                body: {
                    expectedRevision: input.expectedRevision,
                    ...(input.name !== undefined ? { name: input.name } : {}),
                    ...(input.permissions !== undefined
                        ? { permissions: input.permissions }
                        : {}),
                },
            });
            return requireRole(raw, "update");
        },
        async remove(key, input) {
            const businessId = requireBusinessId(ctx);
            const raw = record(await writeAccount(ctx, "teamRoles", {
                method: "DELETE",
                path: rolePath(businessId, key),
                body: { expectedRevision: input.expectedRevision },
            }));
            if (typeof raw?.deleted !== "string" ||
                typeof raw.reassignedMemberCount !== "number" ||
                !Number.isInteger(raw.reassignedMemberCount) ||
                raw.reassignedMemberCount < 0) {
                throw new FartherShoreApiError(502, "invalid_response", "team.roles.remove: the response was not a role deletion", raw);
            }
            return {
                deleted: raw.deleted,
                reassignedMemberCount: raw.reassignedMemberCount,
            };
        },
        async assign(membershipId, teamRole) {
            const businessId = requireBusinessId(ctx);
            return writeAccount(ctx, "membership", {
                method: "PATCH",
                path: mePath(businessId, `/team/${encodeURIComponent(membershipId)}`),
                body: { teamRole },
            });
        },
    };
}
