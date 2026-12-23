import type { AccessRequest, AuditLogPage, BillPreview, LegalConsentStatus, OpaqueBillPreview, TransparentBillPreview, NotificationPreferences, SubscriptionContextsResult, TeamListResult } from "../types.js";
import type { RawPortalPlan } from "../bootstrap.js";
export declare const MOCK_BUSINESS_ID = "bus_acme_demo";
export declare const MOCK_ENVIRONMENT_ID = "env_mock_local";
export declare const mockUser: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    imageUrl: null;
    primaryEmailAddress: {
        emailAddress: string;
    };
};
export declare const mockPlans: RawPortalPlan[];
export type MockApiKey = {
    id: string;
    keyPrefix: string;
    label: string | null;
    status: string;
    createdAt: string;
    lastUsedAt: string | null;
    revokedAt: string | null;
    kind: "PERSONAL" | "SERVICE";
    memberId: string | null;
    serviceAccountId: string | null;
    serviceAccountName: string | null;
    createdBy: string | null;
    plaintext?: string;
};
export type MockState = {
    legalRequired: boolean;
    nextKey: number;
    keys: MockApiKey[];
    serviceAccounts: Array<{
        id: string;
        name: string;
        state: "PENDING" | "ACTIVE";
        requestedPermissions: string[];
        grantedPermissions: string[];
        createdBy: string | null;
        approvedBy: string | null;
        createdAt: string;
        activatedAt: string | null;
        revokedAt: string | null;
        usageLimits: Array<{
            quantity: string;
            mode: "BLOCK" | "NOTIFY";
            notifyAtPct?: number;
        } & ({
            limitUnits: number;
            limitCents?: never;
        } | {
            limitCents: number;
            limitUnits?: never;
        })>;
        credentialApprovals: [];
    }>;
    subscription: Record<string, unknown>;
    /** The signed-in member's own access requests. */
    accessRequests: AccessRequest[];
    notificationPreferences: NotificationPreferences;
    mePermissions: string[];
    meRoles: string[];
    /** Which disclosure shape `GET /me/bill-preview` serves — the plan's
     *  `spendPolicy.disclosure`. Defaults to `transparent`; flip to `opaque` to
     *  render the allowance-only preview. */
    billPreviewDisclosure: "transparent" | "opaque";
    /** The team roles `GET /me/team-roles` lists after Owner — the built-in
     *  Admin and Member, then custom roles. Editable in mock mode, so the mock
     *  keeps them in state. */
    teamRoles: MockTeamRole[];
    teamCaller: import("./team-roles.js").MockTeamCaller;
    teamMembers: import("./team-roles.js").MockTeamMember[];
    teamInvitations: import("./team-roles.js").MockTeamInvitation[];
    teamOrganizationOwnerIds: string[];
    teamProductRoles: Record<string, string[]>;
    rbacSettings: import("../types.js").RbacSettings;
    nextTeamId: number;
    /** Usage limits created in this preview (none to begin with). */
    usageLimits: import("../types.js").UsageLimit[];
    nextUsageLimitId: number;
};
/** One non-owner team role as the mock stores it. */
export type MockTeamRole = {
    instanceId?: string;
    /** Seed version; omitted seed starts at zero. */
    version?: number;
    key: string;
    name: string;
    kind: "builtin" | "custom";
    permissions: string[];
    defaultPermissions?: string[];
};
/** A representative slice of the team permission vocabulary — what team
 *  roles draw from in mock mode. */
export declare const MOCK_TEAM_VOCABULARY: readonly string[];
/** Section titles for the mock team permission catalog. */
export declare const MOCK_TEAM_PERMISSION_TITLES: Readonly<Record<string, string>>;
export declare const mockTeam: TeamListResult;
export declare function createMockState(): MockState;
export declare const mockState: MockState;
export declare function resetMockState(): void;
/** Transparent disclosure: windows + rated / funded / receivable totals +
 *  nanodollar allowance balances. */
export declare const mockBillPreviewTransparent: TransparentBillPreview;
/** Opaque disclosure: allowance shape ONLY — no windows, totals, or amounts. */
export declare const mockBillPreviewOpaque: OpaqueBillPreview;
export declare function mockBillPreview(state?: MockState): BillPreview;
export declare const mockResolve: {
    schemaVersion: number;
    business: {
        id: string;
        name: string;
        docsEnabled: boolean;
        displayName: string;
        description: string;
        featuredCompiledPlanId: string;
        runtimeHostname: string;
        portalHostname: string;
        iconUrl: null;
        logoUrl: null;
        docsBaseUrl: string;
        legal: {
            documents: {
                terms: {
                    title: string;
                    url: string;
                    acceptanceMode: string;
                    effectiveDate: string;
                };
                privacy: {
                    title: string;
                    url: string;
                    acceptanceMode: string;
                    effectiveDate: string;
                };
            };
        };
        meters: {
            key: string;
            display: string;
            unit: string;
        }[];
        declaredResources: {
            name: string;
            display: string;
            scope: string;
        }[];
    };
    environment: {
        id: string;
        name: string;
        slug: string;
        branch: string;
        billingMode: string;
        customerAuthStrategy: string;
    };
    plans: import("../generated/catalog-types.js").PortalPlanWire[];
    frontendReleaseHash: string;
};
export declare const mockUsage: {
    meterLabels: {};
    summary: {
        requests: number;
        tokens: number;
        dollars: number;
    };
    items: {
        id: string;
        timestamp: string;
        operation: string;
        apiKeyPrefix: string;
        statusCode: number;
        status: string;
        type: string;
        latencyMs: number;
        dimensions: {
            requests: number;
            tokens: number;
            dollars: number;
        };
        customerBillable: boolean;
        trafficClass: string;
        limitProfile: string;
    }[];
    billingBasis: string;
    exact: boolean;
    sampledEvents: number;
    periodStart: string;
    periodEnd: string;
};
export declare const mockLegalConsentAccepted: LegalConsentStatus;
export declare const mockLegalConsentPrompt: LegalConsentStatus;
export declare function mockMe(state?: MockState): Record<string, unknown>;
export declare const mockSubscriptionContexts: SubscriptionContextsResult;
export declare const mockAuditLogs: AuditLogPage;
