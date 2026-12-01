import type { TeamResource } from "../resources/account.js";
import type { RbacSettings, TeamInvitation, TeamMember } from "../types.js";
import { type MockTeamRole } from "./fixtures.js";
export interface MockTeamCaller {
    userExternalId: string;
    email: string | null;
}
export interface MockTeamMember extends TeamMember {
    teamRole: string;
    /** Additional action grants for deferred invitation checks. */
    directPermissions?: string[];
}
export interface MockTeamInvitation extends TeamInvitation {
    teamRole: string;
    token: string;
    inviterCeiling?: string[];
}
export interface MockTeamState {
    teamCaller: MockTeamCaller;
    teamMembers: MockTeamMember[];
    teamInvitations: MockTeamInvitation[];
    teamRoles: MockTeamRole[];
    teamOrganizationOwnerIds: string[];
    teamProductRoles: Record<string, string[]>;
    rbacSettings: RbacSettings;
    nextTeamId: number;
    mandatoryChangeControl: boolean;
}
/** Optional second argument to createMockFartherShoreClient enables team state.
 * Every privilege defaults closed; seed membership, roles and independent ownership. */
export interface MockTeamOptions {
    caller?: Partial<MockTeamCaller>;
    members?: MockTeamMember[];
    invitations?: MockTeamInvitation[];
    roles?: MockTeamRole[];
    /** Organization ownership is independent of subscriber seats. */
    organizationOwnerUserIds?: string[];
    productRoles?: Record<string, string[]>;
    rbacSettings?: RbacSettings;
    mandatoryChangeControl?: boolean;
}
export declare function createMockTeamState(options: MockTeamOptions): MockTeamState;
export declare function createMockTeamResource(state: MockTeamState): TeamResource;
/** Translate HTTP routes through the same methods used by seeded clients. */
export declare function handleMockTeamRequest(state: MockTeamState, method: string, suffix: string, body: Record<string, unknown>): Promise<Response | null>;
