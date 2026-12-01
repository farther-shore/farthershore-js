"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// UsageCard — standalone per-meter usage card with included-quota context:
// "used / N included" + a progress bar (ok/warn/err) per metered dimension,
// instead of bare totals. Renders against the subscriber's PINNED plan display
// surface (`/me`'s displayDims/rules — their actual billing shape) when present,
// falling back to the catalog plan `limits` otherwise. Surfaces the exactness
// signal (an "approximate" badge when the platform couldn't compute an exact
// total) plus the period window + reset date.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more. It is built only
// from the public `Usage` parts over the usage flow (enforced by
// __tests__/usage-wiring.test.ts), so anything it does a builder can do by
// arranging the same parts.
import { Usage } from "./parts/usage.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/** @param props Optional plan override and class name. */
function UsageCardImpl({ activeCompiledPlanId, className, } = {}) {
    return (_jsxs(Usage.Root, { className: className, ...(activeCompiledPlanId !== undefined ? { activeCompiledPlanId } : {}), children: [_jsx(Usage.Head, {}), _jsx(Usage.Loading, {}), _jsx(Usage.Error, {}), _jsx(Usage.Body, {}), _jsx(Usage.Empty, {})] }));
}
/**
 * The customer's usage this billing period, one row per meter with "used / N
 * included" and a progress bar where the plan includes a quota. Works with no
 * props.
 *
 * It shows the period dates, the number of recent events, and an
 * "Approximate" tag when the totals are estimates. Follows the `usage_card`
 * access policy. To change a row, or anything else, arrange the `Usage` parts
 * yourself.
 *
 * @example
 * ```tsx
 * import { Usage } from "@farthershore/farthershore-js/components";
 *
 * export function UsageOverview() {
 *   return (
 *     <Usage.Root>
 *       <Usage.Head />
 *       <Usage.Loading />
 *       <Usage.Error />
 *       <Usage.Body>
 *         <Usage.Rows>
 *           {(row) => (
 *             <p key={row.key}>
 *               {row.label}: {row.used.toLocaleString()}
 *             </p>
 *           )}
 *         </Usage.Rows>
 *       </Usage.Body>
 *       <Usage.Empty />
 *     </Usage.Root>
 *   );
 * }
 * ```
 * @category Usage
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page. Wrapped in
// THIS module rather than the barrel so `export { UsageCard }` stays a pure
// re-export and the components barrel remains tree-shakeable. Self-gated
// (id "usage_card"); the nested Root gate passes through this one.
export const UsageCard = makeSafe("Usage", withGate(UsageCardImpl, "usage_card"));
