/**
 * Checks whether the subscriber has an active plan, which subscription-scoped
 * actions require. Browsing the portal itself does not need a plan.
 *
 * A subscription that has been cancelled keeps its plan but no longer counts
 * as active.
 *
 * @param subscriber - The current subscriber, or `null`/`undefined` when not
 *   loaded or signed out.
 * @returns `true` when the subscriber's status is `ACTIVE`, they are on a
 *   plan, and the subscription is not cancelled.
 * @category Billing
 */
export function hasPortalAccess(subscriber) {
    if (!subscriber)
        return false;
    if (subscriber.status?.toUpperCase() !== "ACTIVE")
        return false;
    if (!subscriber.compiledPlanId)
        return false;
    // Ended subscriptions retain their pinned plan but no active entitlement.
    return (subscriber.subscriptionLifecycle ?? "").toUpperCase() !== "CANCELLED";
}
/**
 * Checks whether the signed-in member may choose a plan for the selected
 * organization. The platform decides this; the SDK only reads it.
 *
 * @param subscriber - The current subscriber, or `null`/`undefined` when not
 *   loaded or signed out.
 * @returns `true` only when the subscriber's `planChoiceAllowed` is `true`.
 * @category Billing
 */
export function canChoosePlan(subscriber) {
    return subscriber?.planChoiceAllowed === true;
}
export function humanizeSubscriberStatus(status) {
    if (!status?.trim())
        return "Unknown";
    return status
        .trim()
        .split(/[_\s]+/)
        .filter(Boolean)
        .map((word, index) => {
        const lower = word.toLowerCase();
        return index === 0
            ? lower.charAt(0).toUpperCase() + lower.slice(1)
            : lower;
    })
        .join(" ");
}
function formatDateLabel(value) {
    if (!value)
        return "";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime()))
        return "";
    return ` on ${parsed.toLocaleDateString()}`;
}
export function getScheduledTransitionCopy(transition) {
    if (!transition || typeof transition.kind !== "string")
        return null;
    const kind = transition.kind.toUpperCase();
    const transitionOn = formatDateLabel(transition.effectiveAt);
    const targetName = transition.planName || "your selected plan";
    switch (kind) {
        case "CANCEL":
            return {
                kind,
                isPendingCancellation: true,
                statusLabel: `Cancellation scheduled${transitionOn}`,
                statusSubtext: `Your access remains on ${targetName} until then.`,
            };
        case "UPGRADE":
            return {
                kind,
                isPendingCancellation: false,
                statusLabel: `Upgrade scheduled${transitionOn}`,
                statusSubtext: `You will upgrade to ${targetName}${transitionOn || " when scheduled"}.`,
            };
        case "DOWNGRADE":
            return {
                kind,
                isPendingCancellation: false,
                statusLabel: `Downgrade scheduled${transitionOn}`,
                statusSubtext: `You will downgrade to ${targetName}${transitionOn || " when scheduled"}.`,
            };
        case "SIDEGRADE":
            return {
                kind,
                isPendingCancellation: false,
                statusLabel: `Sidegrade scheduled${transitionOn}`,
                statusSubtext: `You will move to ${targetName}${transitionOn || " when scheduled"}.`,
            };
        default:
            return {
                kind,
                isPendingCancellation: false,
                statusLabel: `Plan transition scheduled${transitionOn}`,
                statusSubtext: `You will move to ${targetName}${transitionOn || " when scheduled"}.`,
            };
    }
}
export function getSubscriberPromoCopy(promo) {
    if (!promo?.code || !promo.kind)
        return null;
    const months = Number.isFinite(promo.durationMonths)
        ? Math.max(0, promo.durationMonths)
        : 0;
    const monthLabel = `month${months === 1 ? "" : "s"}`;
    let discount;
    switch (promo.kind) {
        case "percent_off":
            discount = `${promo.amount ?? 0}% off`;
            break;
        case "amount_off":
            discount = `$${((promo.amount ?? 0) / 100).toFixed(2)} off`;
            break;
        case "free_months":
            discount = `${months} free ${monthLabel}`;
            break;
        default:
            discount = "Promotion applied";
    }
    const expiry = formatDateLabel(promo.activeUntil).replace(/^ on /, " Ends ");
    return {
        title: `Promo code ${promo.code} applied`,
        detail: `${discount} for ${months} ${monthLabel}.${expiry ? `${expiry}.` : ""}`,
    };
}
export function getSubscriberStatusPresentation(subscriber, resolvedPlanName) {
    if (!subscriber.compiledPlanId &&
        (subscriber.subscriptionLifecycle ?? "").toUpperCase() !== "CANCELLED") {
        return {
            planName: "No plan",
            statusLabel: subscriber.status?.toUpperCase() === "SUSPENDED" ? "Suspended" : "",
            statusSubtext: null,
            pendingCancellation: false,
            scheduledTransition: null,
            promo: null,
        };
    }
    const scheduledTransition = getScheduledTransitionCopy(subscriber.scheduledTransition);
    const pendingCancellation = subscriber.cancelAtPeriodEnd === true ||
        scheduledTransition?.isPendingCancellation === true;
    const rawLifecycle = subscriber.subscriptionLifecycle ?? subscriber.status ?? null;
    return {
        planName: resolvedPlanName || subscriber.planKey || "—",
        statusLabel: scheduledTransition?.statusLabel ??
            (pendingCancellation
                ? "Cancellation pending"
                : humanizeSubscriberStatus(rawLifecycle)),
        statusSubtext: scheduledTransition?.statusSubtext ??
            (pendingCancellation
                ? "Your subscription is scheduled to cancel."
                : null),
        pendingCancellation,
        scheduledTransition,
        promo: getSubscriberPromoCopy(subscriber.activePromo),
    };
}
