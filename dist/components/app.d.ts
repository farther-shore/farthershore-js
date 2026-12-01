import { type ReactNode } from "react";
import type { Bootstrap } from "../types.js";
import { type FsClerkConfig } from "./auth.js";
/**
 * The whole default portal in one tag: a landing page with pricing and
 * sign-in for signed-out visitors, and an account dashboard for signed-in
 * customers. Use the standalone components instead when you want your own
 * layout.
 *
 * It renders inside the same boot gate and shell as `FartherShoreRoot`, so
 * the favicon, splash screen, load-error view, crash boundary and the
 * preview/test environment badge are included. Mount it under a
 * `FartherShoreProvider`. Styling comes from your own CSS.
 *
 * `renderDashboard` replaces the built-in signed-in card stack with your own
 * view, still inside the resolved business and sign-in context.
 *
 * @param props - Optional sign-in connection and dashboard override.
 * @category Layout
 * @example Replace the signed-in dashboard with your own
 * ```tsx
 * import type { FartherShoreClient } from "@farthershore/farthershore-js";
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import {
 *   FartherShoreApp,
 *   UsageCard,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare const client: FartherShoreClient;
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <FartherShoreApp
 *         renderDashboard={(boot) => (
 *           <main>
 *             <h1>{boot.branding.displayName}</h1>
 *             <UsageCard />
 *           </main>
 *         )}
 *       />
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 */
export declare function FartherShoreApp({ clerk, renderDashboard, }: {
    /** The hosted sign-in connection (public values) for local development.
     *  Ignored on a portal the platform serves. */
    clerk?: FsClerkConfig;
    /** Renders the signed-in view in place of the built-in dashboard. Receives
     *  the resolved business (branding, plans, environment). */
    renderDashboard?: (boot: Bootstrap) => ReactNode;
}): import("react").JSX.Element;
/**
 * A ready-made pricing section: a "Pricing" heading and intro above
 * `PlansTable`. The section has `id="pricing"` so `#pricing` links scroll to
 * it.
 *
 * @param props - An optional class name.
 * @category Billing
 * @example Pricing section on a custom landing page
 * ```tsx
 * import { FsPricing } from "@farthershore/farthershore-js/components";
 *
 * export function LandingPage() {
 *   return (
 *     <main>
 *       <h1>Acme Weather API</h1>
 *       <FsPricing className="landing-pricing" />
 *     </main>
 *   );
 * }
 * ```
 */
export declare function FsPricing({ className, }?: {
    /** Appended to the section root, after its own classes. */
    className?: string;
}): import("react").JSX.Element;
