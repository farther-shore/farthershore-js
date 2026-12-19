export interface FsUsageLimitsProps {
    /** Appended to the root card. */
    className?: string;
    /** Heading text. Defaults to "Usage limits". */
    title?: string;
}
/** @param props Optional heading and class name. */
declare function FsUsageLimitsImpl({ className, title }?: FsUsageLimitsProps): import("react").JSX.Element;
/**
 * Lets the customer's organization set its own usage limits: list, create,
 * edit and delete limits on a meter, for the whole organization, one member,
 * or one service account, each of which either blocks further usage or sends a
 * notification at a chosen percentage. A spend limit always blocks. Usage your
 * backend reports after the work can be limited for the whole organization only.
 *
 * Values cannot exceed the ceiling your plan allows. Members without
 * `usage_limit:read` see an access-denied notice, and the create, edit and
 * delete controls each need their own permission. Follows the `usage_limits`
 * access policy. To rearrange or restyle its pieces, build your own from the
 * `UsageLimits` parts.
 *
 * @example
 * ```tsx
 * import { FsUsageLimits } from "@farthershore/farthershore-js/components";
 *
 * export function UsageLimitsPage() {
 *   return <FsUsageLimits title="Spending and usage limits" />;
 * }
 * ```
 * @category Usage
 */
export declare const FsUsageLimits: typeof FsUsageLimitsImpl;
export {};
