import type { ClientContext } from "../../config.js";
type Listener = () => void;
/** Listen for changes to `resource` on `client`. Returns the unsubscribe. */
export declare function onResourceChanged(client: object, resource: string, listener: Listener): () => void;
/** Tell every other reader of `resource` on `client` to refetch. `except` is
 *  the caller's own listener, which has already refreshed itself. Omit it for
 *  a change made outside this client: remembered answers are dropped first.
 *  One write that changes several resources names them all: a reader of more
 *  than one of them is told once. */
export declare function notifyResourceChanged(client: object, resource: string | readonly string[], except?: Listener): void;
export declare function onReadChanged(ctx: ClientContext, resource: ReadSignal, listener: Listener): () => void;
/** What a write refreshes ON SCREEN. Remembered answers all go regardless, so
 *  a name missing here costs a mounted reader its refresh, never a later one. */
declare const WRITE_REFRESHES: {
    readonly apiKeys: readonly ["apiKeys", "serviceAccounts", "resourceLimitUsage", "auditLogs"];
    readonly serviceAccounts: readonly ["apiKeys", "serviceAccounts", "usageLimits", "resourceLimitUsage", "auditLogs"];
    readonly usageLimits: readonly ["usageLimits", "serviceAccounts", "auditLogs"];
    readonly legal: readonly ["me", "auditLogs"];
    readonly notificationPreferences: readonly ["notificationPreferences", "auditLogs"];
    readonly invites: readonly ["invites", "auditLogs"];
    readonly acceptInvite: readonly ["invites", "team", "teamMembers", "teamRoles", "subscriptionContexts", "me", "auditLogs"];
    readonly membership: readonly ["team", "teamMembers", "teamRoles", "subscriptionContexts", "me", "auditLogs"];
    readonly removeMember: readonly ["team", "teamMembers", "teamRoles", "subscriptionContexts", "invites", "apiKeys", "usageLimits", "resourceLimitUsage", "me", "auditLogs"];
    readonly teamRoles: readonly ["teamRoles", "accessRoles", "invites", "team", "me", "auditLogs"];
    readonly accessRoles: readonly ["accessRoles", "teamRoles", "invites", "settings", "team", "me", "auditLogs"];
    readonly componentAccess: readonly ["me", "componentAccess", "auditLogs"];
    readonly accessRequests: readonly ["accessRequests", "auditLogs"];
    readonly resolveAccess: readonly ["accessRequests", "team", "me", "auditLogs"];
    readonly resource: readonly ["resourcesList", "resource", "resourceUsage", "resourceLimitUsage", "auditLogs"];
};
export type WriteResource = keyof typeof WRITE_REFRESHES;
export type ReadResource = (typeof WRITE_REFRESHES)[WriteResource][number] | "usage" | "billing" | "billPreview" | "balances" | "catalog";
/** A resource, or one the builder declared: `resource:widgets`. */
export type ReadSignal = ReadResource | `${ReadResource}:${string}`;
export declare function afterWrite<T>(ctx: ClientContext, write: WriteResource, request: () => Promise<T>, 
/** The builder's resource written: readers of other names are left alone. */
name?: string): Promise<T>;
export {};
