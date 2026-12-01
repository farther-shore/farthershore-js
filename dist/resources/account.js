import { FartherShoreError } from "../errors/index.js";
// The subscriber-account surface beyond the basic session: the full `/me`
// context (lifecycle, trial, scheduled transitions, eligibility-scoped plans),
// multi-org subscription contexts, team management, and the subscriber audit
// log. Mirrors the SSR portal's portal-sdk.ts fetchers 1:1 — including their
// graceful degradation (a transient Core error degrades a card, never crashes
// the page).
import { coreFetch } from "../http.js";
import { bustReadCache, cachedRead } from "../cache.js";
import { mapPlan } from "../bootstrap.js";
import { FartherShoreApiError } from "../errors/index.js";
import { mePath, requireBusinessId } from "./_shared.js";
import { createTeamRolesResource } from "./team-roles.js";
/** Narrow the wire `member` (the caller's own seat) — both ids or nothing. */
function parseSelf(value) {
    if (!value || typeof value !== "object")
        return null;
    const { id, userExternalId } = value;
    return typeof id === "string" && typeof userExternalId === "string"
        ? { id, userExternalId }
        : null;
}
/** Narrow an unknown wire field to a string list (drops non-strings). */
function stringList(value) {
    return Array.isArray(value)
        ? value.filter((item) => typeof item === "string")
        : [];
}
/** Narrow the wire `componentAccessPolicies` field to exact DTO-shaped rows.
 *  A partial row is dropped wholesale rather than coercing missing/malformed
 *  fields into an actionable null fallback. */
function componentPolicyList(value) {
    if (!Array.isArray(value))
        return [];
    const rows = [];
    for (const item of value) {
        if (!item || typeof item !== "object")
            continue;
        const row = item;
        if (typeof row.componentKey !== "string" ||
            !(typeof row.requiredPermission === "string" ||
                row.requiredPermission === null) ||
            !(typeof row.gateMode === "string" || row.gateMode === null)) {
            continue;
        }
        rows.push({
            componentKey: row.componentKey,
            requiredPermission: row.requiredPermission,
            gateMode: row.gateMode,
        });
    }
    return rows;
}
function isAuthOrMissing(err) {
    return (err instanceof FartherShoreApiError &&
        (err.status === 401 || err.status === 403 || err.status === 404));
}
/** Normalize a (possibly partial) wire body into a full
 *  {@link NotificationPreferences}: absent channels/categories become the
 *  opted-in defaults, so the UI can read the shape unconditionally. */
