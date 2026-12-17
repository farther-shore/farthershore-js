import type { ClientContext } from "./config.js";
import type { SubscriptionContextsResult } from "./types.js";
/**
 * Picks which organization is active from the signed-in user's subscription
 * contexts. The SDK uses this same rule at startup and in the organization
 * switcher, so "which organization am I in?" has one answer everywhere.
 *
 * Precedence (first match wins):
 *   1. `requested`        — an explicit caller/persisted choice. `null` means
 *                           the user's default subscription (no organization
 *                           header) and is preserved as such. A string wins
 *                           only if it still names a real context; a stale
 *                           persisted id falls through to the defaults.
 *   2. entitled context — prefer a context with active plan access. If the
 *                         platform's selection has access it wins; otherwise
 *                         use the first context with access. This keeps a
 *                         signed-in customer from landing in an empty personal
 *                         organization while their team workspace has access.
 *   3. server-default     — `selectedOrganizationId` then `defaultOrganizationId`
 *                           reported on the contexts payload, IF it names a
 *                           real context.
 *   4. `isDefault` flag   — the first context flagged `isDefault`.
 *   5. first              — the first context in the list.
 *
 * @param contexts - The user's subscription contexts, or `null`/`undefined`
 *   when not loaded.
 * @param requested - An explicit choice. A string is used only if it still
 *   names one of the contexts. `null` requests the user's default
 *   subscription. Omit it to apply the precedence above.
 * @returns The active organization id, or `null` when there are no contexts
 *   (signed out or no subscriptions) or `requested` is `null`.
 * @category Team
 */
export declare function resolveSelectedOrganizationId(contexts: SubscriptionContextsResult | null | undefined, requested?: string | null): string | null;
/**
 * The persisted organization *selection*: a string is an explicit workspace,
 * null is an explicit default-subscription request, and undefined means no
 * selection was persisted (or storage is unavailable). The public
 * `readPersistedOrganizationId` helper intentionally exposes only the active
 * id; this internal selection form carries the extra intent state.
 */
export declare function readPersistedOrganizationSelection(): string | null | undefined;
/**
 * Reads the active organization id saved for this browser tab by
 * {@link persistOrganizationId}.
 *
 * @returns The saved organization id, or `null` when the user chose their
 *   default subscription, nothing is saved, or storage is unavailable (for
 *   example during server rendering).
 * @category Team
 */
export declare function readPersistedOrganizationId(): string | null;
/**
 * Saves the active organization for this browser tab so it survives reloads.
 * Each tab keeps its own choice (session storage).
 *
 * Passing `null` saves the user's default subscription as the choice rather
 * than clearing it. Best-effort: when storage is unavailable (server rendering,
 * full quota, privacy mode) nothing is saved and no error is thrown.
 *
 * @param organizationId - The organization to make active, or `null` for the
 *   user's default subscription.
 * @category Team
 */
export declare function persistOrganizationId(organizationId: string | null): void;
export declare function restoreOrganizationSelection(ctx: ClientContext): void;
/** Saved routing remains unavailable until the identity bridge confirms ownership. */
export declare function hasUnconfirmedOrganizationSelection(ctx: ClientContext): boolean;
/** Discard the previous authentication lifetime's workspace and saved intent. */
export declare function clearOrganizationSelection(ctx: ClientContext): void;
/** The host says someone else is here: whoever is seen next is not a change. */
export declare function forgetObservedIdentity(ctx: ClientContext): void;
/** The last look at this client found no one signed in. */
export declare function observedSignedOut(ctx: ClientContext): boolean;
export declare function reconcileOrganizationIdentity(ctx: ClientContext, userId: string | null): void;
