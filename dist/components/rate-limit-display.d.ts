export interface RateLimitDisplayProps {
    /** Appended to the root card. */
    className?: string;
    /** Heading text. Defaults to "API rate limit". */
    title?: string;
    /** Warn when remaining requests drop to or below this. Defaults to 10. */
    warnBelow?: number;
}
declare function RateLimitDisplayArrangement({ className, title, warnBelow, }?: RateLimitDisplayProps): import("react").JSX.Element;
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
export declare const RateLimitDisplay: typeof RateLimitDisplayArrangement;
export {};
