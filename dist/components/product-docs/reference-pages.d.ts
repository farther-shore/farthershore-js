import type { ReactNode } from "react";
import type { DocsEndpoint } from "../docs-chrome/reference-model.js";
import type { BusinessDocsReferenceOverviewData } from "./api-reference-document.js";
/** Draws an endpoint page of a generated API reference. */
export type BusinessDocsEndpointRenderer = (endpoint: DocsEndpoint) => ReactNode;
/** Draws the overview page of a generated API reference. */
export type BusinessDocsReferenceOverviewRenderer = (overview: BusinessDocsReferenceOverviewData) => ReactNode;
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
export declare function BusinessDocsEndpoint({ endpoint }: {
    endpoint: DocsEndpoint;
}): import("react").JSX.Element;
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
export declare function BusinessDocsReferenceOverview({ overview, view, }: {
    overview: BusinessDocsReferenceOverviewData;
    /** Pass `"standalone"` to keep links in the public, full-page layout. Optional. */
    view?: "standalone";
}): import("react").JSX.Element;
