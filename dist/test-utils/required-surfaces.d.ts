import { type RequiredSurfaceContext, type RequiredSurfaceReport } from "../flows/required-surfaces.js";
/**
 * Which required surfaces the trees mounted right now are missing, and which
 * they opted out of. By default it checks everything rendered since each
 * provider mounted against the whole set (`scope: "site"`); whether the
 * account entries apply comes from `context`, else from what the managed root
 * reported about the signed-in customer.
 *
 * @param context - What applies, extra expected surfaces, and the scope.
 * @category Testing
 * @example
 * ```ts
 * import { getRequiredSurfaceReport } from "@farthershore/farthershore-js/test-utils";
 *
 * const report = getRequiredSurfaceReport({ signedIn: true });
 * console.log(report.missing); // e.g. ["data-erasure-entry"]
 * ```
 */
export declare function getRequiredSurfaceReport(context?: RequiredSurfaceContext): RequiredSurfaceReport;
/**
 * Fail a test when a required surface is missing (and, with
 * `allowOptOut: false`, when one is opted out). Throws a
 * `FartherShoreConfigError` listing them.
 *
 * @param context - As for {@link getRequiredSurfaceReport}, plus whether an
 *   opt-out is acceptable (it is by default: an opt-out is an explicit
 *   statement that you show the surface your own way).
 * @category Testing
 */
export declare function expectRequiredSurfaces(context?: RequiredSurfaceContext & {
    allowOptOut?: boolean;
}): void;
