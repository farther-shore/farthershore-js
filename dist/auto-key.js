const autoKeys = new WeakMap();
/** The auto-created key arrives as `string | { secret?: string } | null` on the
 *  wire (OnboardingResult.autoApiKey). Normalize it to the bare secret, or null. */
export function normalizeAutoApiKey(value) {
    if (typeof value === "string" && value)
        return value;
    if (value && typeof value === "object") {
        const secret = value.secret;
        if (typeof secret === "string" && secret)
            return secret;
    }
    return null;
}
/** Stash a response only in its original client and immutable request scope. */
export function storeAutoApiKey(ctx, value, scope) {
    const secret = normalizeAutoApiKey(value);
    if (!secret ||
        !scope.businessId ||
        ctx.businessId !== scope.businessId ||
        ctx.environmentId !== scope.environmentId) {
        return;
    }
    autoKeys.set(ctx, { ...scope, secret });
}
/** Peek without consuming, so StrictMode and remounts preserve the reveal. */
export function peekAutoApiKey(ctx) {
    const stored = autoKeys.get(ctx);
    if (!stored)
        return null;
    if (stored.businessId !== ctx.businessId ||
        stored.environmentId !== ctx.environmentId) {
        autoKeys.delete(ctx);
        return null;
    }
    return stored.secret;
}
/** Dismiss this client's one-time reveal. */
export function clearAutoApiKey(ctx) {
    autoKeys.delete(ctx);
}
