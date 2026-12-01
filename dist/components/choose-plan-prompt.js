"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Optional plan selection, or an inline explanation when an action needs a
// plan. The host owns navigation; this card never replaces surrounding content.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT of the public `Plans` choose-prompt
// parts, and nothing more (enforced by __tests__/plans-wiring.test.ts).
// HEADLESS: stable fs-* hooks, no CSS or router dependency.
import { Plans } from "./parts/plans.js";
import { makeSafe } from "./safe.js";
/** @param props - Plan-picker navigation, action text, and class name. */
function FsChoosePlanPromptImpl({ href, onChoosePlan, action, className, } = {}) {
    return (_jsxs(Plans.ChoosePrompt, { href: href, onChoosePlan: onChoosePlan, action: action, className: className, children: [_jsx("div", { className: "fs-card__head", children: _jsx(Plans.ChooseTitle, {}) }), _jsx(Plans.ChooseMessage, {}), _jsx(Plans.ChooseLink, {}), _jsx(Plans.ChooseButton, {})] }));
}
/**
 * A card asking a customer without a plan to choose one. It renders nothing
 * once the customer has access, and adapts its text when their plan has
 * ended or their access is paused. The "Choose a plan" button appears only
 * when you pass `href` or `onChoosePlan`, and only if the customer may choose
 * a plan.
 *
 * @category Billing
 * @example Explain why a settings page is empty
 * ```tsx
 * import { FsChoosePlanPrompt } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 *
 * export function NotificationsPage() {
 *   return (
 *     <FsChoosePlanPrompt
 *       action="manage notifications"
 *       href="/plans"
 *       onChoosePlan={() => navigate("/plans")}
 *     />
 *   );
 * }
 * ```
 */
export const FsChoosePlanPrompt = makeSafe("Choose a plan", FsChoosePlanPromptImpl);
