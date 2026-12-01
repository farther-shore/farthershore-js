// The SDK's PUBLIC domain types — a clean, frontend-friendly surface that does
// not leak the platform's internal server contracts. Resources map the raw wire
// responses into these.
//
// NOTE: the plan/meter/limit shapes below intentionally MIRROR the
// snake_case field names of core's `/portal/public/resolve` DTO (PortalPlan /
// MeterDefinition in `@farthershore/contracts`). The SDK is
// deliberately decoupled from the contracts package — but the WIRE half of that
// mirror is no longer hand-written: it is CODEGENNED from the canonical
// contracts catalog types into `./generated/catalog-types.ts` (a self-contained,
// contracts-free module — run `node scripts/gen-catalog-types.mjs`, wired into
// pretest/prebuild). The public types that are wire-faithful by design
// (`PlanMeter`) re-export the generated wire shape under its public name; the
// camelCase domain types (`Plan`/`Meter`) are
// hand-written projections the `mapPlan`/`mapMeter` mappers produce from the
// generated wire shapes. `test/drift-detection.test.ts` binds the generated
// types to the contracts source so the mirror can no longer silently drift.
/** Public, contracts-free projection of the Stage 1 portal usage-limit DTOs.
 *  Exact parity is pinned in `test/usage-limits.test.ts`; the private contracts
 *  workspace package must never leak into this published SDK's declarations. */
export const USAGE_LIMIT_SCOPES = ["ORG", "MEMBER", "SERVICE_ACCOUNT"];
export const USAGE_LIMIT_STRATEGIES = [
    "fixed_window",
    "sliding_window",
];
export const USAGE_TRAFFIC_CLASSES = [
    "customer_operation",
    "control_plane",
    "admin_internal",
    "background_job",
    "webhook",
    "healthcheck",
    "unclassified",
];
