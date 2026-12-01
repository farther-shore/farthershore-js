// The transport and seeded test client share one in-memory team API. Authority
// comes from current source state on every request, never cached caller claims.
import { FartherShoreApiError } from "../errors/index.js";
import { MAX_CUSTOM_TEAM_ROLES, customTeamRoleKeyProblem, deriveTeamRoleKey, } from "../team-role-keys.js";
import { MOCK_TEAM_PERMISSION_TITLES, MOCK_TEAM_VOCABULARY, createMockState, } from "./fixtures.js";
export function createMockTeamState(options) {
    const defaults = createMockState();
    return {
        teamCaller: {
            userExternalId: "mock-user",
            email: null,
            ...structuredClone(options.caller ?? {}),
        },
        teamMembers: structuredClone(options.members ?? []),
        teamInvitations: structuredClone(options.invitations ?? []),
        teamRoles: structuredClone([
            ...defaults.teamRoles
                .filter((r) => r.kind === "builtin")
                .map((builtin) => ({
                ...builtin,
                ...options.roles?.find((r) => r.key === builtin.key),
                defaultPermissions: builtin.defaultPermissions,
            })),
            ...(options.roles ?? []).filter((r) => r.kind === "custom"),
        ]),
        teamOrganizationOwnerIds: [
            ...new Set(options.organizationOwnerUserIds ?? []),
        ],
        teamProductRoles: structuredClone(options.productRoles ?? {}),
        rbacSettings: structuredClone(options.rbacSettings ?? { enabled: false }),
        nextTeamId: 1,
        mandatoryChangeControl: options.mandatoryChangeControl ?? false,
    };
}
function fail(status, code, message, details) {
    throw new FartherShoreApiError(status, code, message, {
        error: { code, message, ...(details === undefined ? {} : { details }) },
    });
}
function invalid(message = "Invalid team request.") {
    return fail(400, "VALIDATION_ERROR", message);
}
function strict(body, keys) {
    if (Object.keys(body).some((key) => !keys.includes(key)))
        invalid();
}
function text(value, max = 64) {
    if (typeof value !== "string" || !value.trim() || value.trim().length > max)
        invalid();
    return value.trim();
}
function identifier(value, max = 64) {
    if (typeof value !== "string" || !value.length || value.length > max)
        invalid();
    return value;
}
function permissionInput(value) {
    if (!Array.isArray(value) ||
        value.length > 200 ||
        value.some((p) => typeof p !== "string" || !p.length || p.length > 64))
        invalid();
    return value;
}
function permissions(value) {
    const requested = permissionInput(value);
    const unknown = requested.filter((p) => !MOCK_TEAM_VOCABULARY.includes(p));
    if (unknown.length)
        fail(400, "VALIDATION_ERROR", `Unknown team permissions: ${unknown.join(", ")}`, { unknownPermissions: unknown });
    return [...new Set(requested)].sort();
}
function roleKeyInput(value) {
    if (!Array.isArray(value) ||
        value.length > 50 ||
        value.some((key) => typeof key !== "string" || !key.length || key.length > 64))
        invalid();
    return value;
}
function holds(held, permission) {
    return (held.includes("*") ||
        held.includes(permission) ||
        held.includes(`${permission.split(":")[0]}:*`));
}
function roleEnum(key) {
    return key === "owner" ? "OWNER" : key === "admin" ? "ADMIN" : "VIEWER";
}
function invitationDto(invitation) {
    const dto = structuredClone(invitation);
    const { token: _token, inviterCeiling: _ceiling, ...wire } = dto;
    void _token;
    void _ceiling;
    return wire;
}
// Keep tokens across transport requests without exposing the seeded row identity.
const revisionTokens = new WeakMap();
export function createMockTeamResource(state) {
    const authorize = (permission, governed = false) => {
        if (!holds(callerAuthority().permissions, permission))
            fail(403, "FORBIDDEN", "You do not have permission to make this team change.");
        if (governed && state.mandatoryChangeControl)
            fail(409, "GOVERNED_BY_CHANGE_SET", "This organization requires role and permission changes to go through a governed change proposal. Direct edits are disabled.");
    };
    const ceiling = (requested, caller = callerAuthority()) => {
        const exceeds = requested.filter((permission) => !caller.grantable.includes(permission));
        if (exceeds.length)
            fail(403, "FORBIDDEN", `You cannot grant account-role permissions beyond your own: ${exceeds.join(", ")}`);
    };
    const productExists = (key) => Object.hasOwn(state.teamProductRoles, key);
    const accountProductKey = (key) => state.teamRoles.some((role) => role.kind === "custom" && role.key === key) ||
        (!productExists(key) &&
            ((key === "account_admin" &&
                state.teamRoles.some((role) => role.key === "admin")) ||
                (key === "account_member" &&
                    state.teamRoles.some((role) => role.key === "member"))));
    const productPermissions = (keys) => [
        ...new Set(keys.flatMap((key) => productExists(key) ? (state.teamProductRoles[key] ?? []) : [])),
    ].sort();
    const productCeiling = (keys, message) => {
        const exceeds = productPermissions(keys).filter((permission) => !holds(callerAuthority().permissions, permission));
        if (exceeds.length)
            fail(403, "FORBIDDEN", `${message}: ${exceeds.join(", ")}`);
    };
    const findRole = (key) => {
        if (key !== "admin" && key !== "member" && customTeamRoleKeyProblem(key))
            fail(404, "NOT_FOUND", `Team role '${key}' not found`);
        const role = state.teamRoles.find((r) => r.key === key);
        if (!role)
            fail(404, "NOT_FOUND", `Team role '${key}' not found`);
        return role;
    };
    const grant = (key) => key === "owner" ? [] : findRole(key).permissions;
    const revision = (role) => {
        role.instanceId ??= crypto.randomUUID();
        const version = role.version ?? 0;
        let cached = revisionTokens.get(role);
        if (!cached || cached.version !== version) {
            const bytes = crypto.getRandomValues(new Uint8Array(16));
            const token = btoa(String.fromCharCode(...bytes))
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/, "");
            cached = { version, token };
            revisionTokens.set(role, cached);
        }
        return cached.token;
    };
    const checkRevision = (role, input) => {
        if (input.expectedRevision !== revision(role))
            fail(409, "ROLE_VERSION_CONFLICT", "This role changed since you opened it — review the latest permissions and try again");
    };
    const dto = (role) => {
        const token = revision(role);
        const { instanceId: _instanceId, ...wire } = structuredClone(role);
        void _instanceId;
        return {
            ...wire,
            version: role.version ?? 0,
            revision: token,
            permissions: [...role.permissions].sort(),
            memberCount: state.teamMembers.filter((m) => m.teamRole === role.key)
                .length,
        };
    };
    const findMember = (id) => {
        const member = state.teamMembers.find((m) => m.id === id);
        if (!member)
            fail(404, "NOT_FOUND", "Membership not found");
        return member;
    };
    const ownerIds = (excludedMembershipId) => new Set([
        ...state.teamOrganizationOwnerIds,
        ...state.teamMembers
            .filter((m) => m.id !== excludedMembershipId && m.teamRole === "owner")
            .map((m) => m.userExternalId),
    ]);
    const checkOwner = (affected) => {
        if (affected && !callerAuthority().ownerTier)
            fail(403, "FORBIDDEN", "Only owners can change or remove an owner.");
    };
    const assertOwnerRemains = (member, next) => {
        if (member.teamRole === "owner" &&
            next !== "owner" &&
            ownerIds(member.id).size === 0)
            fail(409, "CONFLICT", next === undefined
                ? "Cannot remove the last owner — promote another member to OWNER first."
                : "Cannot demote the last owner — promote another member to OWNER first.");
    };
    // Deferred grants resolve live seats and roles, never invitation-time caches.
    const memberAuthority = (userId) => {
        if (!userId)
            return null;
        if (ownerIds().has(userId))
            return {
                ownerTier: true,
                grantable: [...MOCK_TEAM_VOCABULARY],
                permissions: ["*"],
            };
        const member = state.teamMembers.find((m) => m.userExternalId === userId);
        if (!member)
            return null;
        const grantable = grant(member.teamRole);
        return {
            ownerTier: false,
            grantable,
            permissions: [
                ...grantable,
                ...(member.directPermissions ?? []),
                ...productPermissions(member.businessRoleKeys?.length
                    ? member.businessRoleKeys
                    : state.rbacSettings.enabled && state.rbacSettings.defaultRoleKey
                        ? [state.rbacSettings.defaultRoleKey]
                        : []),
            ],
        };
    };
    const callerAuthority = () => memberAuthority(state.teamCaller.userExternalId) ?? {
        ownerTier: false,
        grantable: [],
        permissions: [],
    };
    const memberProjection = (member) => ({
        id: member.id,
        userExternalId: member.userExternalId,
        role: member.role,
        teamRole: member.teamRole,
        createdAt: member.createdAt ?? "2026-07-17T17:00:00.000Z",
        updatedAt: member.updatedAt ?? "2026-07-17T17:00:00.000Z",
    });
    return {
        async list() {
            authorize("team:read");
            return {
                ok: true,
                members: structuredClone(state.teamMembers).map((member) => ({
                    ...member,
                    independentOwner: state.teamOrganizationOwnerIds.includes(member.userExternalId),
                })),
                availableRoles: Object.keys(state.teamProductRoles).map((roleKey) => ({
                    roleKey,
                    name: roleKey,
                })),
            };
        },
        async remove(id) {
            authorize("team:remove_member");
            const member = findMember(id);
            checkOwner(ownerIds().has(member.userExternalId));
            // Core: a seat whose holder keeps their authority anyway is never
            // removed — your own (it comes back as Member on your next request) or
            // an organization owner's (an Owner through the organization).
            if (member.userExternalId === state.teamCaller.userExternalId)
                fail(409, "CONFLICT", "You can't remove yourself from the team.");
            if (state.teamOrganizationOwnerIds.includes(member.userExternalId))
                fail(409, "CONFLICT", "Owners of your organization are always owners of this team, so their seat can't be removed.");
            assertOwnerRemains(member);
            state.teamMembers = state.teamMembers.filter((m) => m.id !== id);
        },
        async assignRoles(id, roleKeys) {
            roleKeys = roleKeyInput(roleKeys);
            authorize("team:assign_product_role");
            productCeiling(roleKeys, "You cannot grant permissions beyond your own");
            const member = findMember(id);
            if (roleKeys.some(accountProductKey))
                fail(409, "ACCOUNT_ROLE_PROTECTED", "Team roles cannot be assigned as product roles.");
            const unknown = roleKeys.filter((key) => !productExists(key));
            if (unknown.length)
                fail(400, "VALIDATION_ERROR", `Unknown role keys (no matching role exists): ${unknown.join(", ")}`, { unknownRoleKeys: unknown });
            member.businessRoleKeys = [...new Set(roleKeys)];
            return {
                id: member.id,
                userExternalId: member.userExternalId,
                role: member.role,
                businessRoleKeys: [...member.businessRoleKeys],
                createdAt: member.createdAt ?? "2026-07-17T17:00:00.000Z",
                updatedAt: member.updatedAt ?? "2026-07-17T17:00:00.000Z",
            };
        },
        roles: {
            async list() {
                authorize("team:read");
                const groups = new Map();
                for (const permission of MOCK_TEAM_VOCABULARY) {
                    const resource = permission.split(":")[0];
                    groups.set(resource, [...(groups.get(resource) ?? []), permission]);
                }
                return {
                    caller: {
                        actions: MOCK_TEAM_VOCABULARY.filter((p) => p.startsWith("team:") &&
                            holds(callerAuthority().permissions, p)).sort(),
                        ownerTier: callerAuthority().ownerTier,
                        independentOwner: state.teamOrganizationOwnerIds.includes(state.teamCaller.userExternalId),
                        grantable: [...new Set(callerAuthority().grantable)].sort(),
                    },
                    catalog: [...groups]
                        .map(([resource, perms]) => ({
                        resource,
                        title: MOCK_TEAM_PERMISSION_TITLES[resource] ?? resource,
                        permissions: perms.sort(),
                    }))
                        .sort((a, b) => a.resource.localeCompare(b.resource)),
                    roles: [
                        {
                            key: "owner",
                            version: 0,
                            revision: "35qP8vzDKYMwftYwgFAz2c",
                            name: "Owner",
                            kind: "owner",
                            permissions: [...MOCK_TEAM_VOCABULARY].sort(),
                            // Core: Owner counts who holds it — Owner seats plus
                            // organization owners on lower seats; other roles count seats.
                            memberCount: state.teamMembers.filter((m) => m.teamRole === "owner" ||
                                state.teamOrganizationOwnerIds.includes(m.userExternalId)).length,
                        },
                        ...["admin", "member"].map((key) => dto(findRole(key))),
                        ...state.teamRoles
                            .filter((r) => r.kind === "custom")
                            .sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key))
                            .map(dto),
                    ],
                };
            },
            async create(input) {
                strict(input, [
                    "name",
                    "key",
                    "permissions",
                ]);
                const name = text(input.name);
                const key = input.key === undefined
                    ? deriveTeamRoleKey(name)
                    : identifier(input.key);
                const requested = permissionInput(input.permissions);
                authorize("team:manage_rbac");
                const problem = customTeamRoleKeyProblem(key);
                if (problem)
                    invalid(problem);
                const normalized = permissions(requested);
                authorize("team:manage_rbac", true);
                ceiling(normalized);
                if (state.teamRoles.filter((r) => r.kind === "custom").length >=
                    MAX_CUSTOM_TEAM_ROLES)
                    fail(409, "RESOURCE_LIMIT_EXCEEDED", `A team can define at most ${MAX_CUSTOM_TEAM_ROLES} custom roles.`, { resource: "team_role", limit: MAX_CUSTOM_TEAM_ROLES });
                if (state.teamRoles.some((r) => r.key === key) || productExists(key))
                    fail(409, "CONFLICT", `A role with key '${key}' already exists.`);
                const role = {
                    key,
                    name,
                    kind: "custom",
                    permissions: normalized,
                };
                state.teamRoles.push(role);
                return dto(role);
            },
            async update(key, input) {
                strict(input, [
                    "expectedRevision",
                    "name",
                    "permissions",
                ]);
                if (typeof input.expectedRevision !== "string" ||
                    !input.expectedRevision.length ||
                    input.expectedRevision.length > 256)
                    invalid();
                if (input.name === undefined && input.permissions === undefined)
                    invalid();
                const name = input.name === undefined ? undefined : text(input.name);
                if (input.permissions !== undefined)
                    permissionInput(input.permissions);
                authorize("team:manage_rbac");
                if (key === "owner")
                    fail(409, "OWNER_ROLE_IMMUTABLE", "The owner role cannot be edited: owners always hold every permission.");
                if ((key === "admin" || key === "member") && name !== undefined)
                    fail(409, "ACCOUNT_ROLE_PROTECTED", "Built-in roles keep their name: only their permissions are editable.");
                const normalized = input.permissions === undefined
                    ? undefined
                    : permissions(input.permissions);
                authorize("team:manage_rbac", true);
                const role = findRole(key);
                checkRevision(role, input);
                if (normalized !== undefined)
                    ceiling(normalized);
                if (name !== undefined)
                    role.name = name;
                if (normalized !== undefined) {
                    role.permissions = normalized;
                }
                role.version = role.version ? role.version + 1 : 2;
                return dto(role);
            },
            async remove(key, input) {
                strict(input, ["expectedRevision"]);
                identifier(input.expectedRevision, 256);
                authorize("team:manage_rbac");
                if (key === "owner")
                    fail(409, "OWNER_ROLE_IMMUTABLE", "The owner role cannot be deleted: owners always hold every permission.");
                const role = findRole(key);
                if (role.kind === "builtin")
                    fail(409, "ACCOUNT_ROLE_PROTECTED", "Built-in roles cannot be deleted.");
                authorize("team:manage_rbac", true);
                checkRevision(role, input);
                ceiling([...role.permissions, ...grant("member")]);
                let reassignedMemberCount = 0;
                for (const member of state.teamMembers) {
                    member.businessRoleKeys = member.businessRoleKeys?.filter((k) => k !== key);
                    if (member.teamRole === key) {
                        member.teamRole = "member";
                        member.role = "VIEWER";
                        reassignedMemberCount++;
                    }
                }
                for (const invite of state.teamInvitations) {
                    invite.businessRoleKeys = invite.businessRoleKeys.filter((k) => k !== key);
                    if (invite.teamRole === key && invite.status === "pending")
                        invite.status = "revoked";
                }
                state.teamRoles = state.teamRoles.filter((r) => r.key !== key);
                return { deleted: key, reassignedMemberCount };
            },
            async assign(id, key) {
                key = identifier(key);
                authorize("team:change_role");
                const member = findMember(id);
                checkOwner(ownerIds().has(member.userExternalId) || key === "owner");
                authorize("team:change_role", true);
                ceiling([...grant(member.teamRole), ...grant(key)]);
                assertOwnerRemains(member, key);
                member.teamRole = key;
                member.role = roleEnum(key);
                member.updatedAt = "2026-07-17T17:00:00.000Z";
                return memberProjection(member);
            },
        },
        invites: {
            async list() {
                authorize("team:invite");
                return state.teamInvitations
                    .filter((i) => i.status === "pending")
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .slice(0, 200)
                    .map(invitationDto);
            },
            async create(input) {
                strict(input, [
                    "email",
                    "teamRole",
                    "businessRoleKeys",
                ]);
                const email = identifier(input.email, 320).toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                    invalid("Invalid email.");
                const key = input.teamRole === undefined ? "member" : identifier(input.teamRole);
                const productKeys = roleKeyInput(input.businessRoleKeys ?? []);
                authorize("team:invite");
                if (key === "owner" && !callerAuthority().ownerTier)
                    fail(403, "FORBIDDEN", "Only OWNERs can invite a member as OWNER.");
                ceiling(grant(key));
                const accountKeys = productKeys.filter(accountProductKey);
                if (accountKeys.length)
                    fail(409, "ACCOUNT_ROLE_PROTECTED", `Account roles cannot be assigned: ${accountKeys.join(", ")}`);
                const unknown = productKeys.filter((key) => !productExists(key));
                if (unknown.length)
                    fail(400, "VALIDATION_ERROR", `Unknown role keys (no matching role exists): ${unknown.join(", ")}`, { unknownRoleKeys: unknown });
                productCeiling(productKeys, "Invited roles exceed your own permissions");
                let id;
                do {
                    id = `inv_mock_${state.nextTeamId++}`;
                } while (state.teamInvitations.some((i) => i.id === id));
                const createdAt = new Date().toISOString();
                const invitation = {
                    id,
                    email,
                    role: roleEnum(key),
                    teamRole: key,
                    businessRoleKeys: [...new Set(productKeys)],
                    status: "pending",
                    invitedByExternalId: state.teamCaller.userExternalId,
                    createdAt,
                    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
                    token: `fst_invite_${id}`,
                    inviterCeiling: [...callerAuthority().permissions],
                };
                state.teamInvitations.push(invitation);
                return {
                    ...invitationDto(invitation),
                    token: invitation.token,
                    emailSent: true,
                };
            },
            async revoke(id) {
                authorize("team:invite");
                const invitation = state.teamInvitations.find((i) => i.id === id);
                if (!invitation)
                    fail(404, "NOT_FOUND", "Invitation not found");
                if (invitation.status === "pending")
                    invitation.status = "revoked";
            },
            async accept(token) {
                identifier(token, 256);
                const invitation = state.teamInvitations.find((i) => i.token === token);
                if (!invitation || !state.teamCaller.email)
                    fail(404, "INVITATION_NOT_FOUND", "Invitation not found");
                if (invitation.status !== "pending")
                    fail(409, "CONFLICT", `This invitation has already been ${invitation.status}.`);
                if (invitation.email !== state.teamCaller.email.trim().toLowerCase())
                    fail(403, "FORBIDDEN", "This invitation was issued to a different email address.");
                if (Date.parse(invitation.expiresAt) < Date.now())
                    fail(409, "CONFLICT", "This invitation has expired.");
                const inviter = memberAuthority(invitation.invitedByExternalId);
                const role = state.teamRoles.find((r) => r.key === invitation.teamRole);
                if (!inviter ||
                    (invitation.teamRole === "owner"
                        ? !inviter.ownerTier
                        : !role ||
                            role.permissions.some((p) => !inviter.grantable.includes(p))))
                    fail(409, "CONFLICT", "The role this invitation grants is no longer available. Ask for a new invitation.");
                const productKeys = invitation.businessRoleKeys.filter((k) => (state.teamProductRoles[k] ?? []).every((p) => holds(invitation.inviterCeiling ?? [], p)) && productExists(k));
                let member = state.teamMembers.find((m) => m.userExternalId === state.teamCaller.userExternalId);
                if (!member) {
                    let id;
                    do {
                        id = `mem_mock_${state.nextTeamId++}`;
                    } while (state.teamMembers.some((m) => m.id === id));
                    member = {
                        staleRoleKeys: [],
                        id,
                        userExternalId: state.teamCaller.userExternalId,
                        email: invitation.email,
                        role: invitation.role,
                        teamRole: invitation.teamRole,
                        businessRoleKeys: productKeys,
                        createdAt: new Date().toISOString(),
                    };
                    state.teamMembers.push(member);
                }
                else {
                    // Core accepts re-invites additively: product grants merge and the
                    // membership tier can only increase. An equal tier keeps its role.
                    const rank = { OWNER: 3, ADMIN: 2, VIEWER: 1 };
                    if (rank[invitation.role] > rank[member.role]) {
                        if (!holds(inviter.permissions, "team:change_role"))
                            fail(403, "FORBIDDEN", "You do not have permission to make this team change.");
                        if (state.mandatoryChangeControl)
                            fail(409, "GOVERNED_BY_CHANGE_SET", "This organization requires role and permission changes to go through a governed change proposal. Direct edits are disabled.");
                        const currentGrant = grant(member.teamRole);
                        if (currentGrant.some((p) => !inviter.grantable.includes(p)))
                            fail(409, "CONFLICT", "The role this invitation grants is no longer available. Ask for a new invitation.");
                        member.role = invitation.role;
                        member.teamRole = invitation.teamRole;
                    }
                    member.businessRoleKeys = [
                        ...new Set([...(member.businessRoleKeys ?? []), ...productKeys]),
                    ];
                    member.email = invitation.email;
                }
                invitation.status = "accepted";
                return {
                    membershipId: member.id,
                    role: member.role,
                    teamRole: member.teamRole,
                    businessRoleKeys: [...(member.businessRoleKeys ?? [])],
                };
            },
        },
    };
}
/** Translate HTTP routes through the same methods used by seeded clients. */
export async function handleMockTeamRequest(state, method, suffix, body) {
    const api = createMockTeamResource(state);
    let result;
    let status = 200;
    try {
        if (suffix === "/team-roles" && method === "GET")
            result = await api.roles.list();
        else if (suffix === "/team-roles" && method === "POST") {
            result = await api.roles.create(body);
            status = 201;
        }
        else if (suffix === "/team" && method === "GET")
            result = await api.list();
        else if (suffix === "/team/invites" && method === "GET")
            result = { invitations: await api.invites.list() };
        else if (suffix === "/team/invites" && method === "POST") {
            result = await api.invites.create(body);
            status = 201;
        }
        else if (suffix === "/team/invites/accept" && method === "POST") {
            strict(body, ["token"]);
            result = await api.invites.accept(identifier(body.token, 256));
        }
        else {
            const role = /^\/team-roles\/([^/]+)$/.exec(suffix);
            const invite = /^\/team\/invites\/([^/]+)$/.exec(suffix);
            const member = /^\/team\/([^/]+)$/.exec(suffix);
            const products = /^\/team\/([^/]+)\/roles$/.exec(suffix);
            if (role && method === "PATCH")
                result = await api.roles.update(decodeURIComponent(role[1]), body);
            else if (role && method === "DELETE")
                result = await api.roles.remove(decodeURIComponent(role[1]), body);
            else if (invite && method === "DELETE") {
                await api.invites.revoke(decodeURIComponent(invite[1]));
                status = 204;
            }
            else if (member && method === "PATCH") {
                strict(body, ["teamRole"]);
                result = await api.roles.assign(decodeURIComponent(member[1]), identifier(body.teamRole));
            }
            else if (member && method === "DELETE") {
                await api.remove(decodeURIComponent(member[1]));
                status = 204;
            }
            else if (products && method === "PATCH") {
                strict(body, ["roles"]);
                if (!Array.isArray(body.roles))
                    invalid();
                result = await api.assignRoles(decodeURIComponent(products[1]), body.roles);
            }
            else
                return null;
        }
        return new Response(status === 204 ? null : JSON.stringify(result), {
            status,
            headers: { "content-type": "application/json" },
        });
    }
    catch (error) {
        if (!(error instanceof FartherShoreApiError))
            throw error;
        return new Response(JSON.stringify(error.body), {
            status: error.status,
            headers: { "content-type": "application/json" },
        });
    }
}
