import { type ReactNode } from "react";
export interface OnboardingViewProps {
    /** Your app, rendered once the customer's account has loaded. */
    children?: ReactNode;
    /** Rendered when the account loads with no customer context, for example
     *  when signed out. Customers without a plan still see `children`. Pass a
     *  function to receive a `refetch` that reloads the account.
     *  Defaults to `null`. */
    signedOut?: ReactNode | ((context: {
        refetch: () => void;
    }) => ReactNode);
    /** Appended to the transient-state card root. */
    className?: string;
    /**
     * Heading for the "billing is still being set up" card.
     * @default "Setting up your account"
     */
    title?: string;
    /**
     * Set when the customer has just returned from a paid checkout: shows
     * "Confirming your access" until the new plan is active, then removes the
     * `fs-checkout` query parameter from the URL. `FartherShoreRoot` sets this
     * for you.
     * @default false
     */
    reconcileCheckout?: boolean;
    /** Called once a checkout return has been handled (whether or not access
     *  was confirmed in time). Clear your own checkout marker here so a later
     *  organization switch does not repeat it. */
    onCheckoutReturnConsumed?: () => void;
}
/**
 * Holds your app until the customer's account is ready, and covers the
 * short-lived states after sign-up or checkout. While billing is still being
 * set up it shows a "Setting up your account" card with a Retry button; after
 * a plan becomes active it shows "Confirming your access" until requests
 * will succeed. Other load errors show a message with Retry.
 *
 * `FartherShoreRoot` already wraps your app in it. Mount it yourself only
 * when you build your own root or want the same handling inside one page.
 *
 * @param props - Your app, the signed-out fallback, and checkout-return
 *   handling.
 * @category Billing
 * @example Gate a custom root's content
 * ```tsx
 * import type { ReactNode } from "react";
 * import {
 *   FsSignInButton,
 *   OnboardingView,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function AccountGate({ children }: { children: ReactNode }) {
 *   return (
 *     <OnboardingView signedOut={<FsSignInButton />}>{children}</OnboardingView>
 *   );
 * }
 * ```
 */
export declare function OnboardingView({ children, signedOut, className, title, reconcileCheckout, onCheckoutReturnConsumed, }?: OnboardingViewProps): import("react").JSX.Element;
