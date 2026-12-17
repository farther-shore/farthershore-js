import { assertIdentity } from "../../cache.js";
function channelOwner(client) {
    return "context" in client && client.context instanceof Object
        ? client.context
        : client;
}
const channels = new WeakMap();
/** Listen for changes to `resource` on `client`. Returns the unsubscribe. */
export function onResourceChanged(client, resource, listener) {
    const owner = channelOwner(client);
    let byResource = channels.get(owner);
    if (!byResource)
        channels.set(owner, (byResource = new Map()));
    let listeners = byResource.get(resource);
    if (!listeners)
        byResource.set(resource, (listeners = new Set()));
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/** Tell every other reader of `resource` on `client` to refetch. `except` is
 *  the caller's own listener, which has already refreshed itself. Omit it for
 *  a change made outside this client: remembered answers are dropped first.
 *  One write that changes several resources names them all: a reader of more
 *  than one of them is told once. */
export function notifyResourceChanged(client, resource, except) {
    const owner = channelOwner(client);
    if (!except)
        owner.readCache?.clear();
    const byResource = channels.get(owner);
    if (!byResource)
        return;
    const told = new Set();
    for (const name of typeof resource === "string" ? [resource] : resource)
        for (const listener of byResource.get(name) ?? [])
            told.add(listener);
    for (const listener of told) {
        if (listener === except)
            continue;
        try {
            listener();
        }
        catch (error) {
            // The write already happened: its result (perhaps a one-time secret)
            // must still reach the caller, and the other readers their refresh.
            console.error(error);
        }
    }
}
// A write invalidates a resource, including hooks projecting the same read.
export function onReadChanged(ctx, resource, listener) {
    return onResourceChanged(ctx, resource, listener);
}
/** What a write refreshes ON SCREEN. Remembered answers all go regardless, so
 *  a name missing here costs a mounted reader its refresh, never a later one. */
const WRITE_REFRESHES = {
    apiKeys: ["apiKeys", "serviceAccounts", "resourceLimitUsage", "auditLogs"],
    serviceAccounts: [
        "apiKeys",
        "serviceAccounts",
        "usageLimits",
        "resourceLimitUsage",
        "auditLogs",
    ],
    usageLimits: ["usageLimits", "serviceAccounts", "auditLogs"],
    legal: ["me", "auditLogs"],
    notificationPreferences: ["notificationPreferences", "auditLogs"],
    invites: ["invites", "auditLogs"],
    acceptInvite: [
        "invites",
        "team",
        "teamMembers",
        "teamRoles",
        "subscriptionContexts",
        "me",
        "auditLogs",
    ],
    membership: [
        "team",
        "teamMembers",
        "teamRoles",
        "subscriptionContexts",
        "me",
        "auditLogs",
    ],
    // Their keys, limits and invitations go with them.
    removeMember: [
        "team",
        "teamMembers",
        "teamRoles",
        "subscriptionContexts",
        "invites",
        "apiKeys",
        "usageLimits",
        "resourceLimitUsage",
        "me",
        "auditLogs",
    ],
    // Both editors show the same roles, and an invitation names them.
    teamRoles: ["teamRoles", "accessRoles", "invites", "team", "me", "auditLogs"],
    accessRoles: [
        "accessRoles",
        "teamRoles",
        "invites",
        "settings",
        "team",
        "me",
        "auditLogs",
    ],
    componentAccess: ["me", "componentAccess", "auditLogs"],
    accessRequests: ["accessRequests", "auditLogs"],
    resolveAccess: ["accessRequests", "team", "me", "auditLogs"],
    resource: [
        "resourcesList",
        "resource",
        "resourceUsage",
        "resourceLimitUsage",
        "auditLogs",
    ],
};
export async function afterWrite(ctx, write, request, 
/** The builder's resource written: readers of other names are left alone. */
name) {
    const generation = ctx.identityVersion;
    const result = await request();
    assertIdentity(ctx, generation);
    const affected = WRITE_REFRESHES[write];
    notifyResourceChanged(ctx, name === undefined
        ? affected
        : affected.flatMap((resource) => [resource, `${resource}:${name}`]));
    return result;
}
