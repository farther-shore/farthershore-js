"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// RateLimitDisplay — the ready arrangement of the RateLimit parts. Build your
// own from `RateLimit.*` to show only the budget, or the plan's rules.
import { RateLimit, RATE_LIMIT_WARN_BELOW } from "./parts/rate-limit.js";
import { makeSafe } from "./safe.js";
function RateLimitDisplayArrangement({ className, title, warnBelow = RATE_LIMIT_WARN_BELOW, } = {}) {
    return (_jsx(RateLimit.Root, { ...(className !== undefined ? { className } : {}), warnBelow: warnBelow, ...(title !== undefined ? { copy: { title } } : {}) }));
}
/**
 * Shows the customer's API rate-limit budget: requests remaining and when the
 * window resets, plus the rate limits their plan declares. It warns when the
 * remaining count drops to `warnBelow` or less. It is the default arrangement
 * of the `RateLimit` parts.
 *
 * The remaining count comes from the most recent route call made through the
 * SDK, so it appears after the customer's next call. Works with no props.
 *
 * @example
 * ```tsx
 * import { RateLimitDisplay } from "@farthershore/farthershore-js/components";
 *
 * export function ApiStatus() {
 *   return <RateLimitDisplay title="Rate limit" warnBelow={25} />;
 * }
 * ```
 * @category Usage
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page.
export const RateLimitDisplay = makeSafe("Rate limits", RateLimitDisplayArrangement);
