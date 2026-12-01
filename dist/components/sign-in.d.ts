export interface FsSignInProps {
    /** Appended to the root section. */
    className?: string;
}
/**
 * The sign-in section for your portal, titled with your business name. On a
 * standard environment it shows a "Sign in / Create account" button that
 * opens the hosted sign-in page; on a test-persona environment it explains
 * how to open a persona session from the CLI.
 *
 * Once the visitor is signed in it says so. Render it under
 * {@link FartherShoreRoot}; elsewhere it tells the visitor sign-in is
 * unavailable on that page.
 *
 * @param props Optional class name.
 * @example
 * ```tsx
 * import { FsSignIn } from "@farthershore/farthershore-js/components";
 *
 * export function SignInPage() {
 *   return <FsSignIn className="signin-page" />;
 * }
 * ```
 * @category Auth
 */
export declare function FsSignIn({ className }?: FsSignInProps): import("react").JSX.Element;
