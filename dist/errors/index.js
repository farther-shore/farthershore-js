// SDK error model. Every failure a frontend can catch is one of these.
import { FS_DENY_CODES, isRetryableDenyCode, isDenyLimitStatus, classifyFsLimit, isFsLimitClass, } from "../deny-codes.js";
import { FS_PUBLIC_ERROR_COPY, statusOnlyErrorMessage } from "./public-copy.js";
export class FartherShoreError extends Error {
    constructor(message) {
        super(message);
        this.name = "FartherShoreError";
    }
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
export function parseRetryAfterSeconds(value) {
    if (value === null)
        return null;
    const trimmed = value.trim();
    if (trimmed.length === 0)
        return null;
    // Integer seconds form (the common gateway case).
    if (/^\d+$/.test(trimmed)) {
        const seconds = Number(trimmed);
        return Number.isFinite(seconds) ? seconds : null;
    }
    // HTTP-date form → delta from now, floored at 0.
    const epochMs = Date.parse(trimmed);
    if (!Number.isFinite(epochMs))
        return null;
    return Math.max(0, Math.round((epochMs - Date.now()) / 1000));
}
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
export function parseRateLimit(headers) {
    if (!headers)
        return null;
    const rawRemaining = headers.get("x-ratelimit-remaining");
    const rawReset = headers.get("x-ratelimit-reset");
    if (rawRemaining === null && rawReset === null)
        return null;
    let remaining = null;
    if (rawRemaining !== null) {
        const n = Number(rawRemaining.trim());
        remaining = Number.isFinite(n) ? n : null;
    }
    let resetAt = null;
    if (rawReset !== null) {
        const secs = Number(rawReset.trim());
        if (Number.isFinite(secs))
            resetAt = new Date(secs * 1000);
    }
    if (remaining === null && resetAt === null)
        return null;
    return { remaining, resetAt };
}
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
export class FartherShoreApiError extends FartherShoreError {
    status;
    code;
    body;
    /** Seconds to wait before retrying, parsed from `Retry-After`; null when the
     *  response carried no `Retry-After`. */
    retryAfterSeconds;
    /** The `X-RateLimit-Remaining` / `-Reset` snapshot, or null when absent. */
    rateLimit;
    /**
     * Whether the request that produced this error actually carried an auth
     * credential (a bearer was attached). Set by the transport AFTER the error is
     * minted. A `401` with `authed === false` is a NEVER-authenticated visitor (a
     * signed-out `/me` read sent no bearer) — the managed auth layer must treat it
     * as a no-op, NOT a lapsed-session redirect. Defaults to `true` so any caller
     * that doesn't thread the flag keeps the prior (always-fire) behaviour.
     */
    authed = true;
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
    recoverAuth = true;
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(message);
        this.name = "FartherShoreApiError";
        this.status = status;
        this.code = code;
        this.body = body;
        this.retryAfterSeconds = retryAfterSeconds;
        this.rateLimit = rateLimit;
    }
}
const FS_REACTIONS = new Set([
    "none",
    "backoff_retry",
    "wait_then_retry",
    "queue",
    "reduce_then_retry",
    "fallback",
    "upgrade",
]);
function numOrUndefined(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}
function strOrUndefined(v) {
    return typeof v === "string" && v.length > 0 ? v : undefined;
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
export function parseFsDenyEnvelope(body) {
    if (!body || typeof body !== "object")
        return null;
    const raw = body._fs;
    if (!raw || typeof raw !== "object")
        return null;
    const e = raw;
    // A string `limitClass` is the minimal marker of a deny envelope. Anything
    // without one is not an `_fs` deny block (return null, not a phantom).
    const rawLimitClass = e.limitClass;
    if (typeof rawLimitClass !== "string")
        return null;
    // KNOWN class → the typed projection; UNKNOWN class → null + the raw string
    // on `unknownLimitClass` (T13 forward-compat). The inline `isFsLimitClass`
    // guard narrows `rawLimitClass` to FsLimitClass.
    const limitClass = isFsLimitClass(rawLimitClass)
        ? rawLimitClass
        : null;
    const known = limitClass !== null;
    const reaction = typeof e.reaction === "string" && FS_REACTIONS.has(e.reaction)
        ? e.reaction
        : "none";
    const limitOrigin = e.limitOrigin === "provider"
        ? "provider"
        : e.limitOrigin === "subscriber"
            ? "subscriber"
            : "platform";
    return {
        limitClass,
        ...(known ? {} : { unknownLimitClass: rawLimitClass }),
        raw: { ...e },
        scope: strOrUndefined(e.scope),
        actorScope: e.actorScope === "member" || e.actorScope === "service_account"
            ? e.actorScope
            : undefined,
        metric: strOrUndefined(e.metric),
        reset: numOrUndefined(e.reset),
        remaining: numOrUndefined(e.remaining),
        used: numOrUndefined(e.used),
        limit: numOrUndefined(e.limit),
        retrySafe: e.retrySafe === true,
        mustModify: e.mustModify === true,
        providerReason: strOrUndefined(e.providerReason),
        limitOrigin,
        userAction: strOrUndefined(e.userAction),
        devAction: strOrUndefined(e.devAction),
        requestId: strOrUndefined(e.requestId),
        decisionId: strOrUndefined(e.decisionId),
        reaction,
        envelopeVersion: numOrUndefined(e.envelopeVersion),
    };
}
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
export class LimitExceededError extends FartherShoreApiError {
    limitCode;
    dimension;
    currentCapacity;
    /** The semantic {@link FsLimitClass} of this limit — derived from the `_fs`
     *  envelope when present, else from the wire code + limitCode + status
     *  ({@link classifyFsLimit}). null only when nothing classifies it. */
    limitClass;
    /** The parsed `_fs` deny envelope, when the body carried one. The richer
     *  source for the reaction/headroom fields below. */
    envelope;
    /** True when retrying the SAME request can succeed (a velocity/transient cap);
     *  false when it never will (a spend cap / oversized request). */
    retrySafe;
    /** True when the caller must MODIFY the request before it can succeed (a
     *  `capacity` ceiling or `spend` cap). */
    mustModify;
    /** The recommended client reaction. */
    reaction;
    /** Whether the platform or an upstream provider decided the limit. */
    limitOrigin;
    /** The gateway decision id (correlates with the usage event / audit), when
     *  the `_fs` envelope carried one. */
    decisionId;
    /** When the limit window resets, when known (from the `_fs` envelope `reset`,
     *  unix-epoch ms, else the `X-RateLimit-Reset` snapshot). */
    reset;
    /** Units remaining in the window at decision time, when known. */
    remaining;
    /** Units already consumed in the window at decision time, when known. */
    used;
    /** The cap value hit, when known. */
    limit;
    constructor(status, code, message, body, descriptor, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "LimitExceededError";
        this.limitCode = descriptor.limitCode;
        this.dimension = descriptor.dimension;
        this.currentCapacity = descriptor.currentCapacity;
        const env = parseFsDenyEnvelope(body);
        this.envelope = env;
        // Prefer the envelope's authoritative class. When the envelope carried a
        // class this bundle does NOT know (T13 — `limitClass` null +
        // `unknownLimitClass` set), DO NOT fall back to classifying the wire code
        // (that would invent a phantom KNOWN class for a future one) — keep null and
        // let callers read `.envelope.unknownLimitClass`. Only the no-envelope path
        // classifies from the wire code + descriptor + status.
        this.limitClass = env
            ? env.limitClass
            : classifyFsLimit(code, descriptor.limitCode, status);
        this.retrySafe = env?.retrySafe ?? false;
        this.mustModify = env?.mustModify ?? false;
        this.reaction = env?.reaction ?? "none";
        this.limitOrigin =
            env?.limitOrigin ??
                (code === FS_DENY_CODES.actor_spend_threshold_reached
                    ? "subscriber"
                    : "platform");
        this.decisionId = env?.decisionId ?? null;
        this.reset =
            env?.reset !== undefined
                ? new Date(env.reset)
                : (rateLimit?.resetAt ?? null);
        this.remaining = env?.remaining ?? rateLimit?.remaining ?? null;
        this.used = env?.used ?? null;
        this.limit = env?.limit ?? descriptor.currentCapacity ?? null;
    }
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
export class RequestTooLargeError extends LimitExceededError {
    constructor(status, code, message, body, descriptor, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, descriptor, retryAfterSeconds, rateLimit);
        this.name = "RequestTooLargeError";
    }
}
/**
 * A {@link LimitExceededError} subclass for a `402` spend limit: available
 * funding ran out, or an admin's spend limit for this member was reached.
 * `instanceof LimitExceededError` still holds. `resolveUpgrade` offers a higher
 * plan for funding, but not for a member's limit, which only an admin or the next
 * period clears. `.limitClass` is `spend`.
 */
export class SpendLimitError extends LimitExceededError {
    constructor(status, code, message, body, descriptor, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, descriptor, retryAfterSeconds, rateLimit);
        this.name = "SpendLimitError";
    }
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
export class FartherShoreRateLimitedError extends FartherShoreApiError {
    /** The semantic {@link FsLimitClass} when this throttle classifies to one
     *  (`rate` / `concurrency` / `adaptive`), else null. */
    limitClass;
    /** The parsed `_fs` deny envelope when present. */
    envelope;
    /** The recommended client reaction (default `backoff_retry` for a throttle). */
    reaction;
    /** Whether the platform or an upstream provider decided the throttle. */
    limitOrigin;
    /** The gateway decision id, when the `_fs` envelope carried one. */
    decisionId;
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "FartherShoreRateLimitedError";
        const env = parseFsDenyEnvelope(body);
        this.envelope = env;
        // Same T13 rule as LimitExceededError: an envelope with an unknown class
        // keeps `.limitClass` null (introspect `.envelope.unknownLimitClass`); only
        // the no-envelope path classifies from the wire code + status.
        this.limitClass = env
            ? env.limitClass
            : classifyFsLimit(code, null, status);
        this.reaction = env?.reaction ?? "backoff_retry";
        this.limitOrigin = env?.limitOrigin ?? "platform";
        this.decisionId = env?.decisionId ?? null;
    }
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
export class ConcurrencyLimitError extends FartherShoreRateLimitedError {
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "ConcurrencyLimitError";
    }
}
/**
 * A {@link FartherShoreRateLimitedError} subclass for a throttle the platform is
 * RELAYING from an upstream PROVIDER (`.limitOrigin === "provider"`) — the cap
 * is the provider's, not a plan limit, so the platform can't raise it; the only
 * affordances are back-off / fallback, never an upgrade. The base class for the
 * 503 adaptive throttle below.
 */
