"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * INTERNAL — true when the resolved environment is a preview/test env: billing is
 * in test mode (`billingMode === 'test'`) or the env is branch-scoped
 * (`branch != null`, i.e. a per-branch preview). Not a public API; callers act
 * on the badge, not on this predicate.
 */
export function isPreviewEnvironment(env) {
    if (!env)
        return false;
    return env.billingMode === "test" || env.branch != null;
}
/** The auto-mounted preview indicator. Fixed, unobtrusive, and announced to
 *  assistive tech. Hosts never render this directly — <FartherShoreRoot> does. */
export function FsEnvBadge({ env, }) {
    if (!isPreviewEnvironment(env))
        return null;
    // Branch name when present (a preview env), else the generic test-mode label.
    const detail = env?.branch ?? null;
    return (_jsxs("div", { className: "fs-env-badge", "data-testid": "fs-env-badge", role: "status", "aria-label": detail ? `Test mode — preview environment ${detail}` : "Test mode", children: [_jsx("span", { className: "fs-env-badge__dot", "aria-hidden": true }), _jsx("span", { className: "fs-env-badge__label", children: "Test mode" }), detail ? (_jsx("span", { className: "fs-env-badge__detail", "aria-hidden": true, children: detail })) : null] }));
}
