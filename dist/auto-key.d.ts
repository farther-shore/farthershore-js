import type { ClientContext } from "./config.js";
type AutoKeyScope = Pick<ClientContext, "businessId" | "environmentId">;
/** The auto-created key arrives as `string | { secret?: string } | null` on the
 *  wire (OnboardingResult.autoApiKey). Normalize it to the bare secret, or null. */
export declare function normalizeAutoApiKey(value: unknown): string | null;
/** Stash a response only in its original client and immutable request scope. */
export declare function storeAutoApiKey(ctx: AutoKeyScope, value: unknown, scope: AutoKeyScope): void;
/** Peek without consuming, so StrictMode and remounts preserve the reveal. */
export declare function peekAutoApiKey(ctx: AutoKeyScope): string | null;
/** Dismiss this client's one-time reveal. */
export declare function clearAutoApiKey(ctx: AutoKeyScope): void;
export {};
