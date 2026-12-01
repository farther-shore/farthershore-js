import { type FsLimitClass } from "../deny-codes.js";
export declare class FartherShoreError extends Error {
    constructor(message: string);
}
/** Parsed `X-RateLimit-*` snapshot the gateway attaches to throttle responses.
 *  The gateway emits `X-RateLimit-Remaining` + `X-RateLimit-Reset` but NOT
 *  `X-RateLimit-Limit`, so there is deliberately no `limit` field. */
export interface RateLimitSnapshot {
    /** Requests left in the current window, or null when the header is absent. */
    remaining: number | null;
    /** When the window resets, or null when the header is absent. The
     *  `X-RateLimit-Reset` value is unix-epoch SECONDS. */
    resetAt: Date | null;
}
/**
 * Parses a `Retry-After` header value into seconds. Supports both forms: a
 * whole number of seconds (`"120"`) and an HTTP date.
 *
 * Safe to call during server rendering.
 *
 * @param value - The raw header value, or `null` when the header is absent.
 * @returns The number of seconds to wait, `0` for an HTTP date in the past, or
 *   `null` when the value is missing or unparseable.
 * @category Errors
 */
export declare function parseRetryAfterSeconds(value: string | null): number | null;
/**
 * Reads the gateway's rate-limit headers (`X-RateLimit-Remaining` and
 * `X-RateLimit-Reset`) from a response.
 *
 * Safe to call during server rendering.
 *
 * @param headers - The response headers, or `null`.
 * @returns A {@link RateLimitSnapshot}, or `null` when neither header is present
 *   with a usable value.
 * @category Errors
 */
export declare function parseRateLimit(headers: Headers | null): RateLimitSnapshot | null;
/**
 * A non-2xx response from Core or the Gateway. Exposes:
 * - `.status` — the HTTP status code;
 * - `.code` — the platform error code from the `{ error: { code, message } }`
 *   envelope (or a fallback when the envelope is absent);
 * - `.body` — the parsed response body, for richer error detail.
 *
 * Callers commonly branch on `.status` — e.g. `401`/`403` (re-auth), `404`
 * (treat as absent), `409` (conflict/retry) — rather than parsing the message.
 *
 * Every instance also carries the throttle hints the gateway attaches when
 * present: `.retryAfterSeconds` (from `Retry-After`) and `.rateLimit` (from
 * `X-RateLimit-Remaining` / `-Reset`). Both are null when the headers are
 * absent — a developer who does nothing still gets them transparently.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreApiError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 *
 * try {
 *   await fs.keys.list();
 * } catch (err) {
 *   if (err instanceof FartherShoreApiError && err.status === 401) {
 *     // session expired — prompt re-auth
 *   } else throw err;
 * }
 * ```
 */
