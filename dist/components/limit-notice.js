"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
// Fix #10 — <LimitNotice>: the ONE central matrix component that renders a
// caught limit deny with DISTINCT copy + indicator per LimitClass. It composes
// the pure facet (useLimitState → deriveLimitFacet) with the live cooldown
// (useCooldown over Retry-After + reset), so the six classes each surface their
// own remediation:
//
//   quota   → "you've hit your plan's quota"  + <UpgradePrompt>  (upgrade); a
//             usage limit the customer set gets its own copy and no prompt
//   spend   → "you're out of credit" + <UpgradePrompt>; a spending limit the
//             customer set, on one member or service account or on the whole
//             account, gets its own copy, with no upgrade prompt because a plan
//             change cannot lift it
//   rate    → "slow down" + live cooldown                 (back off)
//   concurrency → "too many in flight" + retry hint       (queue/drain)
//   capacity → "this request is too large" + reduce hint  (mustModify)
//   adaptive → "the provider is throttling us" + cooldown  (fallback)
//
// The UpgradePrompt is mounted ONLY for quota/spend (facet.canUpgrade) — a
// capacity ceiling's "use a smaller request / bigger model" is a SEPARATE
// affordance, never an upgrade. Self-managed under <FartherShoreRoot>; pass the
// caught error. Renders null when `error` is not a usage-limit deny.
import { LimitExceededError, } from "../errors/index.js";
import { useLimitState, useCooldown } from "../react/use-limits.js";
import { cx } from "./_internal.js";
import { makeSafe } from "./safe.js";
import { UpgradePrompt } from "./upgrade-prompt.js";
import { FS_DENY_CODES } from "../deny-codes.js";
/** Per-class display copy + an indicator label the matrix renders. */
const ACTOR_SPEND_COPY = {
    title: "Spending limit reached",
    indicator: "Spending limit",
    body: "You’ve reached the spending limit an admin set for you this period. Ask an admin of your organization to raise it, or wait for the next period.",
};
const ACCOUNT_SPEND_COPY = {
    ...ACTOR_SPEND_COPY,
    body: "Your account has reached the spending limit your organization set for this period. Raise the limit, or wait for the next period.",
};
const SUBSCRIBER_USAGE_COPY = {
    title: "Usage limit reached",
    indicator: "Usage limit",
    body: "You’ve reached a usage limit your organization set for this period. Raise the limit, or wait for the next period.",
};
const CLASS_COPY = {
    quota: {
        title: "You’ve reached your plan’s limit",
        indicator: "Quota reached",
        body: "You’ve used up the included allowance for this period. Upgrade to raise the cap, or wait for it to reset.",
    },
    spend: {
        title: "You’re out of credit",
        indicator: "Funding",
        body: "This request would exceed available funding. Change plan or add funding to continue.",
    },
    rate: {
        title: "You’re going too fast",
        indicator: "Rate limited",
        body: "You’ve hit the request-rate limit. Slow down and retry shortly.",
    },
    concurrency: {
        title: "Too many requests in flight",
        indicator: "At capacity",
        body: "Too many requests are running at once. They’ll go through as the current ones finish.",
    },
    capacity: {
        title: "This request is too large",
        indicator: "Request too large",
        body: "The request exceeds the per-request size limit. Reduce it (fewer tokens / a smaller payload) and try again — retrying it unchanged won’t help.",
    },
    adaptive: {
        title: "The provider is throttling us",
        indicator: "Upstream throttle",
        body: "An upstream provider is temporarily rate-limiting us. Retry shortly, or fall back to an alternate path.",
    },
};
function CooldownLine({ retryAfterSeconds, resetAt, }) {
    // Retry-After (relative) wins; otherwise count down to the reset instant.
    const { secondsRemaining, active } = useCooldown({
        retryAfterSeconds,
        resetAt,
    });
    if (!active)
        return null;
    return (_jsxs("p", { className: "fs-muted fs-card__note", role: "status", "aria-live": "polite", children: ["Retry in ", secondsRemaining, "s"] }));
}
/** A limit the customer set is theirs to raise: no plan change lifts it. */
function noticeCopy(facet, code) {
    if (facet.limitOrigin !== "subscriber")
        return CLASS_COPY[facet.limitClass];
    if (facet.limitClass === "quota")
        return SUBSCRIBER_USAGE_COPY;
    if (facet.limitClass !== "spend")
        return CLASS_COPY[facet.limitClass];
    if (code === FS_DENY_CODES.actor_spend_threshold_reached) {
        return ACTOR_SPEND_COPY;
    }
    return ACCOUNT_SPEND_COPY;
}
/** @param props - The caught error and an optional class name. */
function LimitNoticeImpl({ error, className }) {
    const facet = useLimitState(error);
    if (!facet)
        return null;
    const copy = noticeCopy(facet, error.code);
    const envelope = error.envelope;
    const subscriberGuidance = facet.limitOrigin === "subscriber"
        ? (envelope?.userAction ?? envelope?.devAction ?? null)
        : null;
    // The Retry-After hint from the underlying error (the facet is
    // transport-agnostic; the cooldown also has the absolute reset to fall on).
    const retryAfterSeconds = typeof error?.retryAfterSeconds ===
        "number"
        ? error.retryAfterSeconds
        : null;
    return (_jsxs("section", { className: cx("fs-card", `fs-limit-notice--${facet.limitClass}`, className), "data-limit-class": facet.limitClass, children: [_jsxs("div", { className: "fs-card__head", children: [_jsx("h3", { className: "fs-card__title", children: copy.title }), _jsx("span", { className: "fs-badge", "aria-hidden": "true", children: copy.indicator })] }), _jsx("p", { children: copy.body }), subscriberGuidance && (_jsx("p", { className: "fs-muted fs-card__note", children: subscriberGuidance })), (facet.remaining !== null || facet.limit !== null) && (_jsxs("p", { className: "fs-muted fs-card__note", children: [facet.remaining !== null ? `${facet.remaining} remaining` : "", facet.remaining !== null && facet.limit !== null ? " · " : "", facet.limit !== null ? `limit ${facet.limit}` : ""] })), (facet.retrySafe || facet.reset !== null) && (_jsx(CooldownLine, { retryAfterSeconds: retryAfterSeconds, resetAt: facet.reset })), facet.canUpgrade && error instanceof LimitExceededError && (_jsx(UpgradePrompt, { error: error }))] }));
}
/**
 * Explains a usage-limit denial you caught, with wording and next steps for
 * the kind of limit: plan quota, funding, rate limit, too many concurrent
 * requests, a request that is too large, or an upstream provider throttling.
 * Pass it the error; anything that is not a usage-limit denial renders
 * nothing.
 *
 * It shows the remaining headroom and limit when the denial includes them,
 * a live "Retry in Ns" countdown for limits that reset, and an upgrade
 * prompt only for quota and spend limits the platform decided, so an admin's
 * spending limit on a member or service account never offers one.
 *
 * @category Usage
 * @example Show why a request was refused
 * ```tsx
 * import { LimitNotice } from "@farthershore/farthershore-js/components";
 *
 * declare const lastError: unknown;
 *
 * export function ForecastResult() {
 *   return (
 *     <section>
 *       <LimitNotice error={lastError} />
 *     </section>
 *   );
 * }
 * ```
 */
export const LimitNotice = makeSafe("Limit notice", LimitNoticeImpl);