export class ProviderLimitError extends FartherShoreRateLimitedError {
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "ProviderLimitError";
        // A provider-relayed throttle is provider-origin by construction (the
        // envelope, when present, agrees — the code alone is authoritative here).
        this.limitOrigin = "provider";
    }
}
/**
 * A {@link ProviderLimitError} for a `503 provider_throttled` — the ADAPTIVE
 * upstream throttle (an LLM/API provider rate limit) the platform RELAYS. The
 * reaction is `fallback`/`backoff_retry`; `.limitClass` is `adaptive`. Still a
 * retryable throttle (`instanceof FartherShoreRateLimitedError` holds).
 */
export class AdaptiveThrottleError extends ProviderLimitError {
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "AdaptiveThrottleError";
    }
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
export class PermissionDeniedError extends FartherShoreApiError {
    /** The missing `<subject>:<verb>` permission, or null when the deny
     *  envelope didn't name it. */
    permission;
    constructor(status, code, message, body, permission, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "PermissionDeniedError";
        this.permission = permission;
    }
}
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
export class SubjectRequiredError extends FartherShoreApiError {
    /** The subject kind the route requires (`member` | `service`). */
    required;
    constructor(status, code, message, body, required, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "SubjectRequiredError";
        this.required = required;
    }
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
export class SurfaceNotAllowedError extends FartherShoreApiError {
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "SurfaceNotAllowedError";
    }
}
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
export class FartherShoreLifecycleBlockedError extends FartherShoreApiError {
    /** The remediation to point the subscriber at — `restore` (a cancellation can
     *  be reversed) or `billing-portal` (a failed/expired payment must be fixed). */
    suggestedAction;
    constructor(status, code, message, body, suggestedAction, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "FartherShoreLifecycleBlockedError";
        this.suggestedAction = suggestedAction;
    }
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
export class FartherShoreSubscriptionConflictError extends FartherShoreApiError {
    /** Always `restore` — an existing subscription should be restored, not
     *  re-created. */
    suggestedAction = "restore";
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "FartherShoreSubscriptionConflictError";
    }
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
export class FartherShorePlanOfferChangedError extends FartherShoreApiError {
    /** Always `refetch_offers` — refetch the plan offers and re-present the
     *  current price before retrying. */
    suggestedAction = "refetch_offers";
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "FartherShorePlanOfferChangedError";
    }
}
/**
 * A {@link FartherShoreApiError} for a `BILLING_NOT_CONFIGURED` deny — a
 * TRANSIENT onboarding state where the plan's billing is still being set
 * up ("Plan billing is being set up. Please try again in a moment."). The
 * subscriber should see a retry affordance, not a hard error. `.transient` is
 * always true; pair with {@link isBillingNotConfigured} when you only have the
 * caught value.
 */