export declare class FartherShoreApiError extends FartherShoreError {
    readonly status: number;
    readonly code: string;
    readonly body: unknown;
    /** Seconds to wait before retrying, parsed from `Retry-After`; null when the
     *  response carried no `Retry-After`. */
    readonly retryAfterSeconds: number | null;
    /** The `X-RateLimit-Remaining` / `-Reset` snapshot, or null when absent. */
    readonly rateLimit: RateLimitSnapshot | null;
    /**
     * Whether the request that produced this error actually carried an auth
     * credential (a bearer was attached). Set by the transport AFTER the error is
     * minted. A `401` with `authed === false` is a NEVER-authenticated visitor (a
     * signed-out `/me` read sent no bearer) — the managed auth layer must treat it
     * as a no-op, NOT a lapsed-session redirect. Defaults to `true` so any caller
     * that doesn't thread the flag keeps the prior (always-fire) behaviour.
     */
    authed: boolean;
    /**
     * Whether a `401` on this request should trigger the MANAGED auth-layer
     * recovery (the hosted-sign-in redirect / persona sign-out). Best-effort `/me`
     * reads that already swallow a 401 (and render a signed-out/unsubscribed
     * surface) set this `false`: re-authenticating an already signed-in user can
     * never clear an authorization 401, so the redirect is futile and loops. Set
     * by the transport from `CoreRequest.recoverAuth`. The config-level
     * `onUnauthorized` + `onError` hooks STILL fire (observability is unaffected);
     * only the managed reaction is gated. Defaults to `true` (always recover).
     */
    recoverAuth: boolean;
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * The machine-readable limit descriptor the gateway/core attach to a limit
 * deny body (`{ error: { code, message, limitCode, dimension, currentCapacity } }`).
 * The SDK turns this into an upgrade prompt — see {@link LimitExceededError}.
 */
export interface LimitDescriptor {
    /** Stable identifier for the limit that was hit, e.g. `resource:widgets`. */
    limitCode: string;
    /** The metered/resource dimension, when known (e.g. `widgets`, `requests`). */
    dimension: string | null;
    /** The cap the subscriber is at, when known. */
    currentCapacity: number | null;
}
/** Where a limit was decided. Mirrors the contracts `LimitOrigin` (`platform` —
 *  a plan/entitlement limit the platform owns; `provider` — an upstream throttle
 *  the platform relays). */
export type FsLimitOrigin = "platform" | "provider" | "subscriber";
/** What a client should DO about a limit deny — the recommended reaction.
 *  Mirrors the contracts `LimitReaction`. */
export type FsLimitReaction = "none" | "backoff_retry" | "wait_then_retry" | "queue" | "reduce_then_retry" | "fallback" | "upgrade";
/**
 * The `_fs` deny envelope a limit deny body carries under the `_fs` key
 * (`{ error, code, _fs: FsDenyEnvelope }`). A SUPERSET of {@link LimitDescriptor}:
 * a single self-describing block telling a client WHAT class of limit was hit,
 * WHY, and what to DO — without re-deriving it from the wire code + status. A
 * hand-mirror of the contracts `FsDenyEnvelope` (the published surface stays
 * contracts-free); the field set is bound to the source by the drift guard. The
 * optional fields are absent when not known so the envelope stays byte-minimal.
 */
export interface FsDenyEnvelope {
    /**
     * The semantic class of limit hit — the primary axis clients branch on.
     * `null` ONLY when the wire carried a `limitClass` string the SDK's closed
     * mirror does NOT know (a FUTURE class added to contracts but not yet shipped
     * in this bundle, T13). In that case the raw value is preserved on
     * {@link unknownLimitClass} and the whole `_fs` block on {@link raw} so a
     * client can still render + introspect the deny, while the SDK refuses to
     * invent a known-class facet for it. A KNOWN class is always non-null.
     */
    limitClass: FsLimitClass | null;
    /**
     * T13 — the raw `limitClass` string when it is NOT a member of the closed
     * {@link FsLimitClass} mirror (a future/unknown class). Undefined for every
     * known class. Lets a forward-compat client surface "a `<unknownLimitClass>`
     * limit was hit" + a debug breadcrumb without the SDK guessing semantics.
     */
    unknownLimitClass?: string;
    /**
     * T13 — the raw `_fs` block exactly as it arrived on the wire, preserved for
     * debugging/forwarding. Always present (even for a known class) so a developer
     * can inspect fields this bundle's typed projection doesn't model yet.
     */
    raw?: Record<string, unknown>;
    /** The limit's scope when known (e.g. `subscription`, `org`, `route`). */
    scope?: string;
    /** Actor facet for actor-scoped subscriber limits. Carries kind only; raw
     *  actor ids must never be present in deny envelopes. */
    actorScope?: "member" | "service_account";
    /** The metered/resource dimension when known (e.g. `tokens`, `requests`). */
    metric?: string;
    /** Unix epoch ms when the limit window resets, when known. */
    reset?: number;
    /** Units remaining in the window at decision time, when known. */
    remaining?: number;
    /** Units already consumed in the window at decision time, when known. */
    used?: number;
    /** The cap value (the ceiling that was hit), when known. */
    limit?: number;
    /** True when retrying the SAME request can succeed (velocity/transient cap). */
    retrySafe: boolean;
    /** True when the caller must MODIFY the request (reduce size / change plan)
     *  before it can succeed — the `capacity`/`spend` affordances. */
    mustModify: boolean;
    /** Provider-supplied reason verbatim, when relayed upstream (an `adaptive`
     *  throttle). */
    providerReason?: string;
    /** Whether the platform or an upstream provider decided the limit. */
    limitOrigin: FsLimitOrigin;
    /** Human-facing next step for the END USER, when one applies. */
    userAction?: string;
    /** Human-facing next step for the DEVELOPER/operator, when one applies. */
    devAction?: string;
    /** The per-attempt request id (correlates with logs/traces). */
    requestId?: string;
    /** The gateway decision id (correlates with the usage event / audit). */
    decisionId?: string;
    /** The recommended client reaction. */
    reaction: FsLimitReaction;
    /** Envelope schema version. Bumped on a NON-additive envelope change. */
    envelopeVersion?: number;
}
/**
 * Reads the structured limit details (the `_fs` block) from a denied
 * response's body: what kind of limit was hit, why, and what to do next.
 *
 * The only requirement is a string `limitClass`; every other field is read
 * when present. A `limitClass` this SDK version does not know is kept: the
 * typed `limitClass` is `null`, the raw value is on `unknownLimitClass`, and
 * the whole block is on `raw`. A `reaction` outside the known set becomes
 * `"none"`, so an unknown intent is never retried automatically. Safe to call
 * on any value.
 *
 * @param body - The parsed response body.
 * @returns The {@link FsDenyEnvelope}, or `null` when the body has no valid
 *   `_fs` block.
 * @category Errors
 */
export declare function parseFsDenyEnvelope(body: unknown): FsDenyEnvelope | null;
/**
 * A {@link FartherShoreApiError} that is specifically a plan-limit block — a
 * resource quota (`402 resource_count_limit_exceeded`), a usage quota, a rate
 * limit, or a credit cap. Carries the {@link LimitDescriptor} so the app can
 * resolve an upgrade target from the bootstrap catalog and prompt the user
 * (see `<UpgradePrompt>`).
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { LimitExceededError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const name: string;
 * declare function showUpgrade(err: LimitExceededError): void;
 *
 * try {
 *   await fs.resources("widgets").create({ name });
 * } catch (err) {
 *   if (err instanceof LimitExceededError) showUpgrade(err);
 *   else throw err;
 * }
 * ```
 */
export declare class LimitExceededError extends FartherShoreApiError {
    readonly limitCode: string;
    readonly dimension: string | null;
    readonly currentCapacity: number | null;
    /** The semantic {@link FsLimitClass} of this limit — derived from the `_fs`
     *  envelope when present, else from the wire code + limitCode + status
     *  ({@link classifyFsLimit}). null only when nothing classifies it. */
    readonly limitClass: FsLimitClass | null;
    /** The parsed `_fs` deny envelope, when the body carried one. The richer
     *  source for the reaction/headroom fields below. */
    readonly envelope: FsDenyEnvelope | null;
    /** True when retrying the SAME request can succeed (a velocity/transient cap);
     *  false when it never will (a spend cap / oversized request). */
    readonly retrySafe: boolean;
    /** True when the caller must MODIFY the request before it can succeed (a
     *  `capacity` ceiling or `spend` cap). */
    readonly mustModify: boolean;
    /** The recommended client reaction. */
    readonly reaction: FsLimitReaction;
    /** Whether the platform or an upstream provider decided the limit. */
    readonly limitOrigin: FsLimitOrigin;
    /** The gateway decision id (correlates with the usage event / audit), when
     *  the `_fs` envelope carried one. */
    readonly decisionId: string | null;
    /** When the limit window resets, when known (from the `_fs` envelope `reset`,
     *  unix-epoch ms, else the `X-RateLimit-Reset` snapshot). */
    readonly reset: Date | null;
    /** Units remaining in the window at decision time, when known. */
    readonly remaining: number | null;
    /** Units already consumed in the window at decision time, when known. */
    readonly used: number | null;
    /** The cap value hit, when known. */
    readonly limit: number | null;
    constructor(status: number, code: string, message: string, body: unknown, descriptor: LimitDescriptor, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link LimitExceededError} subclass for a `413 request_too_large` — the
 * per-request CAPACITY ceiling (payload/token footprint exceeds a per-request
 * cap). `instanceof LimitExceededError` STILL holds (it IS a limit affordance),
 * but the reaction is `mustModify` (`reduce_then_retry`): retrying the same
 * bytes never helps, so it must NOT drive an upgrade prompt. `.limitClass` is
 * `capacity`.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { RequestTooLargeError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const prompt: string;
 * declare function shrinkAndRetry(): void;
 *
 * try { await fs.route.post("/complete", { prompt }); }
 * catch (err) {
 *   if (err instanceof RequestTooLargeError) shrinkAndRetry();
 *   else throw err;
 * }
 * ```
 */
export declare class RequestTooLargeError extends LimitExceededError {
    constructor(status: number, code: string, message: string, body: unknown, descriptor: LimitDescriptor, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link LimitExceededError} subclass for a `402` spend limit: available
 * funding ran out, or an admin's spend limit for this member was reached.
 * `instanceof LimitExceededError` still holds. `resolveUpgrade` offers a higher
 * plan for funding, but not for a member's limit, which only an admin or the next
 * period clears. `.limitClass` is `spend`.
 */
export declare class SpendLimitError extends LimitExceededError {
    constructor(status: number, code: string, message: string, body: unknown, descriptor: LimitDescriptor, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} the caller should BACK OFF and retry — a rate
 * limit (`429`) or one of the transient throttle deny codes. `.retryAfterSeconds`
 * (when the gateway sent `Retry-After`) is the hint for how long. Catch it to
 * implement a retry/backoff loop without re-parsing status codes.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreRateLimitedError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare function sleep(ms: number): Promise<void>;
 *
 * try {
 *   await fs.route.get("/forecast");
 * } catch (err) {
 *   if (err instanceof FartherShoreRateLimitedError) {
 *     await sleep((err.retryAfterSeconds ?? 1) * 1000);
 *     // …retry
 *   } else throw err;
 * }
 * ```
 */
export declare class FartherShoreRateLimitedError extends FartherShoreApiError {
    /** The semantic {@link FsLimitClass} when this throttle classifies to one
     *  (`rate` / `concurrency` / `adaptive`), else null. */
    readonly limitClass: FsLimitClass | null;
    /** The parsed `_fs` deny envelope when present. */
    readonly envelope: FsDenyEnvelope | null;
    /** The recommended client reaction (default `backoff_retry` for a throttle). */
    readonly reaction: FsLimitReaction;
    /** Whether the platform or an upstream provider decided the throttle. */
    readonly limitOrigin: FsLimitOrigin;
    /** The gateway decision id, when the `_fs` envelope carried one. */
    readonly decisionId: string | null;
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreRateLimitedError} subclass for a `429
 * concurrency_limit_exceeded` (T7 — a customer/subscription "wait for a slot",
 * NOT a 503; the platform/coordinator faults are the separate 503
 * `concurrency_*_unavailable` codes). Too many requests in flight
 * simultaneously; it resolves as outstanding requests drain (no period), so the
 * reaction is `queue`/`backoff_retry`. Still a retryable throttle (`instanceof
 * FartherShoreRateLimitedError` holds). `.limitClass` is `concurrency`.
 */
export declare class ConcurrencyLimitError extends FartherShoreRateLimitedError {
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreRateLimitedError} subclass for a throttle the platform is
 * RELAYING from an upstream PROVIDER (`.limitOrigin === "provider"`) — the cap
 * is the provider's, not a plan limit, so the platform can't raise it; the only
 * affordances are back-off / fallback, never an upgrade. The base class for the
 * 503 adaptive throttle below.
 */
export declare class ProviderLimitError extends FartherShoreRateLimitedError {
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link ProviderLimitError} for a `503 provider_throttled` — the ADAPTIVE
 * upstream throttle (an LLM/API provider rate limit) the platform RELAYS. The
 * reaction is `fallback`/`backoff_retry`; `.limitClass` is `adaptive`. Still a
 * retryable throttle (`instanceof FartherShoreRateLimitedError` holds).
 */
export declare class AdaptiveThrottleError extends ProviderLimitError {
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} for a Managed-RBAC permission deny — the
 * gateway's `permission` constraint denied the request (`403
 * permission_denied`) because the credential's permission claim did not
 * satisfy the matched route's required `<subject>:<verb>`. `.permission`
 * carries the missing permission (when the deny envelope names it) so an app
 * can tell the user EXACTLY what they lack and offer a request-access flow.
 * This is the RBAC axis: a permission deny is about WHO you are, not WHAT plan
 * you're on, so it never routes to an upsell.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { PermissionDeniedError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const payload: unknown;
 * declare function showAccessDenied(opts: { requiredPermission: string | null }): void;
 *
 * try {
 *   await fs.route.post("/reports", payload);
 * } catch (err) {
 *   if (err instanceof PermissionDeniedError) {
 *     showAccessDenied({ requiredPermission: err.permission });
 *   } else throw err;
 * }
 * ```
 */
export declare class PermissionDeniedError extends FartherShoreApiError {
    /** The missing `<subject>:<verb>` permission, or null when the deny
     *  envelope didn't name it. */
    readonly permission: string | null;
    constructor(status: number, code: string, message: string, body: unknown, permission: string | null, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/** Which SUBJECT KIND a route requires — the consumer-principal (D2) axis. A
 *  `member` route wants a person's credential (a user session or a PERSONAL
 *  key); a `service` route wants an org-owned service-account key. */
export type RequiredSubjectKind = "member" | "service";
/**
 * A {@link FartherShoreApiError} for a route SUBJECT-KIND requirement deny — the
 * gateway rejected the request (`403 member_subject_required` /
 * `service_subject_required`) because the route declares `requireMember()` /
 * `requireService()` and the resolved principal was the wrong kind. `.required`
 * tells you which kind the route wants, so a portal can render the fix in a word
 * ("this action needs a personal key" / "…a service-account key") WITHOUT
 * string-matching the raw envelope.
 *
 * Distinct from {@link PermissionDeniedError}: that is about WHICH permission you
 * lack (the RBAC verb axis); this is about WHAT KIND of credential you presented
 * (the subject axis). A member calling a service-only route isn't missing a
 * permission — they're using the wrong kind of key, so the remedy is switching
 * credentials, never an upsell or an access request.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { SubjectRequiredError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const payload: unknown;
 * declare function showNotice(message: string): void;
 *
 * try {
 *   await fs.route.post("/batch-jobs", payload);
 * } catch (err) {
 *   if (err instanceof SubjectRequiredError) {
 *     showNotice(
 *       err.required === "service"
 *         ? "Use a service-account key for automated jobs."
 *         : "Sign in or use a personal key for this action.",
 *     );
 *   } else throw err;
 * }
 * ```
 */
export declare class SubjectRequiredError extends FartherShoreApiError {
    /** The subject kind the route requires (`member` | `service`). */
    readonly required: RequiredSubjectKind;
    constructor(status: number, code: string, message: string, body: unknown, required: RequiredSubjectKind, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} for a route surface deny — the
 * gateway rejected the request (`403 surface_not_allowed`) because the
 * route's `surfaces` excludes the caller's surface. This is not a missing
 * permission: the remedy is using a surface the route exposes, not an upsell or
 * access request. A hidden route returns a plain 404 instead.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { SurfaceNotAllowedError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const payload: unknown;
 * declare function showNotice(message: string): void;
 *
 * try {
 *   await fs.route.post("/v1/batch", payload);
 * } catch (err) {
 *   if (err instanceof SurfaceNotAllowedError) {
 *     showNotice("This endpoint is not available from this surface.");
 *   } else throw err;
 * }
 * ```
 */
export declare class SurfaceNotAllowedError extends FartherShoreApiError {
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/** A subscriber-facing remediation a blocked request points the user toward.
 *  `restore` lifts a scheduled/active cancellation (no new payment); `billing-portal`
 *  opens the billing portal to fix a failed/expired payment method. */
export type RemediationAction = "restore" | "billing-portal";
/**
 * A {@link FartherShoreApiError} for a subscription-lifecycle block — the
 * gateway's `lifecycle_block` constraint denies the request (`403
 * subscription_inactive`) because the subscription is SUSPENDED / CANCELLED /
 * INACTIVE (a failed payment, a cancellation, or an expired trial). `.suggestedAction`
 * tells the app which remediation to surface: `restore` for a cancellation, else
 * `billing-portal` to fix the payment method.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreLifecycleBlockedError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const payload: unknown;
 *
 * try {
 *   await fs.route.post("/jobs", payload);
 * } catch (err) {
 *   if (err instanceof FartherShoreLifecycleBlockedError) {
 *     if (err.suggestedAction === "restore") await fs.billing.restoreSubscription();
 *     else window.location.assign((await fs.billing.openBillingPortal()).url);
 *   } else throw err;
 * }
 * ```
 */
export declare class FartherShoreLifecycleBlockedError extends FartherShoreApiError {
    /** The remediation to point the subscriber at — `restore` (a cancellation can
     *  be reversed) or `billing-portal` (a failed/expired payment must be fixed). */
    readonly suggestedAction: RemediationAction;
    constructor(status: number, code: string, message: string, body: unknown, suggestedAction: RemediationAction, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} for a `409 INVALID_STATE` from the
 * onboarding/restore path — the subscriber already has a subscription that
 * conflicts with the attempted action (the "already subscribed — restore it"
 * case). `.suggestedAction` is always `restore`: the remedy is
 * `fs.billing.restoreSubscription()`.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreSubscriptionConflictError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const compiledPlanId: string;
 *
 * try {
 *   await fs.plans.startOnboarding({ compiledPlanId });
 * } catch (err) {
 *   if (err instanceof FartherShoreSubscriptionConflictError) {
 *     await fs.billing.restoreSubscription();
 *   } else throw err;
 * }
 * ```
 */
export declare class FartherShoreSubscriptionConflictError extends FartherShoreApiError {
    /** Always `restore` — an existing subscription should be restored, not
     *  re-created. */
    readonly suggestedAction: "restore";
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} for a `409 PLAN_OFFER_CHANGED` — the caller
 * passed an `offerFingerprint` (from `fs.plans.getPlanOffers()`) to
 * `subscribe()` / `startOnboarding()`, and the target plan's ECONOMIC content
 * (fee, meters, grants, trial, interval — never presentation) changed between
 * render and purchase. No checkout session was created and no state changed.
 * Remedy: refetch `getPlanOffers()`, re-present the current price for consent,
 * and retry with the fresh fingerprint.
 *
 * @example
 * ```ts
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShorePlanOfferChangedError } from "@farthershore/farthershore-js/errors";
 *
 * const fs = createFartherShoreClient();
 * declare const compiledPlanId: string;
 * declare const offerFingerprint: string;
 *
 * try {
 *   await fs.plans.subscribe({ compiledPlanId, offerFingerprint });
 * } catch (err) {
 *   if (err instanceof FartherShorePlanOfferChangedError) {
 *     const offers = await fs.plans.getPlanOffers(); // re-render + re-consent
 *   } else throw err;
 * }
 * ```
 */
export declare class FartherShorePlanOfferChangedError extends FartherShoreApiError {
    /** Always `refetch_offers` — refetch the plan offers and re-present the
     *  current price before retrying. */
    readonly suggestedAction: "refetch_offers";
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * A {@link FartherShoreApiError} for a `BILLING_NOT_CONFIGURED` deny — a
 * TRANSIENT onboarding state where the plan's billing is still being set
 * up ("Plan billing is being set up. Please try again in a moment."). The
 * subscriber should see a retry affordance, not a hard error. `.transient` is
 * always true; pair with {@link isBillingNotConfigured} when you only have the
 * caught value.
 */
export declare class FartherShoreBillingNotConfiguredError extends FartherShoreApiError {
    /** Always true — this is a "setting up, retry shortly" state. */
    readonly transient: true;
    constructor(status: number, code: string, message: string, body: unknown, retryAfterSeconds?: number | null, rateLimit?: RateLimitSnapshot | null);
}
/**
 * Checks whether an error means billing is still being set up for the
 * business (code `BILLING_NOT_CONFIGURED`). Show a "setting up, try again
 * shortly" state instead of a failure.
 *
 * @param err - Any caught value.
 * @returns `true` for a {@link FartherShoreBillingNotConfiguredError} or any
 *   {@link FartherShoreApiError} with that code.
 * @category Errors
 */
export declare function isBillingNotConfigured(err: unknown): boolean;
/**
 * Reads which limit was hit (`limitCode`, `dimension`, `currentCapacity`)
 * from a denied response's body.
 *
 * Handles both body shapes: nested `{ error: { limitCode, … } }` (resource
 * limits) and flat `{ error, code, limitCode, … }` (quota and rate limits).
 *
 * @param body - The parsed response body.
 * @returns The {@link LimitDescriptor}, or `null` when the body has no
 *   non-empty `limitCode`.
 * @category Errors
 */
export declare function parseLimitDescriptor(body: unknown): LimitDescriptor | null;
/**
 * The fully-resolved facet of a limit deny — the single object a UI branches on.
 * Composes the semantic {@link FsLimitClass} with the REQUEST LIFECYCLE
 * (retry-safe? must the request be modified? can a plan change resolve it?) and
 * the HEADROOM (remaining/used/limit/reset) the deny reported.
 */
export interface LimitFacet {
    /** The semantic class — the primary axis a UI branches on. */
    limitClass: FsLimitClass;
    /** The recommended client reaction (from the `_fs` envelope, else a
     *  per-class default). */
    reaction: FsLimitReaction;
    /** Whether the platform or an upstream provider decided the limit. */
    limitOrigin: FsLimitOrigin;
    /** True when retrying the SAME request can succeed (rate/concurrency/adaptive
     *  are retry-safe; quota/spend/capacity are not). */
    retrySafe: boolean;
    /** True when the caller must MODIFY the request (capacity) or change the plan
     *  (spend) before it can succeed. */
    mustModify: boolean;
    /** True ONLY for the upgrade-affording classes (`quota` / `spend`). Drives
     *  whether a UI mounts the upgrade prompt — capacity's "bigger model"
     *  is a SEPARATE affordance, NOT an upgrade. */
    canUpgrade: boolean;
    /** When the limit window resets, when known. */
    reset: Date | null;
    /** Units remaining in the window at decision time, when known. */
    remaining: number | null;
    /** Units already consumed, when known. */
    used: number | null;
    /** The cap value hit, when known. */
    limit: number | null;
    /** The gateway decision id, when known. */
    decisionId: string | null;
}
/**
 * Summarizes a caught limit error into the one object your UI branches on: the
 * kind of limit, the recommended reaction, whether a retry or an upgrade can
 * help, and the remaining headroom.
 *
 * Accepts a {@link LimitExceededError} or a {@link FartherShoreRateLimitedError}
 * (and their subclasses). Fields the response did not state fall back to
 * per-class defaults: rate, concurrency, and adaptive limits are retry-safe;
 * only capacity requires changing the request; `canUpgrade` is true only for
 * quota and spend limits decided by the platform, so an admin's spending limit
 * on a member or service account never offers an upgrade.
 *
 * @param err - Any caught value.
 * @returns The {@link LimitFacet}, or `null` when `err` is not a usage-limit
 *   error or its limit class is unknown.
 * @category Errors
 */
export declare function deriveLimitFacet(err: unknown): LimitFacet | null;
/**
 * A5-amend (T11) — a snapshot of a single OBSERVED limit/throttle deny, captured
 * as it leaves the transport. The ADVISORY input to the SDK's limit-status UI: the
 * freshest known RECENT deny (NOT a live poll — the gateway stays authoritative).
 * Provider-neutral; forward-compat (an unknown future class keeps `limitClass`
 * null + the raw value on `unknownLimitClass`, never crashing — T13).
 */
export interface ObservedLimitDeny {
    /** The semantic class, or null for an UNKNOWN/future class (T13). */
    limitClass: FsLimitClass | null;
    /** The raw `limitClass` string when it is outside the closed mirror (T13). */
    unknownLimitClass?: string;
    /** The recommended client reaction. */
    reaction: FsLimitReaction;
    /** Whether the platform or an upstream provider decided the deny. */
    limitOrigin: FsLimitOrigin;
    /** The provider-supplied reason verbatim, when this relayed an upstream
     *  throttle (an adaptive deny). */
    providerReason: string | null;
    /** When the limit window resets, when known. */
    reset: Date | null;
    /** Units remaining in the window at decision time, when known. */
    remaining: number | null;
    /** The cap value hit, when known. */
    limit: number | null;
    /** The HTTP status of the deny. */
    status: number;
    /** The wire `code` of the deny. */
    code: string;
    /** The gateway decision id, when known. */
    decisionId: string | null;
    /** Wall-clock instant (epoch ms) the deny was observed — drives staleness. */
    observedAt: number;
}
/**
 * Captures a snapshot of a limit or throttle error you just caught, stamped
 * with the time it was observed. Useful for showing recent limit status; the
 * gateway stays the source of truth.
 *
 * A limit class this SDK version does not know is kept (`limitClass: null`
 * plus `unknownLimitClass`), never discarded. Safe to call on any value.
 *
 * @param err - Any caught value.
 * @param now - Returns the current time in epoch milliseconds. Defaults to
 *   `Date.now()`; override it in tests.
 * @returns The {@link ObservedLimitDeny}, or `null` when `err` is not a
 *   {@link LimitExceededError} or {@link FartherShoreRateLimitedError}.
 * @category Errors
 */
export declare function deriveObservedLimitDeny(err: unknown, now?: () => number): ObservedLimitDeny | null;
/**
 * Builds the most specific SDK error class for a non-2xx response, so callers
 * can `catch` or `instanceof`-check the exact case:
 *
 *   - {@link LimitExceededError} (and its 413/spend subclasses
 *     {@link RequestTooLargeError} / {@link SpendLimitError}) — the body carries
 *     a limit descriptor on a limit status (402/403/413/429, see
 *     {@link isDenyLimitStatus}). The most specific case wins (a 429 with a
 *     descriptor stays a LimitExceededError).
 *   - {@link ConcurrencyLimitError} (429, wait for a free slot) /
 *     {@link AdaptiveThrottleError} (503 provider relay) — the two retryable
 *     throttle subclasses, dispatched off `concurrency_limit_exceeded` /
 *     `provider_throttled` regardless of whether a descriptor is present.
 *   - {@link FartherShoreLifecycleBlockedError} — a lifecycle-block deny
 *     (`subscription_inactive`); carries a restore-vs-billing-portal suggestion.
 *   - {@link FartherShoreSubscriptionConflictError} — `409` + `INVALID_STATE`
 *     (the onboarding "already subscribed — restore it" path).
 *   - {@link FartherShoreBillingNotConfiguredError} — `BILLING_NOT_CONFIGURED`
 *     (the transient "billing is being set up, retry" onboarding state).
 *   - {@link FartherShoreRateLimitedError} — a retryable/throttle deny code OR
 *     status `429`. The 503-FAMILY does NOT mint a LimitExceededError; the
 *     transient 503 throttles surface here as retryable instead.
 *   - {@link FartherShoreApiError} — everything else.
 *
 * Throttle hints from the headers (`Retry-After`, `X-RateLimit-*`) are parsed
 * and attached to whichever error is built. The SDK uses this for every
 * non-2xx response, so all calls surface errors the same way.
 *
 * @param status - The HTTP status code.
 * @param code - The error code from the response body.
 * @param message - The error message.
 * @param body - The parsed response body, read for limit details.
 * @param headers - The response headers, read for throttle hints. When
 *   omitted, `retryAfterSeconds` and `rateLimit` are `null`.
 * @returns A {@link FartherShoreApiError} or the most specific subclass that
 *   matches the response.
 * @category Errors
 */
export declare function makeApiError(status: number, code: string, message: string, body: unknown, headers?: Headers | null): FartherShoreApiError;
/**
 * The direct-URL secure-fetch (`fs.fetch`) DENY vocabulary — the SDK's typed
 * projection of the gateway secret-inject wire codes so a builder catches a
 * meaningful `FartherShoreApiError.code`, not a raw 403/502. Each maps a family
 * of gateway wire codes onto ONE stable SDK code:
 *   - `VARIABLE_NOT_ALLOWED_HOST` ← `host_not_allowed` (403) — the target host
 *     is not on the variable's allowlist (set at variable-create; the
 *     provider-catalog auto-detect ran server-side).
 *   - `MACHINE_KEY_FORBIDDEN` ← `api_key_cannot_use_secret_inject` (403) — a
 *     machine/API-key (`fsk_`) caller may not use server-only secret injection;
 *     it is a signed-in customer-session-only affordance.
 *   - `UPSTREAM_ERROR` ← any `upstream_*` (502) — the upstream call was refused
 *     or failed at the SSRF-safe forwarder (unreachable / not-https /
 *     blocked-host / redirect-refused / invalid-url).
 * Branch on these instead of parsing the message or status.
 */
export declare const FS_SECURE_FETCH_ERROR_CODES: {
    readonly VARIABLE_NOT_ALLOWED_HOST: "VARIABLE_NOT_ALLOWED_HOST";
    readonly MACHINE_KEY_FORBIDDEN: "MACHINE_KEY_FORBIDDEN";
    readonly UPSTREAM_ERROR: "UPSTREAM_ERROR";
};
/** An `fs.fetch` secure-fetch deny code (see {@link FS_SECURE_FETCH_ERROR_CODES}). */
export type FsSecureFetchErrorCode = (typeof FS_SECURE_FETCH_ERROR_CODES)[keyof typeof FS_SECURE_FETCH_ERROR_CODES];
/**
 * Maps a gateway error code from a secure fetch onto one of the stable
 * {@link FS_SECURE_FETCH_ERROR_CODES}.
 *
 * `host_not_allowed` becomes `VARIABLE_NOT_ALLOWED_HOST`,
 * `api_key_cannot_use_secret_inject` becomes `MACHINE_KEY_FORBIDDEN`, and every
 * `upstream_*` code (unreachable, not HTTPS, blocked host, refused redirect,
 * invalid URL, timeout, …) becomes `UPSTREAM_ERROR`.
 *
 * @param code - The error code from the gateway response.
 * @returns The stable code, or `null` when `code` is not a secure-fetch error.
 * @category Errors
 */
export declare function mapSecureFetchErrorCode(code: string): FsSecureFetchErrorCode | null;
/**
 * Checks whether a caught error is worth retrying after a backoff.
 *
 * When a limit error carries structured limit details (`_fs`), those decide:
 * it is retryable only if `reaction` is `backoff_retry`, `wait_then_retry`, or
 * `fallback`, or `retrySafe` is true, whatever the status. So a spend or
 * upgrade limit on a `429` is not retried.
 *
 * Without those details, these are retryable:
 *   - a {@link FartherShoreNetworkError} (DNS/connection/CORS — a fresh attempt
 *     may connect);
 *   - any {@link FartherShoreApiError} at a transient status (429/502/503/504),
 *     regardless of code (a plain 503 with `code:"unknown"` retries too);
 *   - any {@link FartherShoreApiError} whose `code` is in
 *     `FS_RETRYABLE_DENY_CODES` (the named throttle and dependency errors);
 *   - any {@link FartherShoreRateLimitedError}.
 *
 * Safe to call on any caught value. Aborted requests are not retryable.
 *
 * @param err - Any caught value.
 * @returns `true` when retrying the same request after a backoff can succeed.
 * @category Errors
 */
export declare function isRetryable(err: unknown): boolean;
/**
 * Checks whether a caught error is a rate limit or throttle you should back off
 * on.
 *
 * @param err - Any caught value.
 * @returns `true` for a {@link FartherShoreRateLimitedError} or any
 *   {@link FartherShoreApiError} with status `429`.
 * @category Errors
 */
export declare function isThrottled(err: unknown): boolean;
/** A network-level failure (DNS, connection, CORS, abort). */
export declare class FartherShoreNetworkError extends FartherShoreError {
    readonly cause?: unknown;
    constructor(message: string, cause?: unknown);
}
/** Thrown when a request was aborted (e.g. a React hook unmounted or its deps
 *  changed before the request resolved). Callers/hooks should ignore it. */
export declare class FartherShoreAbortError extends FartherShoreError {
    constructor(message?: string);
}
/** Thrown when the client is used before `bootstrap()` has resolved the product
 *  it needs (e.g. a per-product call with no configured businessId). */
export declare class FartherShoreNotReadyError extends FartherShoreError {
    constructor(message: string);
}
/** A portal resolved to another business/environment instance. Reconstruct the
 * client before continuing; retrying this bound client cannot change its scope. */
export declare class FartherShorePortalAuthorityChangedError extends FartherShoreNotReadyError {
    readonly code = "PORTAL_AUTHORITY_CHANGED";
    constructor();
}
/** Thrown at client construction for invalid/missing config (e.g. no `coreUrl`,
 *  no global `fetch`). `cause` carries a developer diagnostic when the message
 *  is visitor-facing copy. */
export declare class FartherShoreConfigError extends FartherShoreError {
    readonly cause?: unknown;
    constructor(message: string, cause?: unknown);
}
/**
 * The text to show a visitor for a caught error.
 *
 * A product error the visitor can act on — a `4xx` that carried a message,
 * such as a validation refusal or a missing permission — reads as itself. A
 * `401` asks the visitor to sign in again. Everything else (a network
 * failure, any `5xx`, a `4xx` with no message, an error the SDK did not mint)
 * becomes `fallback`, or connection / portal-unavailable copy where that is
 * what happened. Platform service names, provider errors and transport detail
 * never reach the page; the original stays on the error for developers.
 * A 4xx message is shown as the platform sent it, so the platform's portal
 * routes answer their 4xx refusals in product copy.
 *
 * Every managed component renders failures through this. Use it for any SDK
 * error you show in your own UI.
 *
 * @param err - Any caught value.
 * @param fallback - Copy for a failure with no product meaning, ideally naming
 *   the action: "We couldn't revoke the key. Please try again." Defaults to
 *   "Something went wrong. Please try again."
 * @returns Text that is safe to show the visitor.
 * @category Errors
 * @example
 * ```ts
 * import { createFartherShoreClient, toPublicMessage } from "@farthershore/farthershore-js";
 *
 * const fs = createFartherShoreClient();
 * try {
 *   await fs.keys.list();
 * } catch (err) {
 *   console.error(toPublicMessage(err, "We couldn't load your API keys."));
 * }
 * ```
 */
export declare function toPublicMessage(err: unknown, fallback?: string): string;
