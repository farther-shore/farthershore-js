export interface FsChoosePlanPromptProps {
    /** Link to your plan picker. */
    href?: string;
    /** Called when "Choose a plan" is clicked, so your router can navigate.
     *  With `href` it handles plain left-clicks only; without `href` the
     *  prompt renders a button. */
    onChoosePlan?: () => void;
    /** The action that needs a plan, such as "create API keys". It appears in
     *  the title: "Pick a plan to create API keys". */
    action?: string;
    /** Appended to the card root. */
    className?: string;
}
/** @param props - Plan-picker navigation, action text, and class name. */
declare function FsChoosePlanPromptImpl({ href, onChoosePlan, action, className, }?: FsChoosePlanPromptProps): import("react").JSX.Element;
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
export declare const FsChoosePlanPrompt: typeof FsChoosePlanPromptImpl;
export {};
