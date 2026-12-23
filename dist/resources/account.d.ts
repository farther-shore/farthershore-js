import { type ClientContext } from "../config.js";
import type { AccessRequest, OwnAccessRequests, AuditLogPage, ComponentAccessPolicyRow, NotificationPreferences, NotificationPreferencesPatch, RbacCatalogEntry, RbacRole, RbacSettings, LegalAcceptance, SubscriberContext, SubscriptionContextsResult, TeamInvitation, TeamInvitationAccepted, TeamInvitationCreated, TeamListResult, TeamMemberRoleUpdated, TeamMemberProductRolesUpdated, TeamRoleDefinition, TeamRoleDeleted, TeamRoles, CreateTeamRoleInput, UpdateTeamRoleInput } from "../types.js";
export interface OrganizationsResource {
    /** The orgs through which the current user holds subscriptions to this
     *  product (B2B multi-org). Degrades to the empty shape on any error —
     *  exactly how the SSR portal treated it. Set `strict` only when a caller
     *  needs to render the read failure distinctly from a valid empty result. */
    contexts(opts?: {
        signal?: AbortSignal;
        strict?: boolean;
    }): Promise<SubscriptionContextsResult>;
}
export interface TeamResource {
    /** Team members on the current subscription. A failed read surfaces
     *  `{ ok:false, error }` (drives the SSR portal's read-only banner) — NOT a
     *  silent empty list. */
    list(opts?: {
        signal?: AbortSignal;
    }): Promise<TeamListResult>;
    /**
     * Track T2 — subscriber-team invitations. Managers (OWNER/ADMIN) invite by
     * email; the invitee accepts with the emailed token. Each method THROWS the
     * typed `FartherShoreApiError` on validation/authz failure.
     */
    invites: {
        /** Pending invitations (OWNER/ADMIN). */
        list(opts?: {
            signal?: AbortSignal;
        }): Promise<TeamInvitation[]>;
        /** Create an invitation. The invitee joins with `teamRole` (`owner` /
         *  `admin` / `member` / a custom role's key; default `member`). The role and
         *  `businessRoleKeys` must not grant more than the caller holds (403
         *  otherwise). Returns the invitation plus the one-time raw token. */
        create(input: {
            email: string;
            teamRole?: string;
            businessRoleKeys?: string[];
        }): Promise<TeamInvitationCreated>;
        /** Revoke a pending invitation. */
        revoke(invitationId: string): Promise<void>;
        /** Accept an invitation with its token. The signed-in user's email must
         *  match the invite (403 mismatch; 409 expired/already-used). */
        accept(token: string): Promise<TeamInvitationAccepted>;
    };
    remove(membershipId: string): Promise<void>;
    /**
     * Set-replace a member's Managed-RBAC product-role assignment:
     * the given list becomes the member's full assignment; `[]` clears it.
     * Every key must reference an existing role. Throws the typed
     * `FartherShoreApiError` on validation/authz failures.
     * Client-side role gating is UX only; the gateway's `permission`
     * constraint is the security boundary.
     */
    assignRoles(membershipId: string, roles: string[]): Promise<TeamMemberProductRolesUpdated>;
    /** The team-role surface: list, create, edit, delete and assign team
     *  roles. */
    roles: TeamRolesResource;
}
/**
 * Team roles (`fs.team.roles`) — the roles members hold on the team and what
 * each role can do on the team's account (billing, API keys, invites, …).
 * Every member holds exactly ONE team role: Owner (every permission, never
 * editable), the built-in Admin and Member (fixed names; permissions can be
 * narrowed and restored), or a custom role the team created.
 *
 * Team roles do NOT limit which product API routes a member can call — that
 * is product roles (`fs.rbac.*`, Managed RBAC).
 *
 * Nobody grants beyond their own: creating, editing or assigning a role that
 * holds a permission the caller lacks is refused (403). Every method THROWS
 * the typed `FartherShoreApiError` (no silent degradation).
 *
 * Wire: `GET|POST /me/team-roles`, `PATCH|DELETE /me/team-roles/:roleKey`,
 * `PATCH /me/team/:membershipId { teamRole }`.
 */
