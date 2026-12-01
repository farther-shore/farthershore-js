import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// The HTTP method label used in sidebar rows and endpoint headers. Unstyled:
// each skin colours it through `.fs-docs-method[data-method]` and sizes the
// narrow column through `.fs-docs-method-compact`.
import { cx } from "../_internal.js";
const COMPACT_LABELS = {
    DELETE: "DEL",
    OPTIONS: "OPT",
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
export function DocsMethodBadge({ method, compact = false, className, decorative = false, }) {
    const short = compact ? COMPACT_LABELS[method] : undefined;
    return (_jsx("span", { className: cx("fs-docs-method", compact && "fs-docs-method-compact", className), "data-method": method.toLowerCase(), "aria-hidden": decorative ? true : undefined, children: short ? (_jsxs(_Fragment, { children: [_jsx("span", { "aria-hidden": "true", children: short }), _jsx("span", { className: "fs-sr-only", children: method })] })) : (method) }));
}
