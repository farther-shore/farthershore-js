"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsUsageLimits — the organization's own usage limits: the list, and one form
// that creates or edits a limit.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more. It is built only
// from the public `UsageLimits` parts and the `useUsageLimitsFlow` hook
// (enforced by __tests__/usage-limits-wiring.test.ts), so anything it does a
// builder can do by arranging the same parts.
//
// HEADLESS: stable `.fs-*` class hooks, zero shipped CSS — the host owns styling.
import { useUsageLimitsFlow } from "../react/index.js";
import { UsageLimits } from "./parts/usage-limits.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/** @param props Optional heading and class name. */
function FsUsageLimitsImpl({ className, title } = {}) {
    const limits = useUsageLimitsFlow();
    return (_jsxs(UsageLimits.Root, { flow: limits.flow, className: className, copy: title === undefined ? undefined : { title }, children: [_jsx("div", { className: "fs-card__head", children: _jsx(UsageLimits.Heading, {}) }), _jsx(UsageLimits.Error, {}), _jsx(UsageLimits.Loading, {}), _jsx(UsageLimits.Empty, {}), _jsx(UsageLimits.List, { children: (limit) => _jsx(UsageLimits.Row, { limitId: limit.id }) }), _jsx(UsageLimits.Form, {}), _jsx(UsageLimits.Status, {})] }));
}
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
// Self-gated (the Wave-5 pattern, id "usage_limits"): the panel resolves its
// OWN render gate from the component-policy resolver, so hosts mount it with
// zero wiring and org admins can override it in FsComponentAccessPanel. The
// nested Root gate passes through this one (same component id).
export const FsUsageLimits = makeSafe("Usage limits", withGate(FsUsageLimitsImpl, "usage_limits"));
