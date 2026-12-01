// A flow cannot read React context, so who the viewer is arrives as plain
// data. The React layer builds a `FlowAccess` from the auth and gate contexts
// and pushes changes in with `flow.setAccess()`; a non-React host builds one
// itself. Every flow resolves its `access` level and its `can` map from it,
// fail-closed.
/** Resolve the level. Order matches the managed components: an unsettled or
 *  hidden feature is `denied` before its plan is even considered. */
export function resolveAccessLevel(access) {
    if (access.settled === false)
        return "denied";
    if (access.canView === false && !access.readOnly)
        return "denied";
    if (!access.hasPlanAccess)
        return "noPlan";
    if (access.readOnly)
        return "readOnly";
    return "granted";
}
/** True for the levels at which a flow reads data. */
export function isOpenLevel(level) {
    return level === "granted" || level === "readOnly";
}
/**
 * Build a flow's `can` map, fail-closed. `rules` gives, per action, the
 * permission it needs (a string for `access.hasPermission`), or `"always"`
 * for a non-mutating action (dismiss, cancel) that only needs the flow open.
 * Anything else — a closed level, a mutating action under `readOnly`, a
 * thrown `hasPermission` — is false.
 */
export function resolveCan(access, rules) {
    const level = resolveAccessLevel(access);
    const open = isOpenLevel(level);
    const can = {};
    for (const action of Object.keys(rules)) {
        const rule = rules[action];
        if (!open)
            can[action] = false;
        else if (rule === "always")
            can[action] = true;
        else if (level !== "granted")
            can[action] = false;
        else {
            try {
                can[action] = access.hasPermission(rule) === true;
            }
            catch {
                can[action] = false;
            }
        }
    }
    return can;
}
/**
 * Whether the viewer may, right now, run an action that needs `rule`: the
 * same answer `resolveCan` gives for it. `rule` is a permission key, a
 * component id, `"always"` (the flow only has to be open), or `undefined`
 * for "write access" (the flow is `granted`).
 */
export function allows(access, rule) {
    const level = resolveAccessLevel(access);
    if (!isOpenLevel(level))
        return false;
    if (rule === "always")
        return true;
    if (level !== "granted")
        return false;
    if (rule === undefined)
        return true;
    try {
        return access.hasPermission(rule) === true;
    }
    catch {
        return false;
    }
}
/** `access.hasPermission(permission)`, false on a closed level or a throw.
 *  For feature fields that are not actions (e.g. "may mint for others"). Does
 *  not apply `readOnly`. */
export function holds(access, permission) {
    if (!isOpenLevel(resolveAccessLevel(access)))
        return false;
    try {
        return access.hasPermission(permission) === true;
    }
    catch {
        return false;
    }
}
/** An access that denies everything: the safe starting point. */
export const CLOSED_ACCESS = Object.freeze({
    hasPermission: () => false,
    readOnly: false,
    hasPlanAccess: false,
    canView: false,
    settled: false,
});
