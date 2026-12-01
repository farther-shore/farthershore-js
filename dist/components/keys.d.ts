export interface ApiKeysPanelProps {
    /** Appended to the root element. */
    className?: string;
    /** Link to your plans page. Pass this or `onChoosePlan` to show a
     *  "Choose a plan" button to a customer without a plan; with neither, the
     *  prompt shows no button. */
    choosePlanHref?: string;
    /** Called when "Choose a plan" is clicked, so your router can navigate.
     *  With `choosePlanHref` it handles plain left-clicks only; without it the
     *  prompt renders a button. */
    onChoosePlan?: () => void;
}
/** @param props - Optional class name and plan-picker navigation. */
declare function ApiKeysPanelImpl({ className, choosePlanHref, onChoosePlan, }?: ApiKeysPanelProps): import("react").JSX.Element;
/**
 * Lets customers create, rotate and revoke API keys in two sections: personal
 * keys that act as the signed-in member, and service accounts owned by the
 * organization that keep working when a member leaves. A new secret is shown
 * once, with a copy button.
 *
 * A customer without a plan sees a plan prompt instead. To give that prompt a
 * "Choose a plan" button, pass `choosePlanHref` or `onChoosePlan`; with no
 * props it shows no button. The button appears only when the customer can
 * choose a plan (a suspended customer sees "Access paused").
 *
 * Admins can create a personal key for another member, and when the
 * organization uses roles, the create form lets you limit a key's
 * permissions. Controls a member may not use are disabled; only the "for
 * another member" picker and the service-accounts section are hidden from
 * members without access to them. The component checks the `api_keys_panel`
 * access setting itself.
 *
 * @category Auth
 * @example Keys page
 * ```tsx
 * import {
 *   ApiKeysPanel,
 *   AutoKeyBanner,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 *
 * export function KeysPage() {
 *   return (
 *     <main>
 *       <h1>API keys</h1>
 *       <AutoKeyBanner />
 *       <ApiKeysPanel
 *         choosePlanHref="/plans"
 *         onChoosePlan={() => navigate("/plans")}
 *       />
 *     </main>
 *   );
 * }
 * ```
 */
export declare const ApiKeysPanel: typeof ApiKeysPanelImpl;
export {};
