// Required-surface checks for a builder's own tests: render your pages under
// `FartherShoreProvider` (or `FartherShoreTestProvider`), then ask which
// legally required surfaces they never mounted.
//
//   render(<App />, { wrapper });
//   expectRequiredSurfaces({ signedIn: true, hasSubscription: true });
import { FartherShoreConfigError } from "../errors/index.js";
import { evaluateRequiredSurfaces, } from "../flows/required-surfaces.js";
import { _readMountedRequiredSurfaces } from "../react/required-surfaces.js";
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
export function getRequiredSurfaceReport(context = {}) {
    const { seen, current, facts } = _readMountedRequiredSurfaces();
    const scope = context.scope ?? "site";
    return evaluateRequiredSurfaces(scope === "page" ? current : seen, {
        ...context,
        scope,
        signedIn: context.signedIn ?? facts?.signedIn,
        hasSubscription: context.hasSubscription ?? facts?.hasSubscription,
    });
}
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
export function expectRequiredSurfaces(context = {}) {
    const { allowOptOut = true, ...rest } = context;
    const report = getRequiredSurfaceReport(rest);
    const problems = [];
    if (report.missing.length > 0)
        problems.push(`missing: ${report.missing.join(", ")}`);
    if (!allowOptOut && report.optedOut.length > 0)
        problems.push(`opted out: ${report.optedOut.join(", ")}`);
    if (problems.length > 0) {
        throw new FartherShoreConfigError(`Required surfaces not rendered — ${problems.join("; ")}.`);
    }
}
