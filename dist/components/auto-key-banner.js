"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
// AutoKeyBanner — the zero-prop reveal for the one-time auto-created onboarding
// API key (W8.4). The key secret is auto-stashed by `fs.plans.subscribe()` /
// `fs.plans.startOnboarding()` on a successful free-plan activation (see
// resources/plans.ts) — the developer wires NOTHING. Mount this once in the
// onboarding/dashboard composite; it peeks the stashed secret ONCE, shows it,
// and clears it on dismiss so it is never re-shown on a later visit.
//
// Self-managed: zero props (a `className` override is the only knob). Renders
// null when nothing is stashed (the common case), so it is safe to always mount.
//
// Why a peek-once-then-clear store (not a prop): the secret is shown EXACTLY
// once and must survive a StrictMode double-render / remount without being eaten,
// so the store is internal and this banner is the only consumer.
import { useEffect, useState } from "react";
import { peekAutoApiKey, clearAutoApiKey } from "../auto-key.js";
import { useFartherShore } from "../react/provider.js";
import { cx } from "./_internal.js";
import { refocusAfterRemoval } from "./parts/confirm-focus.js";
/**
 * Shows the API key that was created automatically when a customer activated
 * a free plan, exactly once. It renders nothing when there is no new key, so
 * you can always mount it on your dashboard or onboarding page. Dismissing it
 * clears the key for good.
 *
 * @param props - Optional heading and class name.
 * @category Auth
 * @example Mount it at the top of the dashboard
 * ```tsx
 * import {
 *   ApiKeysPanel,
 *   AutoKeyBanner,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function DashboardPage() {
 *   return (
 *     <>
 *       <AutoKeyBanner />
 *       <ApiKeysPanel />
 *     </>
 *   );
 * }
 * ```
 */
export function AutoKeyBanner({ className, title = "Your API key", } = {}) {
    // Peek (do NOT clear) on mount so a StrictMode double-render / remount can't
    // consume the one showing. Clearing is the explicit dismiss step below.
    const { context } = useFartherShore();
    const { businessId, environmentId } = context;
    const [reveal, setReveal] = useState(null);
    useEffect(() => {
        setReveal({
            context,
            businessId,
            environmentId,
            secret: peekAutoApiKey(context),
        });
    }, [context, businessId, environmentId]);
    const secret = reveal?.context === context &&
        reveal.businessId === businessId &&
        reveal.environmentId === environmentId
        ? reveal.secret
        : null;
    if (!secret)
        return null;
    return (_jsxs("div", { className: cx("fs-secret", className), role: "status", "aria-live": "polite", children: [_jsxs("div", { className: "fs-secret__label", children: [title, " \u2014 copy it now, it is shown only once."] }), _jsx("code", { className: "fs-secret__value", children: secret }), _jsx("button", { type: "button", className: "fs-linkbtn fs-secret__dismiss", onClick: (event) => {
                    refocusAfterRemoval(event.currentTarget);
                    clearAutoApiKey(context); // consume: shown once, never re-shown.
                    setReveal(null);
                }, children: "Dismiss" })] }));
}
