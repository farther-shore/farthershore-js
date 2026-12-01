"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { DocsAccessPanel } from "../docs-chrome/access-panel.js";
import { DocsEndpointBar } from "../docs-chrome/endpoint-bar.js";
import { DocsMethodBadge } from "../docs-chrome/method-badge.js";
import { DocsParamList } from "../docs-chrome/param-list.js";
import { DocsResponsePanel } from "../docs-chrome/response-panel.js";
import { productDocsHref } from "./docs-route.js";
import { useDocsNav } from "./navigation.js";
import { BusinessDocsCodeCard } from "./product-docs-shell.js";
/** Parameter sections in page order, one per location. */
const PARAM_SECTIONS = [
    ["path", "Path parameters"],
    ["query", "Query parameters"],
    ["header", "Headers"],
    ["cookie", "Cookies"],
    ["body", "Body"],
];
/**
 * One endpoint's page: title, method and path with a copy button, how to
 * authenticate, its parameters by location, which plans include it and their
 * limits, request samples, and responses, one after another. `BusinessDocs`
 * renders it for an endpoint of a collection generated from your API unless
 * you pass `renderEndpointPage`.
 *
 * @param props The endpoint to draw.
 * @example
 * ```tsx
 * import { BusinessDocsEndpoint } from "@farthershore/farthershore-js/components";
 * import type { DocsEndpoint } from "@farthershore/farthershore-js/components";
 *
 * declare const endpoint: DocsEndpoint;
 *
 * export function EndpointPage() {
 *   return <BusinessDocsEndpoint endpoint={endpoint} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsEndpoint({ endpoint }) {
    return (_jsxs("div", { className: "fs-docs-endpoint", children: [_jsxs("header", { className: "fs-docs-endpoint-header", children: [endpoint.group ? (_jsx("p", { className: "fs-docs-endpoint-eyebrow", children: endpoint.group })) : null, _jsx("h1", { className: "fs-docs-endpoint-title", children: endpoint.title }), endpoint.description ? (_jsx("p", { className: "fs-docs-endpoint-description", children: endpoint.description })) : null] }), _jsx(DocsEndpointBar, { method: endpoint.method, path: endpoint.path, baseUrl: endpoint.baseUrl }), _jsxs("section", { className: "fs-docs-endpoint-auth", "aria-labelledby": "authorization", children: [_jsx("h2", { id: "authorization", className: "fs-docs-endpoint-section-title", children: "Authorization" }), endpoint.auth ? (_jsxs("p", { children: [_jsx("code", { children: endpoint.auth.label }), endpoint.auth.description ? ` ${endpoint.auth.description}` : null] })) : (_jsx("p", { children: "Public: no API key needed." }))] }), PARAM_SECTIONS.map(([location, title]) => (_jsx(DocsParamList, { title: title, items: endpoint.params.filter((param) => param.in === location) }, location))), endpoint.access ? _jsx(DocsAccessPanel, { access: endpoint.access }) : null, endpoint.samples.length > 0 ? (_jsx(BusinessDocsCodeCard, { block: {
                    title: "Request",
                    tabs: endpoint.samples.map((sample) => ({ ...sample })),
                } })) : null, _jsx(DocsResponsePanel, { responses: endpoint.responses })] }));
}
/**
 * The overview page of a generated API reference: the base URL, how to
 * authenticate, and every endpoint by group with its method, linking to its
 * page. `BusinessDocs` renders it unless you pass `renderReferenceOverview`.
 *
 * @param props The overview to draw.
 * @example
 * ```tsx
 * import { BusinessDocsReferenceOverview } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsReferenceOverviewData as Overview } from "@farthershore/farthershore-js/components";
 *
 * declare const overview: Overview;
 *
 * export function ApiOverview() {
 *   return <BusinessDocsReferenceOverview overview={overview} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsReferenceOverview({ overview, view, }) {
    const { Link } = useDocsNav();
    const anyPublic = overview.groups.some((group) => group.endpoints.some((endpoint) => !endpoint.keyed));
    return (_jsxs("div", { className: "fs-docs-reference-overview", children: [overview.baseUrl ? (_jsxs("section", { className: "fs-docs-reference-overview-section", "aria-labelledby": "base-url", children: [_jsx("h2", { id: "base-url", children: "Base URL" }), _jsx("p", { children: _jsx("code", { children: overview.baseUrl }) })] })) : null, overview.authHeader || overview.groups.length > 0 ? (_jsxs("section", { className: "fs-docs-reference-overview-section", "aria-labelledby": "authentication", children: [_jsx("h2", { id: "authentication", children: "Authentication" }), overview.authHeader ? (_jsxs("p", { children: ["Send your API key in the ", _jsx("code", { children: overview.authHeader }), " header with every request.", anyPublic
                                ? " Endpoints marked public accept requests without one."
                                : null] })) : (_jsx("p", { children: "No endpoint needs an API key." }))] })) : null, overview.groups.length === 0 ? (_jsx("p", { className: "fs-docs-reference-overview-empty", children: "No endpoints are published yet." })) : (overview.groups.map((group) => (_jsxs("section", { className: "fs-docs-reference-overview-section", children: [_jsx("h2", { children: group.title }), group.description ? _jsx("p", { children: group.description }) : null, _jsx("ul", { className: "fs-docs-reference-overview-list", children: group.endpoints.map((endpoint) => (_jsx("li", { children: _jsxs(Link, { href: productDocsHref(endpoint.slug, undefined, view), className: "fs-docs-reference-overview-link", children: [_jsx(DocsMethodBadge, { method: endpoint.method, compact: true }), _jsx("span", { className: "fs-docs-reference-overview-title", children: endpoint.title }), _jsx("code", { className: "fs-docs-reference-overview-path", children: endpoint.path }), endpoint.keyed ? null : (_jsx("span", { className: "fs-docs-badge", children: "Public" }))] }) }, endpoint.slug))) })] }, group.title))))] }));
}
