export interface FsCodeSampleProps {
    /** The code to display, rendered verbatim in a <pre><code> block. */
    code: string;
    /** Optional label shown in the title bar (e.g. a filename). */
    title?: string;
    /**
     * Show a copy-to-clipboard button in the title bar.
     * @default true
     */
    copyable?: boolean;
    /** Extra class names on the root, alongside `fs-code`. */
    className?: string;
}
/**
 * A code sample card: a title bar with an optional label and copy button
 * above a `<pre>` block. Everything it shows comes from your props, so use it
 * on docs pages or a custom landing page.
 *
 * @param props - The code, an optional title, and copy-button control.
 * @category Docs
 * @example Quickstart snippet on a landing page
 * ```tsx
 * import { FsCodeSample } from "@farthershore/farthershore-js/components";
 *
 * export function Quickstart() {
 *   return (
 *     <FsCodeSample
 *       title="Install"
 *       code="npm install @acme/weather-sdk"
 *     />
 *   );
 * }
 * ```
 */
export declare function FsCodeSample({ code, title, copyable, className, }: FsCodeSampleProps): import("react").JSX.Element;