export interface TeamRolesResource {
    /** The permission catalog and every team role (needs `team:read`). */
    list(opts?: {
        signal?: AbortSignal;
    }): Promise<TeamRoles>;
    /** Create a custom role (needs `team:manage_rbac`). */
    create(input: CreateTeamRoleInput): Promise<TeamRoleDefinition>;
    /** Rename a custom role and/or replace a role's permissions (set-replace).
     *  Built-in roles accept `permissions` only; Owner is refused. */
    update(key: string, input: UpdateTeamRoleInput): Promise<TeamRoleDefinition>;
    /** Delete a custom role; its members move to Member. */
    remove(key: string, input: Pick<UpdateTeamRoleInput, "expectedRevision">): Promise<TeamRoleDeleted>;
    /** Give a member a team role by key (`owner` / `admin` / `member` / a
     *  custom key). */
    assign(membershipId: string, teamRole: string): Promise<TeamMemberRoleUpdated>;
}
/**
 * Org-facing Managed-RBAC management — the portal-customer
 * `/me/rbac/*` surface. Org OWNER/ADMIN only; every method THROWS the
 * typed `FartherShoreApiError` rather than degrading, because the UI derives
 * section visibility from the error codes (`RBAC_NOT_ENABLED_BY_PRODUCT`,
 * `UNKNOWN_PERMISSION`). Everything here configures UX + minted-token claims;
 * the gateway's `permission` check is the security boundary — never treat
 * client-side gating as enforcement.
 */
