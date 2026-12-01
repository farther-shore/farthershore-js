export interface LimitNoticeProps {
    /** The error you caught from a request. Anything that is not a usage-limit
     *  denial renders nothing. */
    error: unknown;
    /** Appended to the root card. */
    className?: string;
}
/** @param props - The caught error and an optional class name. */
declare function LimitNoticeImpl({ error, className }: LimitNoticeProps): import("react").JSX.Element | null;
/**
 * Explains a usage-limit denial you caught, with wording and next steps for
 * the kind of limit: plan quota, funding, rate limit, too many concurrent
 * requests, a request that is too large, or an upstream provider throttling.
 * Pass it the error; anything that is not a usage-limit denial renders
 * nothing.
 *
 * It shows the remaining headroom and limit when the denial includes them,
 * a live "Retry in Ns" countdown for limits that reset, and an upgrade
 * prompt only for quota and spend limits the platform decided, so an admin's
 * spending limit on a member or service account never offers one.
 *
 * @category Usage
 * @example Show why a request was refused
 * ```tsx
 * import { LimitNotice } from "@farthershore/farthershore-js/components";
 *
 * declare const lastError: unknown;
 *
 * export function ForecastResult() {
 *   return (
 *     <section>
 *       <LimitNotice error={lastError} />
 *     </section>
 *   );
 * }
 * ```
 */
export declare const LimitNotice: typeof LimitNoticeImpl;
export {};