export class FartherShoreBillingNotConfiguredError extends FartherShoreApiError {
    /** Always true — this is a "setting up, retry shortly" state. */
    transient = true;
    constructor(status, code, message, body, retryAfterSeconds = null, rateLimit = null) {
        super(status, code, message, body, retryAfterSeconds, rateLimit);
        this.name = "FartherShoreBillingNotConfiguredError";
    }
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
export function isBillingNotConfigured(err) {
    if (err instanceof FartherShoreBillingNotConfiguredError)
        return true;
    if (err instanceof FartherShoreApiError) {
        return err.code === "BILLING_NOT_CONFIGURED";
    }
    return false;
}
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
export function parseLimitDescriptor(body) {
    if (!body || typeof body !== "object")
        return null;
    const b = body;
    const nested = b.error && typeof b.error === "object"
        ? b.error
        : null;
    const source = nested && typeof nested.limitCode === "string" ? nested : b;
    if (typeof source.limitCode !== "string" || source.limitCode.length === 0) {
        return null;
    }
    return {
        limitCode: source.limitCode,
        dimension: typeof source.dimension === "string" ? source.dimension : null,
        currentCapacity: typeof source.currentCapacity === "number"
            ? source.currentCapacity
            : null,
    };
}
/** Extract the missing `<subject>:<verb>` from a `permission_denied` deny
 *  envelope. The edge names it under `permission` (preferred) or `_fs.permission`;
 *  returns null when the envelope omits it. */
function parsePermissionKey(body) {
    if (!body || typeof body !== "object")
        return null;
    const direct = body.permission;
    if (typeof direct === "string" && direct.length > 0)
        return direct;
    const fs = body._fs;
    if (fs && typeof fs === "object") {
        const p = fs.permission;
        if (typeof p === "string" && p.length > 0)
            return p;
    }
    return null;
}
/** Wire `code` values that signal a subscription-lifecycle block. The canonical
 *  one is the gateway's `lifecycle_block` constraint code; the alternates cover
 *  core-side payment denials minted on the same intent. */
const LIFECYCLE_BLOCK_CODES = new Set([
    "subscription_inactive",
]);
/** Decide the remediation for a lifecycle block from the deny message: a
 *  cancellation is reversible (`restore`); a failed/expired payment or
 *  suspension needs the billing portal (`billing-portal`, the safe default). The
 *  gateway sends a generic "Subscription not active" message, so a non-cancelled
 *  block falls through to the portal — the action the most-common case (dunning)
 *  needs. */
function lifecycleRemediation(message) {
    return /cancel/i.test(message) ? "restore" : "billing-portal";
}
/** Per-class default reaction when the `_fs` envelope didn't carry one. */
const CLASS_DEFAULT_REACTION = {
    quota: "upgrade",
    spend: "upgrade",
    rate: "backoff_retry",
    concurrency: "queue",
    capacity: "reduce_then_retry",
    adaptive: "fallback",
};
/** The classes a retry of the SAME request can clear (velocity/transient). */
const RETRY_SAFE_CLASSES = new Set([
    "rate",
    "concurrency",
    "adaptive",
]);
/** The classes that mount an upgrade affordance (a plan change resolves
 *  them). Capacity's "use a bigger model / smaller request" is a SEPARATE
 *  affordance — deliberately NOT here. */
const UPGRADE_AFFORDING_CLASSES = new Set(["quota", "spend"]);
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
export function deriveLimitFacet(err) {
    if (!(err instanceof LimitExceededError) &&
        !(err instanceof FartherShoreRateLimitedError)) {
        return null;
    }
    const limitClass = err.limitClass;
    if (limitClass === null)
        return null;
    const env = err.envelope;
    const reaction = env?.reaction ?? CLASS_DEFAULT_REACTION[limitClass];
    const retrySafe = env?.retrySafe ?? RETRY_SAFE_CLASSES.has(limitClass);
    // Only capacity is a `mustModify` block (shrink the request); spend, like
    // quota, is an upgrade affordance (`mustModify:false`) — matching the
    // gateway's emitted `_fs.mustModify`.
    const mustModify = env?.mustModify ?? limitClass === "capacity";
    const limitOrigin = env?.limitOrigin ?? err.limitOrigin;
    // The upgrade affordance is class-gated (quota/spend ONLY) AND platform-origin:
    // provider-relayed caps and subscriber-authored caps cannot be lifted by a
    // Farther Shore plan change. Older envelopes omitted limitOrigin; the error
    // constructors default those to platform, preserving the legacy upgrade path.
    const canUpgrade = UPGRADE_AFFORDING_CLASSES.has(limitClass) && limitOrigin === "platform";
    // Headroom: the LimitExceededError carries reset/remaining/used/limit; the
    // throttle subclass only exposes the rateLimit snapshot + envelope.
    const lee = err instanceof LimitExceededError ? err : null;
    const reset = lee?.reset ??
        (env?.reset !== undefined
            ? new Date(env.reset)
            : (err.rateLimit?.resetAt ?? null));
    const remaining = lee?.remaining ?? env?.remaining ?? err.rateLimit?.remaining ?? null;
    const used = lee?.used ?? env?.used ?? null;
    const limit = lee?.limit ?? env?.limit ?? null;
    return {
        limitClass,
        reaction,
        limitOrigin,
        retrySafe,
        mustModify,
        canUpgrade,
        reset,
        remaining,
        used,
        limit,
        decisionId: env?.decisionId ?? err.decisionId,
    };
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
export function deriveObservedLimitDeny(err, now = () => Date.now()) {
    if (!(err instanceof LimitExceededError) &&
        !(err instanceof FartherShoreRateLimitedError)) {
        return null;
    }
    const env = err.envelope;
    const lee = err instanceof LimitExceededError ? err : null;
    const reset = lee?.reset ??
        (env?.reset !== undefined
            ? new Date(env.reset)
            : (err.rateLimit?.resetAt ?? null));
    return {
        limitClass: err.limitClass,
        ...(env?.unknownLimitClass !== undefined
            ? { unknownLimitClass: env.unknownLimitClass }
            : {}),
        reaction: err.reaction,
        limitOrigin: err.limitOrigin,
        providerReason: env?.providerReason ?? null,
        reset,
        remaining: lee?.remaining ?? env?.remaining ?? err.rateLimit?.remaining ?? null,
        limit: lee?.limit ?? env?.limit ?? null,
        status: err.status,
        code: err.code,
        decisionId: err.decisionId,
        observedAt: now(),
    };
}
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
export function makeApiError(status, code, message, body, headers) {
    const retryAfterSeconds = parseRetryAfterSeconds(headers?.get("retry-after") ?? null);
    const rateLimit = parseRateLimit(headers ?? null);
    // (1) Limit/upgrade affordance — a descriptor on a limit status mints a
    // LimitExceededError (or the more specific 413/spend subclass). The gate is
    // the contracts taxonomy: `isDenyLimitStatus(status)` ≡ DENY_LIMIT_STATUSES
    // (402/403/413/429) — NO inline status spelling, so this gate can never drift
    // from the canonical set (the drift-guard test binds the mirror to contracts).
    // Wins over the throttle subclass so a descriptor-bearing 429 stays the more
    // specific LimitExceededError. Dispatch to the exact subclass off status +
    // the derived limitClass:
    //   • 413              → RequestTooLargeError  (capacity, mustModify)
    //   • 402 + spend class → SpendLimitError       (credit / spend cap)
    //   • otherwise         → LimitExceededError    (quota / rate / resource)
    // Enter the limit-error dispatch on a DENY_LIMIT_STATUS when the wire carries
    // EITHER a `limitCode` descriptor OR a self-describing `_fs` envelope with a
    // KNOWN class. The canonical platform capacity 413 and the provider re-stamps
    // of spend/quota/capacity carry an `_fs` envelope but DELIBERATELY no
    // `limitCode`, so a descriptor-only gate would drop them to a plain
    // FartherShoreApiError (losing the subclass + `.limitClass`/`.mustModify`).
    const descriptor = parseLimitDescriptor(body);
    const envelope = parseFsDenyEnvelope(body);
    if ((descriptor || envelope?.limitClass) && isDenyLimitStatus(status)) {
        const limitClass = envelope?.limitClass ??
            (descriptor ? classifyFsLimit(code, descriptor.limitCode, status) : null);
        // Synthesize a descriptor when no `limitCode` rode the wire — the subclasses
        // read the authoritative class/mustModify off the body's `_fs`, so a
        // limitCode-less descriptor still mints the right subclass with headroom.
        const limitDescriptor = descriptor ?? {
            limitCode: "",
            dimension: envelope?.metric ?? null,
            currentCapacity: envelope?.limit ?? null,
        };
        // T7 — concurrency saturation is a throughput throttle (429 = "wait for a
        // slot"), NOT a plan-limit block: it must surface as the RETRYABLE
        // ConcurrencyLimitError in (6), never a non-retryable LimitExceededError.
        // Fall through to (6); every other limit class stays a LimitExceededError.
        if (limitClass !== "concurrency") {
            if (status === 413 || limitClass === "capacity") {
                return new RequestTooLargeError(status, code, message, body, limitDescriptor, retryAfterSeconds, rateLimit);
            }
            if (status === 402 && limitClass === "spend") {
                return new SpendLimitError(status, code, message, body, limitDescriptor, retryAfterSeconds, rateLimit);
            }
            return new LimitExceededError(status, code, message, body, limitDescriptor, retryAfterSeconds, rateLimit);
        }
    }
    // (2b) Managed-RBAC permission deny — 403 + permission_denied, carrying the
    // missing `<subject>:<verb>` (when the envelope names it). The RBAC axis:
    // WHO you are, never an upsell.
    if (status === 403 && code === "permission_denied") {
        return new PermissionDeniedError(status, code, message, body, parsePermissionKey(body), retryAfterSeconds, rateLimit);
    }
    // (2c) Route subject-kind requirement (consumer-principal D2) — 403 +
    // member_subject_required / service_subject_required, from a route's
    // requireMember()/requireService(). The SUBJECT axis: the wrong KIND of
    // credential, not a missing permission — carry `.required` so a portal renders
    // the fix without string-matching the envelope.
    if (status === 403 &&
        (code === "member_subject_required" || code === "service_subject_required")) {
        return new SubjectRequiredError(status, code, message, body, code === "member_subject_required" ? "member" : "service", retryAfterSeconds, rateLimit);
    }
    // (2d) Route surface exclusion — the caller used a surface the route does
    // not expose. This is not a missing permission.
    if (status === 403 && code === "surface_not_allowed") {
        return new SurfaceNotAllowedError(status, code, message, body, retryAfterSeconds, rateLimit);
    }
    // (3) Lifecycle block — the gateway `lifecycle_block` constraint denies an
    // inactive subscription (403 subscription_inactive). Suggest restore vs
    // billing-portal from the message hint.
    if (LIFECYCLE_BLOCK_CODES.has(code)) {
        return new FartherShoreLifecycleBlockedError(status, code, message, body, lifecycleRemediation(message), retryAfterSeconds, rateLimit);
    }
    // (4a) Plan offer changed — checkout/onboarding returns 409
    // PLAN_OFFER_CHANGED when the caller's `offerFingerprint` is stale (the
    // plan's economics changed since the offer was rendered); the remedy is
    // getPlanOffers() → re-present → retry with the fresh fingerprint.
    if (status === 409 && code === "PLAN_OFFER_CHANGED") {
        return new FartherShorePlanOfferChangedError(status, code, message, body, retryAfterSeconds, rateLimit);
    }
    // (4) Subscription conflict — onboarding/restore returns 409 INVALID_STATE
    // ("already have a subscription"); the remedy is restoreSubscription().
    if (status === 409 && code === "INVALID_STATE") {
        return new FartherShoreSubscriptionConflictError(status, code, message, body, retryAfterSeconds, rateLimit);
    }
    // (5) Transient billing-not-configured — onboarding's "setting up, retry"
    // state. Recognized by code (status varies: 400 onboarding / 402 elsewhere).
    if (code === "BILLING_NOT_CONFIGURED") {
        return new FartherShoreBillingNotConfiguredError(status, code, message, body, retryAfterSeconds, rateLimit);
    }
    // (6) Throttle/retryable — status 429 or a retryable deny code (the 503-family
    // throttles). Never a LimitExceededError (their gate excludes 503). Dispatch
    // the two distinct 503 throttle classes off the wire code so a caller can
    // catch the specific reaction:
    //   • provider_throttled        → AdaptiveThrottleError (provider-origin)
    //   • concurrency_limit_exceeded → ConcurrencyLimitError (queue/drain)
    //   • otherwise                  → FartherShoreRateLimitedError (rate/transient)
    if (status === 429 || isRetryableDenyCode(code)) {
        if (code === "provider_throttled") {
            return new AdaptiveThrottleError(status, code, message, body, retryAfterSeconds, rateLimit);
        }
        if (code === "concurrency_limit_exceeded") {
            return new ConcurrencyLimitError(status, code, message, body, retryAfterSeconds, rateLimit);
        }
        return new FartherShoreRateLimitedError(status, code, message, body, retryAfterSeconds, rateLimit);
    }
    // (7) Direct-URL secure-fetch (`fs.fetch`) deny — project the gateway's
    // secret-inject wire code (`host_not_allowed` / `api_key_cannot_use_secret_inject`
    // / `upstream_*`) onto a stable SDK `.code` so a builder catches a MEANINGFUL
    // FartherShoreApiError rather than a bare 403/502. Still a FartherShoreApiError
    // (these are not limit/upgrade affordances), only with the typed code.
    const secureFetchCode = mapSecureFetchErrorCode(code);
    if (secureFetchCode) {
        return new FartherShoreApiError(status, secureFetchCode, message, body, retryAfterSeconds, rateLimit);
    }
    return new FartherShoreApiError(status, code, message, body, retryAfterSeconds, rateLimit);
}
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
export const FS_SECURE_FETCH_ERROR_CODES = {
    VARIABLE_NOT_ALLOWED_HOST: "VARIABLE_NOT_ALLOWED_HOST",
    MACHINE_KEY_FORBIDDEN: "MACHINE_KEY_FORBIDDEN",
    UPSTREAM_ERROR: "UPSTREAM_ERROR",
};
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
export function mapSecureFetchErrorCode(code) {
    if (code === "host_not_allowed")
        return "VARIABLE_NOT_ALLOWED_HOST";
    if (code === "api_key_cannot_use_secret_inject")
        return "MACHINE_KEY_FORBIDDEN";
    if (code.startsWith("upstream_"))
        return "UPSTREAM_ERROR";
    return null;
}
/** HTTP statuses that are transient by their NATURE (not by deny code) and so
 *  are safe to auto-retry on a read (GET) regardless of `code`: the
 *  throttle (429) and the dependency/gateway faults (502/503/504). */
const TRANSIENT_RETRY_STATUSES = new Set([
    429, 502, 503, 504,
]);
/** The `_fs.reaction` values that DECLARE a retry of the same request is safe.
 *  These are the only reactions that license an automatic retry — every other
 *  reaction (`upgrade`/`reduce_then_retry`/`queue`/`none`) needs a caller-side
 *  remedy, not a blind replay. `queue` is deliberately excluded: it means "your
 *  request is parked, don't resend", not "resend after a wait". */
const RETRY_SAFE_REACTIONS = new Set(["backoff_retry", "wait_then_retry", "fallback"]);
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
export function isRetryable(err) {
    if (err instanceof FartherShoreNetworkError)
        return true;
    // T10 — an `_fs` envelope is authoritative for any limit-deny error. Consult
    // the reaction/retrySafe signal instead of inferring from the status code.
    const envelope = err instanceof LimitExceededError ||
        err instanceof FartherShoreRateLimitedError
        ? err.envelope
        : null;
    if (envelope) {
        return RETRY_SAFE_REACTIONS.has(envelope.reaction) || envelope.retrySafe;
    }
    // No envelope: the throttle subclass is retryable by construction, else the
    // transient-status / retryable-code heuristics.
    if (err instanceof FartherShoreRateLimitedError)
        return true;
    if (err instanceof FartherShoreApiError) {
        return (TRANSIENT_RETRY_STATUSES.has(err.status) || isRetryableDenyCode(err.code));
    }
    return false;
}
/**
 * Checks whether a caught error is a rate limit or throttle you should back off
 * on.
 *
 * @param err - Any caught value.
 * @returns `true` for a {@link FartherShoreRateLimitedError} or any
 *   {@link FartherShoreApiError} with status `429`.
 * @category Errors
 */
export function isThrottled(err) {
    if (err instanceof FartherShoreRateLimitedError)
        return true;
    if (err instanceof FartherShoreApiError)
        return err.status === 429;
    return false;
}
/** A network-level failure (DNS, connection, CORS, abort). */
export class FartherShoreNetworkError extends FartherShoreError {
    cause;
    constructor(message, cause) {
        super(message);
        this.name = "FartherShoreNetworkError";
        this.cause = cause;
    }
}
/** Thrown when a request was aborted (e.g. a React hook unmounted or its deps
 *  changed before the request resolved). Callers/hooks should ignore it. */
export class FartherShoreAbortError extends FartherShoreError {
    constructor(message = "Request aborted") {
        super(message);
        this.name = "FartherShoreAbortError";
    }
}
/** Thrown when the client is used before `bootstrap()` has resolved the product
 *  it needs (e.g. a per-product call with no configured businessId). */
export class FartherShoreNotReadyError extends FartherShoreError {
    constructor(message) {
        super(message);
        this.name = "FartherShoreNotReadyError";
    }
}
/** A portal resolved to another business/environment instance. Reconstruct the
 * client before continuing; retrying this bound client cannot change its scope. */
export class FartherShorePortalAuthorityChangedError extends FartherShoreNotReadyError {
    code = "PORTAL_AUTHORITY_CHANGED";
    constructor() {
        super("This portal changed. Reload the page to continue.");
        this.name = "FartherShorePortalAuthorityChangedError";
    }
}
/** Thrown at client construction for invalid/missing config (e.g. no `coreUrl`,
 *  no global `fetch`). `cause` carries a developer diagnostic when the message
 *  is visitor-facing copy. */
export class FartherShoreConfigError extends FartherShoreError {
    cause;
    constructor(message, cause) {
        super(message);
        this.name = "FartherShoreConfigError";
        this.cause = cause;
    }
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
export function toPublicMessage(err, fallback = FS_PUBLIC_ERROR_COPY.generic) {
    if (err instanceof FartherShorePortalAuthorityChangedError)
        return "This portal changed. Reload the page to continue.";
    if (err instanceof FartherShoreApiError) {
        if (err.status === 401)
            return FS_PUBLIC_ERROR_COPY.signInAgain;
        if (err.status >= 400 && err.status < 500) {
            const message = err.message.trim();
            return message && message !== statusOnlyErrorMessage(err.status)
                ? message
                : fallback;
        }
        return fallback;
    }
    if (err instanceof FartherShoreNetworkError) {
        return FS_PUBLIC_ERROR_COPY.connection;
    }
    if (err instanceof FartherShoreConfigError) {
        return FS_PUBLIC_ERROR_COPY.portalUnavailable;
    }
    return fallback;
}