function normalizeNotificationPreferences(raw) {
    const categoriesRaw = (raw?.categories ?? {});
    const categories = {};
    for (const [key, value] of Object.entries(categoriesRaw)) {
        if (typeof value === "boolean")
            categories[key] = value;
    }
    return {
        master: raw?.master === true,
        categories,
    };
}
export function createAccountSurface(ctx) {
    return {
        async me(opts) {
            // Read-through cached (cache.ts) — see keys.list for the contract.
            const businessId = requireBusinessId(ctx);
            const organizationId = opts?.organizationId === undefined
                ? ctx.organizationId
                : opts.organizationId;
            // `cachedRead` includes the client scope in its key. Include the
            // request-local scope too so a default-subscription read never joins a
            // selected-workspace `/me` response from the same client.
            return cachedRead(ctx, ["account.me", businessId, organizationId], async () => {
                try {
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId),
                        // Best-effort: a 401 here means signed-out/unsubscribed (we return
                        // null), NOT a lapsed session to re-auth — never loop to sign-in.
                        recoverAuth: false,
                        organizationId: opts?.organizationId,
                    });
                    if (!raw)
                        return null;
                    const s = (raw.subscriber ??
                        null);
                    // `availablePlans` arrives in snake_case wire shape — run it through
                    // the SAME mapper bootstrap() uses for the catalog so the returned
                    // SubscriberContext carries real camelCase domain `Plan[]` (W2.1).
                    for (const field of [
                        "availablePlans",
                        "roles",
                        "permissions",
                        "deniedPermissions",
                        "unassignedProductPermissions",
                        "componentAccessPolicies",
                    ]) {
                        if (!Array.isArray(raw[field])) {
                            throw new FartherShoreError(`Invalid account payload: ${field} is required`);
                        }
                    }
                    const availablePlans = raw.availablePlans.map(mapPlan);
                    if (!("currentPlan" in raw) || raw.currentPlan === undefined) {
                        throw new FartherShoreError("Invalid account payload: currentPlan is required");
                    }
                    if (!raw.legalConsent || typeof raw.legalConsent !== "object") {
                        throw new FartherShoreError("Invalid account payload: legalConsent is required");
                    }
                    const currentPlan = raw.currentPlan === null
                        ? null
                        : mapPlan(raw.currentPlan);
                    return {
                        subscriber: s,
                        member: parseSelf(raw.member),
                        availablePlans,
                        currentPlan,
                        // FAR-698/FAR-700 — the caller's server-resolved Managed-RBAC
                        // claims (mint parity). Personal orgs / RBAC-off products carry
                        // permissions ["*"].
                        roles: stringList(raw.roles),
                        permissions: stringList(raw.permissions),
                        deniedPermissions: stringList(raw.deniedPermissions),
                        unassignedProductPermissions: stringList(raw.unassignedProductPermissions),
                        // Wave 5 — per-subscriber component-gate overrides. Defensive
                        // parse: malformed rows are excluded from the required list.
                        componentAccessPolicies: componentPolicyList(raw.componentAccessPolicies),
                        legalConsent: raw.legalConsent,
                        raw,
                    };
                }
                catch (err) {
                    if (isAuthOrMissing(err))
                        return null;
                    throw err;
                }
            });
        },
        async acceptLegal(acceptances) {
            const businessId = requireBusinessId(ctx);
            await coreFetch(ctx, {
                method: "POST",
                path: mePath(businessId, "/legal/accept"),
                body: { acceptances },
                recoverAuth: false,
            });
            bustReadCache(ctx);
        },
        organizations: {
            async contexts(opts) {
                const businessId = requireBusinessId(ctx);
                const empty = {
                    contexts: [],
                    defaultOrganizationId: "",
                    selectedOrganizationId: null,
                };
                try {
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/subscription-contexts"),
                        query: ctx.organizationId
                            ? { organizationId: ctx.organizationId }
                            : undefined,
                        signal: opts?.signal,
                        recoverAuth: false,
                    });
                    return raw ?? empty;
                }
                catch (err) {
                    // The public resource has always been non-throwing. Readiness needs
                    // to distinguish failure from an empty workspace list, so it opts
                    // into the explicit strict path below.
                    if (opts?.strict)
                        throw err;
                    return empty;
                }
            },
        },
        team: {
            async list(opts) {
                const businessId = requireBusinessId(ctx);
                try {
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/team"),
                        signal: opts?.signal,
                        recoverAuth: false, // best-effort: 401 → "could not load", no loop
                    });
                    if (!raw ||
                        !Array.isArray(raw.members) ||
                        !Array.isArray(raw.availableRoles) ||
                        raw.members.some((member) => !Array.isArray(member.businessRoleKeys) ||
                            !Array.isArray(member.staleRoleKeys))) {
                        return {
                            ok: false,
                            members: [],
                            error: "Team access could not be loaded.",
                        };
                    }
                    return {
                        ok: true,
                        members: raw.members,
                        availableRoles: raw.availableRoles,
                    };
                }
                catch {
                    return {
                        ok: false,
                        members: [],
                        error: "Team access could not be loaded.",
                    };
                }
            },
            invites: {
                async list(opts) {
                    const businessId = requireBusinessId(ctx);
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/team/invites"),
                        signal: opts?.signal,
                        recoverAuth: false,
                    });
                    return Array.isArray(raw?.invitations) ? raw.invitations : [];
                },
                async create(input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, "/team/invites"),
                        body: {
                            email: input.email,
                            teamRole: input.teamRole ?? "member",
                            ...(input.businessRoleKeys !== undefined
                                ? { businessRoleKeys: input.businessRoleKeys }
                                : {}),
                        },
                    });
                },
                async revoke(invitationId) {
                    const businessId = requireBusinessId(ctx);
                    await coreFetch(ctx, {
                        method: "DELETE",
                        path: mePath(businessId, `/team/invites/${encodeURIComponent(invitationId)}`),
                    });
                },
                async accept(token) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, "/team/invites/accept"),
                        body: { token },
                    });
                },
            },
            async remove(membershipId) {
                const businessId = requireBusinessId(ctx);
                await coreFetch(ctx, {
                    method: "DELETE",
                    path: mePath(businessId, `/team/${encodeURIComponent(membershipId)}`),
                });
            },
            async assignRoles(membershipId, roles) {
                const businessId = requireBusinessId(ctx);
                return coreFetch(ctx, {
                    method: "PATCH",
                    path: mePath(businessId, `/team/${encodeURIComponent(membershipId)}/roles`),
                    body: { roles },
                });
            },
            roles: createTeamRolesResource(ctx),
        },
        // Managed-RBAC management (FAR-698/FAR-700). Deliberately NON-degrading:
        // the portal derives section visibility from the typed error codes, so
        // swallowing errors here would hide the signal. See RbacResource JSDoc.
        rbac: {
            settings: {
                async get(opts) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/rbac/settings"),
                        signal: opts?.signal,
                        recoverAuth: false,
                    });
                },
                async update(input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "PUT",
                        path: mePath(businessId, "/rbac/settings"),
                        body: input,
                    });
                },
            },
            async catalog(opts) {
                const businessId = requireBusinessId(ctx);
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/rbac/catalog"),
                    signal: opts?.signal,
                    recoverAuth: false,
                });
                return Array.isArray(raw?.entries) ? raw.entries : [];
            },
            roles: {
                async list(opts) {
                    const businessId = requireBusinessId(ctx);
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/rbac/roles"),
                        signal: opts?.signal,
                        recoverAuth: false,
                    });
                    return Array.isArray(raw?.roles) ? raw.roles : [];
                },
                async create(input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, "/rbac/roles"),
                        body: input,
                    });
                },
                async update(roleKey, input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "PATCH",
                        path: mePath(businessId, `/rbac/roles/${encodeURIComponent(roleKey)}`),
                        body: input,
                    });
                },
                async remove(roleKey) {
                    const businessId = requireBusinessId(ctx);
                    await coreFetch(ctx, {
                        method: "DELETE",
                        path: mePath(businessId, `/rbac/roles/${encodeURIComponent(roleKey)}`),
                    });
                },
            },
            componentPolicies: {
                async update(input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "PUT",
                        path: mePath(businessId, "/component-policies"),
                        body: input,
                    });
                },
            },
            accessRequests: {
                async create(input) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, "/access-requests"),
                        body: input,
                    });
                },
                async list(opts) {
                    const businessId = requireBusinessId(ctx);
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/access-requests"),
                        signal: opts?.signal,
                        recoverAuth: false,
                    });
                    return Array.isArray(raw?.requests) ? raw.requests : [];
                },
                async resolve(requestId, action) {
                    const businessId = requireBusinessId(ctx);
                    return coreFetch(ctx, {
                        method: "POST",
                        path: mePath(businessId, `/access-requests/${encodeURIComponent(requestId)}/resolve`),
                        body: { action },
                    });
                },
            },
        },
        // Per-category notification preferences (portal opt-out surface). Like
        // rbac, this is NON-degrading: the preferences page derives its error state
        // from a thrown FartherShoreApiError, so swallowing here would hide it.
        notifications: {
            async preferences(opts) {
                const businessId = requireBusinessId(ctx);
                const raw = await coreFetch(ctx, {
                    method: "GET",
                    path: mePath(businessId, "/notification-preferences"),
                    signal: opts?.signal,
                    recoverAuth: false,
                });
                return normalizeNotificationPreferences(raw);
            },
            async updatePreferences(patch) {
                const businessId = requireBusinessId(ctx);
                const raw = await coreFetch(ctx, {
                    method: "PATCH",
                    path: mePath(businessId, "/notification-preferences"),
                    body: patch,
                });
                return normalizeNotificationPreferences(raw);
            },
        },
        auditLogs: {
            async list(filters = {}) {
                const businessId = requireBusinessId(ctx);
                try {
                    const raw = await coreFetch(ctx, {
                        method: "GET",
                        path: mePath(businessId, "/audit-logs"),
                        recoverAuth: false, // best-effort: 401 → empty page, no re-auth loop
                        query: {
                            action: filters.action,
                            actorUserId: filters.actorUserId,
                            decision: filters.decision,
                            from: filters.from,
                            to: filters.to,
                            cursor: filters.cursor,
                            limit: filters.limit,
                        },
                        signal: filters.signal,
                        organizationId: filters.organizationId,
                    });
                    return raw ?? { items: [], nextCursor: null };
                }
                catch {
                    return { items: [], nextCursor: null };
                }
            },
        },
    };
}
