export { createMockFartherShoreClient, deepMergeClient, type DeepPartial, type MockFartherShoreClientOptions, type MockTeamOptions, } from "./mock-client.js";
export { FartherShoreTestProvider, type FartherShoreTestProviderProps, } from "./test-provider.js";
export { mockLimitExceeded, mockRateLimited, mockApiError, } from "./error-builders.js";
export type { TeamRolesResource } from "../resources/account.js";
export type { TeamRoleKind, TeamRoleDefinition, TeamPermissionGroup, TeamRoles, TeamRoleCaller, CreateTeamRoleInput, UpdateTeamRoleInput, TeamRoleDeleted, TeamInvitation, TeamInvitationCreated, TeamInvitationAccepted, TeamMemberRoleUpdated, TeamMemberProductRolesUpdated, } from "../types.js";
export { expectRequiredSurfaces, getRequiredSurfaceReport, } from "./required-surfaces.js";
export { collectProvidedNodes, expectDependenciesSatisfied, getDependencyReport, } from "./dependencies.js";
export type { DependencyReport, ProductFacts, UnsatisfiedDependency, } from "../flows/dependency-graph.js";
