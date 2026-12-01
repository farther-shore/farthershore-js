import { type ReactNode } from "react";
import { LimitExceededError } from "../errors/index.js";
/** A plan limit the boundary can surface. */
type LimitLike = LimitExceededError;
export interface LimitHandler {
    /** Surface the global prompt for a caught plan-limit block. A no-op
     *  when no {@link FsLimitBoundary} is mounted (so it's always safe to call). */
    report(error: LimitLike): void;
}
/**
 * The global limit handler. `report(err)` surfaces the boundary's prompt; with
 * no boundary mounted it's a no-op, so wiring a `catch` to it is always safe:
 *
 * @example
 * ```ts
 * const limits = useLimitHandler();
 * try { await fs.route.post("/jobs", payload); }
 * catch (err) {
 *   if (err instanceof LimitExceededError) limits.report(err);
 *   else throw err;
 * }
 * ```
 */
export declare function useLimitHandler(): LimitHandler;
export interface FsLimitBoundaryProps {
    /** Your app. Anything inside can report a plan limit to the boundary. */
    children: ReactNode;
    /** Appended to the dialog root when a prompt is showing. */
    className?: string;
}
/**
 * Shows an upgrade prompt in a dialog whenever code inside it reports a
 * plan limit. Mount it once around your app; nothing changes until a limit
 * is reported. The dialog takes focus and closes on Escape, a backdrop
 * click, or a successful upgrade.
 *
 * Report a caught `LimitExceededError` through the limit handler hook. With
 * no boundary mounted, reporting does nothing, so it is always safe to call.
 *
 * @param props - Your app and an optional dialog class name.
 * @category Usage
 * @example Mount once around the portal
 * ```tsx
 * import type { ReactNode } from "react";
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import {
 *   FartherShoreRoot,
 *   FsLimitBoundary,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function Portal({ children }: { children: ReactNode }) {
 *   return (
 *     <FartherShoreRoot client={client}>
 *       <FsLimitBoundary>{children}</FsLimitBoundary>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 */
export declare function FsLimitBoundary({ children, className }: FsLimitBoundaryProps): import("react").JSX.Element;
export {};
