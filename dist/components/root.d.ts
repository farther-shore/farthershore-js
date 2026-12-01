import { type ReactNode } from "react";
import { useBoot } from "../react/mounted-context.js";
export { useBoot };
import type { Bootstrap } from "../types.js";
import type { FartherShoreClient } from "../client.js";
import { type FsClerkConfig } from "./auth.js";
export interface FartherShoreRootProps {
    /** The client every component under the root uses, usually from
     *  `createFartherShoreClient()`. Create it once, outside render. */
    client: FartherShoreClient;
    /** The hosted sign-in connection (public values) for local development
     *  without the platform's injected config. Ignored on test-persona
     *  environments and on every portal the platform serves, which always uses
     *  the platform's own connection. */
    clerk?: FsClerkConfig;
    /**
     * The one view shown while the root is still getting ready, before your app
     * first paints: while the business loads, while sign-in initializes, while
     * the workspace list and the first subscriber read settle, and while the
     * payment check decides. Default: the branded {@link FsSplash}. If you render
     * your own app shell, pass a skeleton of that shell here so it is on screen
     * from the first frame.
     */
    splash?: ReactNode;
    /**
     * Custom view when the business can't be loaded. Calling `retry` loads it
     * again, so a transient failure recovers without a full page reload (when
     * the portal's address changed underneath the page, `retry` reloads the
     * page instead). Default: a short message.
     */
    renderError?: (error: Error, retry: () => void) => ReactNode;
    /**
     * Custom view when rendering your app throws (a crash, not a loading
     * failure). Calling `reset` clears the error so the subtree renders again.
     * Default: `renderError`'s view, or a short message.
     */
    renderCrash?: (error: Error, reset: () => void) => ReactNode;
    /**
     * Shows the automatic "Test mode" badge on preview and test environments.
     * It never shows in production. Pass `false` to hide it.
     * @default true
     */
    envBadge?: boolean;
    /** Skip the `.fs-app` wrapper div — for embedding inside a host layout
     *  that provides its own scoping element. @default false */
    skipAppShell?: boolean;
    /** Skip mounting the managed {@link FsAuthProvider} — local development and
     *  tests only. Ignored on a portal the platform serves: login there is
     *  always the platform's, so the managed sign-in layer always mounts.
     *  Sensitive component gates remain denied unless the individual gate
     *  explicitly opts in. @default false */
    skipAuth?: boolean;
    /** Skip loading the business before rendering. Children render immediately
     *  with no business data above them, so reads of it throw until you supply
     *  it yourself (for example through `BootCtx`). @default false */
    skipBootGate?: boolean;
    /** Your app. Renders once the business has loaded and sign-in is ready. */
    children: ReactNode;
}
/** The resolved Bootstrap. Children of `<FartherShoreRoot>` render only after
 *  resolve succeeds, so this never suspends or returns null. */
/** The default crash/resolve-error view (INTERNAL — root.js-only; not part of
 *  the public package index). Exported so {@link FartherShoreApp} can
 *  replicate the exact same `crash` fallback {@link FartherShoreRoot} uses. */
export declare function DefaultSplash({ label }: {
    label: string;
}): import("react").JSX.Element;
/**
 * Loads your business once and renders its children only after it has
 * loaded, showing a splash meanwhile and an error view if loading fails. Use
 * it when you compose your own shell; {@link FartherShoreRoot} already
 * includes it, along with sign-in and the app wrapper.
 *
 * It also points the page favicon at your business icon. It does not mount
 * sign-in, error boundaries, or the test-mode badge, and it needs a
 * `<FartherShoreProvider>` above it.
 *
 * @param props The gate's options and children.
 * @example
 * ```tsx
 * import { FsBootGate } from "@farthershore/farthershore-js/components";
 * import { FartherShoreProvider } from "@farthershore/farthershore-js/react";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function CustomShell() {
 *   return (
 *     <FartherShoreProvider client={client}>
 *       <FsBootGate splash={<p>Loading…</p>}>
 *         {(boot) => <h1>{boot.branding.displayName}</h1>}
 *       </FsBootGate>
 *     </FartherShoreProvider>
 *   );
 * }
 * ```
 * @category Layout
 */
export declare function FsBootGate({ splash, renderError, children, }: {
    /** Shown while the business loads. Default: the branded {@link FsSplash}. */
    splash?: ReactNode;
    /** Custom view when the business can't be loaded. Calling `retry` loads it
     *  again. Default: a short message. */
    renderError?: (error: Error, retry: () => void) => ReactNode;
    /** Content to render once loaded, or a function that receives the loaded
     *  business data and returns the content. */
    children: ReactNode | ((boot: Bootstrap) => ReactNode);
}): import("react").JSX.Element;
/**
 * Composes the `.fs-app` shell + managed-auth + render-error boundary + env
 * badge layers around a body (INTERNAL — not part of the public package
 * index; {@link FartherShoreRoot} and {@link FartherShoreApp} both call it
 * directly from `root.js`). `boot` is the resolved {@link Bootstrap} (or
 * `null` for `skipBootGate`, where there is no resolve data yet).
 */
export declare function composeShell(boot: Bootstrap | null, { skipAppShell, skipAuth, clerk, envBadge, crash, body, }: {
    skipAppShell?: boolean;
    skipAuth?: boolean;
    clerk?: FsClerkConfig;
    envBadge?: boolean;
    crash: (error: Error, reset: () => void) => ReactNode;
    body: ReactNode;
}): ReactNode;
/**
 * The one wrapper your portal needs: it loads your business, mounts sign-in,
 * and renders your app once both are ready. Every component and data binding
 * in the SDK works anywhere below it with no further setup.
 *
 * While loading it shows `splash`; if loading fails it shows `renderError`. It
 * also finishes account setup for a signed-in customer, catches render
 * crashes, shows the payment-recovery screen when a failed payment has cut
 * access, asks the customer to accept any required legal documents, and shows
 * a "Test mode" badge on test environments. On a portal the platform serves,
 * sign-in always mounts and always uses the platform's connection, so
 * `skipAuth` and `clerk` are ignored there. The SDK ships no CSS: style the
 * `.fs-*` class names it renders.
 *
 * @param props The root's options and your app.
 * @example
 * ```tsx
 * import { FartherShoreRoot } from "@farthershore/farthershore-js/components";
 * import { createFartherShoreClient } from "@farthershore/farthershore-js";
 *
 * const client = createFartherShoreClient();
 *
 * export function Portal() {
 *   return (
 *     <FartherShoreRoot client={client} splash={<div className="app-boot" />}>
 *       <main>Your portal pages</main>
 *     </FartherShoreRoot>
 *   );
 * }
 * ```
 * @category Layout
 */
export declare function FartherShoreRoot({ client, clerk, splash, renderError, renderCrash, envBadge, skipAppShell, skipAuth, skipBootGate, children, }: FartherShoreRootProps): import("react").JSX.Element;
