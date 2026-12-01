import type { DocsHttpMethod } from "./reference-model.js";
export type DocsMethodBadgeProps = {
    /** The HTTP method to show. */
    method: DocsHttpMethod;
    /**
     * Shorten DELETE to DEL and OPTIONS to OPT, for narrow columns such as the
     * sidebar. Screen readers still hear the full method.
     */
    compact?: boolean;
    /** Appended to the root element's classes, so a host can restyle this
     *  instance. */
    className?: string;
    /**
     * Hide the badge from assistive technology, for a row whose accessible
     * name already says everything (the collapsed sidebar labels each link
     * with its page title, so the method would only add noise).
     */
    decorative?: boolean;
};
/**
 * Shows an HTTP method label, for sidebar rows and endpoint headers. It is
 * unstyled: color it through `.fs-docs-method[data-method]` and size the
 * narrow form through `.fs-docs-method-compact`.
 *
 * @param props The badge props.
 * @example
 * ```tsx
 * import { DocsMethodBadge } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * export function EndpointRow() {
 *   return (
 *     <a href="/reference/delete-key">
 *       <DocsMethodBadge method="DELETE" compact />
 *       Delete a key
 *     </a>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function DocsMethodBadge({ method, compact, className, decorative, }: DocsMethodBadgeProps): import("react").JSX.Element;
