// Multi-org selection: the ONE place that decides which organization id is
// active, plus the SSR-safe persisted store that survives reloads. Framework-
// agnostic (no React) so it can run at client boot, in the React provider, and
// in tests identically. The React surface (`useOrganization`, `<OrgSwitcher>`)
// is a thin layer on top (see react/organization-context.tsx).
import { bustEntitlementCaches, changeIdentity } from "./cache.js";
// ── Resolution ──────────────────────────────────────────────────────────────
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
export function resolveSelectedOrganizationId(contexts, requested) {
    // `undefined` means there is no explicit selection and should use the
    // platform's workspace precedence. `null` is materially different: callers
    // use it to request the user's default subscription, which is not one of the
    // organization contexts and therefore must not be replaced by an entitled
    // team workspace during reconciliation.
    if (requested === null)
        return null;
    const list = contexts?.contexts ?? [];
    if (list.length === 0)
        return null;
    const has = (id) => !!id && list.some((c) => c.organizationId === id);
    // 1. explicit request / persisted choice (only if it still exists)
    if (has(requested))
        return requested;
    // 2. Existing customer state beats an implicit personal/default workspace.
    const entitled = list.filter((context) => context.hasEntitlement === true);
    if (entitled.some((context) => context.organizationId === contexts?.selectedOrganizationId)) {
        return contexts.selectedOrganizationId;
    }
    if (entitled[0])
        return entitled[0].organizationId;
    // 3. server-reported selected, then default
    if (has(contexts?.selectedOrganizationId)) {
        return contexts.selectedOrganizationId;
    }
    if (has(contexts?.defaultOrganizationId)) {
        return contexts.defaultOrganizationId;
    }
    // 4. an isDefault-flagged context
    const flagged = list.find((c) => c.isDefault)?.organizationId;
    if (flagged)
        return flagged;
    // 5. first available
    return list[0].organizationId;
}
// ── Persisted store (SSR-safe) ────────────────────────────────────────────────
// Tab-scoped organization selection for managed portal navigation.
// sessionStorage, every access guarded so SSR / privacy-mode / quota failures
// degrade to "nothing persisted" rather than throwing. sessionStorage (not
// localStorage) lets a second tab hold a different org without clobbering the
// first.
const SELECTED_ORG_KEY = "fs_selected_organization_id";
// A stored null must be distinguishable from no stored choice: absence means
// use workspace precedence, while this marker means the caller deliberately
// chose the user's default subscription. Organization ids are opaque UUID-like
// platform ids, so the marker remains private and versioned.
const DEFAULT_SUBSCRIPTION_MARKER = "__fs_default_subscription_v1__";
const SELECTED_ORG_OWNER_KEY = "fs_selected_organization_user_id";
// No storage during server rendering. Every access below is a direct
// `window.sessionStorage.<method>(…)` call inside a try, never a stored
// reference: the cookie notice's scan follows only that shape.
const noWindow = () => typeof window === "undefined";
/**
 * The persisted organization *selection*: a string is an explicit workspace,
 * null is an explicit default-subscription request, and undefined means no
 * selection was persisted (or storage is unavailable). The public
 * `readPersistedOrganizationId` helper intentionally exposes only the active
 * id; this internal selection form carries the extra intent state.
 */
export function readPersistedOrganizationSelection() {
    try {
        if (noWindow())
            return undefined;
        const stored = window.sessionStorage.getItem(SELECTED_ORG_KEY);
        if (stored == null)
            return undefined;
        return stored === DEFAULT_SUBSCRIPTION_MARKER ? null : stored;
    }
    catch {
        return undefined;
    }
}
/**
 * Reads the active organization id saved for this browser tab by
 * {@link persistOrganizationId}.
 *
 * @returns The saved organization id, or `null` when the user chose their
 *   default subscription, nothing is saved, or storage is unavailable (for
 *   example during server rendering).
 * @category Team
 */
export function readPersistedOrganizationId() {
    return readPersistedOrganizationSelection() ?? null;
}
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
export function persistOrganizationId(organizationId) {
    if (noWindow())
        return;
    try {
        window.sessionStorage.setItem(SELECTED_ORG_KEY, organizationId ?? DEFAULT_SUBSCRIPTION_MARKER);
    }
    catch {
        /* best-effort */
    }
}
// Saved intent is quarantined until an authenticated identity confirms its
// owner. It must never be visible as routing or switcher intent before then.
const pendingSelections = new WeakMap();
export function restoreOrganizationSelection(ctx) {
    const selection = readPersistedOrganizationSelection();
    if (selection === undefined)
        return;
    let owner = null;
    try {
        if (!noWindow())
            owner = window.sessionStorage.getItem(SELECTED_ORG_OWNER_KEY);
    }
    catch {
        /* An unreadable owner cannot establish ownership. */
    }
    pendingSelections.set(ctx, { selection, owner });
    ctx.organizationSelectionRestored = true;
}
/** Saved routing remains unavailable until the identity bridge confirms ownership. */
export function hasUnconfirmedOrganizationSelection(ctx) {
    return (ctx.organizationSelectionRestored === true && pendingSelections.has(ctx));
}
/** Discard the previous authentication lifetime's workspace and saved intent. */
export function clearOrganizationSelection(ctx) {
    try {
        if (!noWindow())
            window.sessionStorage.removeItem(SELECTED_ORG_KEY);
    }
    catch {
        /* best-effort */
    }
    pendingSelections.delete(ctx);
    ctx.organizationId = null;
    ctx.organizationSelection = undefined;
    ctx.organizationSelectionRestored = false;
    ctx.gatewayContextToken = null;
    for (const listener of ctx.organizationListeners)
        listener();
}
/** Managed identity changes also cover account switches without a logout. */
const observedIdentity = new WeakMap();
/** The host says someone else is here: whoever is seen next is not a change. */
export function forgetObservedIdentity(ctx) {
    observedIdentity.delete(ctx);
}
/** The last look at this client found no one signed in. */
export function observedSignedOut(ctx) {
    return observedIdentity.get(ctx) === null;
}
export function reconcileOrganizationIdentity(ctx, userId) {
    if (observedIdentity.has(ctx) && observedIdentity.get(ctx) === userId)
        return;
    const previous = observedIdentity.get(ctx);
    observedIdentity.set(ctx, userId);
    if (previous !== undefined) {
        clearOrganizationSelection(ctx);
        // Signing in from signed-out displaces no one: a key this person is
        // already creating is theirs to see.
        if (previous === null)
            bustEntitlementCaches(ctx);
        else
            changeIdentity(ctx);
    }
    try {
        if (ctx.organizationSelectionRestored &&
            (!userId || pendingSelections.get(ctx)?.owner !== userId)) {
            clearOrganizationSelection(ctx);
        }
        if (ctx.organizationSelectionRestored && pendingSelections.has(ctx)) {
            const { selection } = pendingSelections.get(ctx);
            pendingSelections.delete(ctx);
            ctx.organizationId = selection;
            ctx.organizationSelection = selection;
            ctx.organizationSelectionRestored = false;
            for (const listener of ctx.organizationListeners)
                listener();
        }
        if (noWindow())
            return;
        if (userId === null)
            window.sessionStorage.removeItem(SELECTED_ORG_OWNER_KEY);
        else
            window.sessionStorage.setItem(SELECTED_ORG_OWNER_KEY, userId);
    }
    catch {
        if (ctx.organizationSelectionRestored)
            clearOrganizationSelection(ctx);
    }
}
