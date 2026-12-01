import type { EnvironmentInfo } from "../types.js";
/**
 * INTERNAL — true when the resolved environment is a preview/test env: billing is
 * in test mode (`billingMode === 'test'`) or the env is branch-scoped
 * (`branch != null`, i.e. a per-branch preview). Not a public API; callers act
 * on the badge, not on this predicate.
 */
export declare function isPreviewEnvironment(env: EnvironmentInfo | null | undefined): boolean;
/** The auto-mounted preview indicator. Fixed, unobtrusive, and announced to
 *  assistive tech. Hosts never render this directly — <FartherShoreRoot> does. */
export declare function FsEnvBadge({ env, }: {
    env: EnvironmentInfo | null | undefined;
}): import("react").JSX.Element | null;
