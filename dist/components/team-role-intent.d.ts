import type { FartherShoreClient } from "../client.js";
import type { RbacRole, TeamRoleDefinition } from "../types.js";
import type { EditResult } from "./team-shared.js";
declare const openedIntent: unique symbol;
type Snapshot<T> = Readonly<Omit<T, "permissions" | "defaultPermissions" | "vocabulary">> & {
    readonly permissions: readonly string[];
    readonly defaultPermissions?: readonly string[];
    readonly vocabulary?: readonly string[];
};
type Intent<S, T, R> = Readonly<{
    [openedIntent]: true;
    scope: S;
    roleKey: string;
    revision: R;
    display: Snapshot<T>;
}>;
export type TeamRoleIntent = Intent<"team", TeamRoleDefinition, string>;
export type ProductRoleIntent = Intent<"product", RbacRole, undefined>;
export type RoleActionIntent = TeamRoleIntent | ProductRoleIntent;
export declare function openRoleIntent(scope: "team", role: TeamRoleDefinition): TeamRoleIntent;
export declare function openRoleIntent(scope: "product", role: RbacRole): ProductRoleIntent;
export declare function saveRoleIntent(fs: FartherShoreClient, intent: RoleActionIntent, result: EditResult): Promise<TeamRoleDefinition> | Promise<RbacRole>;
export declare function deleteRoleIntent(fs: FartherShoreClient, intent: TeamRoleIntent): ReturnType<FartherShoreClient["team"]["roles"]["remove"]>;
export declare function deleteRoleIntent(fs: FartherShoreClient, intent: ProductRoleIntent): ReturnType<FartherShoreClient["rbac"]["roles"]["remove"]>;
export {};
