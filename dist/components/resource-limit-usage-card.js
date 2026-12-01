"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// ResourceLimitUsageCard — the ready arrangement of the ResourceLimits parts.
import { ResourceLimits } from "./parts/resource-limits.js";
import { makeSafe } from "./safe.js";
function ResourceLimitUsageCardArrangement({ className, title, } = {}) {
    return (_jsx(ResourceLimits.Root, { ...(className !== undefined ? { className } : {}), ...(title !== undefined ? { copy: { title } } : {}) }));
}
/**
 * Shows "N of M used" with a progress bar for each resource your plans cap,
 * such as "3 of 5 API keys". Works with no props. It is the default
 * arrangement of the `ResourceLimits` parts.
 *
 * Renders nothing when the customer's plan caps no resources, so you can
 * mount it unconditionally.
 *
 * @example
 * ```tsx
 * import { ResourceLimitUsageCard } from "@farthershore/farthershore-js/components";
 *
 * export function OverviewLimits() {
 *   return <ResourceLimitUsageCard title="Plan limits" />;
 * }
 * ```
 * @category Usage
 */
// Exported with its own error boundary: a render throw here shows a contained
// "couldn't be displayed" box instead of unmounting the host's page.
export const ResourceLimitUsageCard = makeSafe("Resource limits", ResourceLimitUsageCardArrangement);