export interface RbacResource {
    settings: {
        /** Current org settings: `{ enabled, defaultRoleKey? }`. */
        get(opts?: {
            signal?: AbortSignal;
        }): Promise<RbacSettings>;
        /** Full-document replace. `enabled: true` seeds the editable
         *  Admin/Editor/Viewer templates (once; safe to repeat); omitted/null
         *  `defaultRoleKey` clears the default. */
        update(input: {
            enabled: boolean;
            defaultRoleKey?: string | null;
        }): Promise<RbacSettings>;
    };
    /** The DERIVED grantable-permission catalog (never authored) — grouped by
     *  route operation, in the `<route-id>:read|write` grammar. */
    catalog(opts?: {
        signal?: AbortSignal;
    }): Promise<RbacCatalogEntry[]>;
    roles: {
        /** The org's role list (seeded templates + custom), sorted by key. */
        list(opts?: {
            signal?: AbortSignal;
        }): Promise<RbacRole[]>;
        /** Create a custom role. Permissions are validated against the catalog
         *  (400 `UNKNOWN_PERMISSION` naming offenders; `"*"` always grantable). */
        create(input: {
            roleKey: string;
            name: string;
            permissions: string[];
        }): Promise<RbacRole>;
        /** Rename and/or re-permission a role. */
        update(roleKey: string, input: {
            name?: string;
            permissions?: string[];
        }): Promise<RbacRole>;
        /** Delete a role. Member assignments referencing it are left in place
         *  (resolution ignores stale keys); a matching `defaultRoleKey` is
         *  cleared server-side. */
        remove(roleKey: string): Promise<void>;
    };
    /**
     * Permissions Kernel Wave 6 — per-subscriber component gate policies. An
     * org admin (team:manage_rbac) upserts one override row per component key;
     * `requiredPermission: null` clears the permission override back to the
     * component's default. Throws the typed `FartherShoreApiError`.
     */
    componentPolicies: {
        /** Upsert the override row for one component key
         *  (PUT /me/component-policies). */
        update(input: {
            componentKey: string;
            requiredPermission: string | null;
            gateMode: string;
        }): Promise<ComponentAccessPolicyRow>;
    };
    /**
     * Track T3 — Notion-minimal access requests. Any member files a request for a
     * permission; owners/admins review the queue and approve (AUTO-GRANTS the
     * permission onto the requester's direct grants) or deny.
     */
    accessRequests: {
        /** File a request for a permission. Repeating it while a PENDING request
         *  for the same (requester, permission) is open returns that request
         *  instead of filing another; a new note replaces its note. Any authenticated member. */
        create(input: {
            permission: string;
            note?: string;
            /** Ask in this organization instead of the selected one; `null` is the
             *  member's default subscription. */
            organizationId?: string | null;
        }): Promise<AccessRequest>;
        /** The request queue (OWNER/ADMIN): pending first, then resolved. */
        list(opts?: {
            signal?: AbortSignal;
        }): Promise<AccessRequest[]>;
        /** The signed-in member's own requests, and the permissions they may ask
         *  for. Any authenticated member. */
        mine(opts?: {
            signal?: AbortSignal;
            /** Read this organization instead of the selected one; `null` is the
             *  member's default subscription. */
            organizationId?: string | null;
        }): Promise<OwnAccessRequests>;
        /** Approve (grants the permission) or deny a pending request. */
        resolve(requestId: string, action: "approve" | "deny"): Promise<AccessRequest>;
    };
}
export interface AuditLogsResource {
    /** Cursor-paged subscriber audit log (decision ALLOW|DENY, limit ≤ 200).
     *  Degrades to an empty page on error, like the SSR page. */
    list(filters?: {
        action?: string;
        actorUserId?: string;
        decision?: "ALLOW" | "DENY";
        from?: string;
        to?: string;
        cursor?: string;
        limit?: number;
        signal?: AbortSignal;
        /**
         * `null` intentionally reads the user's default subscription without an
         * organization header. `undefined` preserves the selected workspace.
         */
        organizationId?: string | null;
    }): Promise<AuditLogPage>;
}
/**
 * The subscriber's per-category notification preferences (the portal
 * `/me/notification-preferences` surface). OPT-OUT model — see
 * {@link NotificationPreferences}. Deliberately NON-degrading (like
 * {@link RbacResource}): a failed read THROWS the typed `FartherShoreApiError`
 * so the preferences page can render an explicit error state rather than a
 * silent all-opted-in default.
 */
export interface NotificationsResource {
    /** The current preference state. Missing `master`/`categories` in a partial
     *  wire response are normalized to the opted-in defaults. */
    preferences(opts?: {
        signal?: AbortSignal;
    }): Promise<NotificationPreferences>;
    /** Partial patch — send ONLY the changed channels/categories. Returns the
     *  full, normalized updated state. */
    updatePreferences(patch: NotificationPreferencesPatch): Promise<NotificationPreferences>;
}
export interface AccountSurface {
    /** The full subscriber context (`GET /me`): lifecycle, trial, scheduled
     *  transition, and the eligibility-scoped `availablePlans`. Null when signed
     *  out / no subscriber for the selected org — never throws for those.
     *
     *  `opts.signal` is accepted for source-compat but does NOT cancel the shared
     *  cached fetch (the cache owns the fetch lifecycle); the read is unmount-safe
     *  via the hook's active-flag and bounded by the cache TTL. */
    me(opts?: {
        signal?: AbortSignal;
        /**
         * `null` intentionally reads the user's default subscription without an
         * organization header. `undefined` preserves the selected workspace.
         */
        organizationId?: string | null;
    }): Promise<SubscriberContext | null>;
    acceptLegal(acceptances: LegalAcceptance[]): Promise<void>;
    organizations: OrganizationsResource;
    team: TeamResource;
    rbac: RbacResource;
    notifications: NotificationsResource;
    auditLogs: AuditLogsResource;
}
export declare function createAccountSurface(ctx: ClientContext): AccountSurface;
