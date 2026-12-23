import type { AuthStrategy, ComponentAccessPolicyRow, FsAuthUser } from "../types.js";
export interface FsAuth {
    /** `"hosted"` (the platform's hosted sign-in) or `"test-personas"`. */
    strategy: AuthStrategy;
    /** False while auth is initializing (sign-in client loading / first session
     *  read). */
    loaded: boolean;
    /** True while the page is navigating to the primary domain for the silent
     *  SSO handshake (an `#fs-sso`-hinted load) — hosts keep their splash up. */
    pendingSsoRedirect: boolean;
    signedIn: boolean;
    /** hosted → redirect to the platform's hosted sign-in (returning here);
     *  persona → scroll to CLI login guidance. */
    signIn(): void;
    /** hosted → redirect to the platform's hosted sign-UP (returning here). Use this
     *  for "Get started"/"Sign up" CTAs; `signIn()` is for "Log in". Strategies
     *  with no separate registration flow (persona, mock) alias it to signIn. */
    signUp(): void;
    signOut(): Promise<void>;
    /** The signed-in user, normalized to {@link FsAuthUser} (hosted OR persona),
     *  or null when signed out. */
    user: FsAuthUser | null;
    /** Re-read the session (persona only; hosted sign-in pushes its own
     *  state). */
    refresh(): void;
    /** Managed-RBAC product-role keys assigned to the signed-in user,
     *  server-resolved from `GET /me` — the SDK never decodes
     *  tokens client-side. `[]` while auth/permissions load and when signed
     *  out. */
    roles: string[];
    /** The user's resolved permission strings (`<route-id>:read|write`
     *  grammar). Personal orgs / RBAC-off products resolve to `["*"]` (full
     *  access). `[]` while loading / signed out. */
    permissions: string[];
    /**
     * Whether the signed-in user's permissions grant `key` under the unified
     * grammar (`*` / `<subject>:*` / exact — no verb-class widening). Returns
     * `false` while permissions load and when signed out.
     *
     * ⚠️ UX ONLY — hide affordances with it, but the gateway's `permission`
     * constraint is the security boundary: a request the user isn't permitted
     * to make is denied by the gateway regardless of what the client renders.
     */
    hasPermission(key: string): boolean;
    /** Per-subscriber ComponentAccessPolicy override rows from `GET /me`
     *  — consumed by the component-policy checks so `<PermissionGate
     *  component=…>` and self-gated SDK components apply the subscriber's
     *  overrides. `[]` while loading / signed out / no overrides. */
    componentPolicies: ComponentAccessPolicyRow[];
    /** Selected organization plan-choice projection; absent means denied. */
    planChoiceAllowed?: boolean;
    /**
     * True once the Managed-RBAC claim has settled: the `/me` read answered
     * (or failed → deny-defaults locked in), or the viewer is signed out /
     * auth finished loading without a session. While false, permission-gated
     * UI should render a pending placeholder instead of flashing a deny —
     * `<PermissionGate>` consumes this so it never flickers.
     */
    authzLoaded: boolean;
    /** Set only inside `RequestScopedFsAuth`: the organization these roles and
     *  permissions belong to, `null` for the member's default subscription. */
    organizationId?: string | null;
}
