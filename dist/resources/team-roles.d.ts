import { type ClientContext } from "../config.js";
import type { TeamRoleDefinition, TeamRoles } from "../types.js";
import type { TeamRolesResource } from "./account.js";
/** One wire role → a team role, or null when the row is malformed (dropped
 *  rather than coerced into something the UI could act on). */
export declare function parseTeamRole(raw: unknown): TeamRoleDefinition | null;
/** Parse the `GET /me/team-roles` body. Order is the platform's (owner,
 *  admin, member, then custom roles by name). */
export declare function parseTeamRoles(raw: unknown): TeamRoles;
export declare function createTeamRolesResource(ctx: ClientContext): TeamRolesResource;
