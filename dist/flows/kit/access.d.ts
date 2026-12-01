/** What a flow is told about the viewer. */
export interface FlowAccess {
    /**
     * Whether the viewer holds `permission`: a permission key
     * (`apikey:rotate`), or a managed component id (`api_keys_panel`), which
     * means that component's write permission as its access policy resolves it.
     * Must return false while permissions are still loading. Must NOT fold in
     * `readOnly` — the flow applies that itself.
     */
    hasPermission(permission: string): boolean;
    /** The surrounding gate denied its permission but shows the feature
     *  read-only: data is read, every mutating `can` is false. */
    readOnly: boolean;
    /** The customer is on a plan that includes this product. */
    hasPlanAccess: boolean;
    /** The feature's render gate. `false` means the viewer may not see the
     *  feature at all. @default true */
    canView?: boolean;
    /** `false` while the viewer's identity, permissions or plan are still
     *  loading: the flow stays closed and reports `loading`. @default true */
    settled?: boolean;
}
/**
 * Where a flow stands for the viewer:
 * - `granted`: data is read, `can` follows permissions.
 * - `readOnly`: data is read, every mutating `can` is false.
 * - `denied`: no data, every `can` false (also while access is unsettled).
 * - `noPlan`: no data, every `can` false; show a plan prompt.
 */
export type FlowAccessLevel = "granted" | "readOnly" | "denied" | "noPlan";
/** Resolve the level. Order matches the managed components: an unsettled or
 *  hidden feature is `denied` before its plan is even considered. */
export declare function resolveAccessLevel(access: FlowAccess): FlowAccessLevel;
/** True for the levels at which a flow reads data. */
export declare function isOpenLevel(level: FlowAccessLevel): boolean;
/**
 * Build a flow's `can` map, fail-closed. `rules` gives, per action, the
 * permission it needs (a string for `access.hasPermission`), or `"always"`
 * for a non-mutating action (dismiss, cancel) that only needs the flow open.
 * Anything else — a closed level, a mutating action under `readOnly`, a
 * thrown `hasPermission` — is false.
 */
export declare function resolveCan<A extends string>(access: FlowAccess, rules: Readonly<Record<A, string>>): Record<A, boolean>;
/**
 * Whether the viewer may, right now, run an action that needs `rule`: the
 * same answer `resolveCan` gives for it. `rule` is a permission key, a
 * component id, `"always"` (the flow only has to be open), or `undefined`
 * for "write access" (the flow is `granted`).
 */
export declare function allows(access: FlowAccess, rule: string | undefined): boolean;
/** `access.hasPermission(permission)`, false on a closed level or a throw.
 *  For feature fields that are not actions (e.g. "may mint for others"). Does
 *  not apply `readOnly`. */
export declare function holds(access: FlowAccess, permission: string): boolean;
/** An access that denies everything: the safe starting point. */
export declare const CLOSED_ACCESS: FlowAccess;
