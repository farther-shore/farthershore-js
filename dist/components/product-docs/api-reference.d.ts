import type { ReactNode } from "react";
import { type BusinessOpenApiDocument, type BusinessOpenApiHttpMethod, type BusinessOpenApiParameterObject, type BusinessOpenApiReferenceObject, type BusinessOpenApiRequestBodyObject, type BusinessOpenApiSchemaObject } from "../docs-chrome/openapi-endpoint.js";
export type BusinessApiResponseEntry = {
    status: string;
    description?: string;
    content: Array<{
        mediaType: string;
        schema?: BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
        /** The media type's `example`, or its first `examples` value. */
        example?: unknown;
    }>;
};
export type BusinessApiOperationEntry = {
    /** Stable id: the `operationId`, or the method and a slug of the path. */
    id: string;
    /** The HTTP method, lower case. */
    method: BusinessOpenApiHttpMethod;
    /** The path as written in the document, such as "/widgets/{id}". */
    path: string;
    /** The path prefixed with the server URL in scope, if any. */
    displayPath: string;
    /** The operation's `operationId`, if set. */
    operationId?: string;
    /** The summary, falling back to the `operationId`, then "METHOD /path". */
    summary: string;
    /** The operation's markdown description, if set. */
    description?: string;
    /** The operation's tags, or `["Default"]` when it has none. */
    tags: string[];
    /** Whether the operation is marked deprecated. */
    deprecated: boolean;
    /** Path-level and operation-level parameters (an operation's redefinition
     *  wins), `#/components/parameters` references resolved. */
    parameters: BusinessOpenApiParameterObject[];
    /** The request body, `#/components/requestBodies` references resolved. */
    requestBody?: BusinessOpenApiRequestBodyObject;
    /** Responses, in document order. */
    responses: BusinessApiResponseEntry[];
    /** Names of the security schemes the operation requires. */
    security: string[];
    /** The server URL in scope: the operation's, then the path's, then the document's first server. */
    serverUrl?: string;
};
export interface BusinessApiReferenceProps {
    /** OpenAPI 3.x document or compatible subset. */
    document: BusinessOpenApiDocument;
    /** Override `document.info.title`. */
    title?: string;
    /** Override `document.info.description`. Rendered as markdown. */
    description?: string;
    /** Override the server shown in the header and prefixed to every path.
     *  Defaults to the document's first server. */
    serverUrl?: string;
    /** Only render operations with at least one of these tags. */
    filterTags?: string[];
    /**
     * Render the document title/version/description header.
     * @default true
     */
    showInfo?: boolean;
    /** Class name added to the root element. */
    className?: string;
    /** Content shown instead of "No API operations found." when there are no operations to show. */
    emptyState?: ReactNode;
}
/**
 * Lists every operation in an OpenAPI document in a flat, render-ready shape:
 * summary, display path, merged parameters, and normalized responses.
 * Operations given as `$ref`s are skipped.
 *
 * @param document An OpenAPI 3.x document, or a compatible subset.
 * @returns One entry per operation, in path order and then method order.
 * @example
 * ```ts
 * import { collectBusinessApiOperations } from "@farthershore/farthershore-js/components";
 *
 * const operations = collectBusinessApiOperations({
 *   servers: [{ url: "https://api.acme.dev" }],
 *   paths: {
 *     "/widgets": { get: { summary: "List widgets", tags: ["Widgets"] } },
 *   },
 * });
 * // operations[0].displayPath === "https://api.acme.dev/widgets"
 * ```
 * @category Docs
 */
export declare function collectBusinessApiOperations(document: BusinessOpenApiDocument): BusinessApiOperationEntry[];
/**
 * Groups operations by their first tag. Groups named in `tagOrder` come first,
 * in that order; the rest follow in the order they first appear.
 *
 * @param operations Operations from `collectBusinessApiOperations`.
 * @param tagOrder Tag names in the order their groups should appear. Optional.
 * @returns One group per tag, each with its operations in input order.
 * @example
 * ```ts
 * import {
 *   collectBusinessApiOperations,
 *   groupBusinessApiOperations,
 * } from "@farthershore/farthershore-js/components";
 * import type { BusinessOpenApiDocument } from "@farthershore/farthershore-js/components";
 *
 * declare const spec: BusinessOpenApiDocument;
 *
 * const groups = groupBusinessApiOperations(
 *   collectBusinessApiOperations(spec),
 *   (spec.tags ?? []).map((tag) => tag.name),
 * );
 * for (const group of groups) console.log(group.tag, group.operations.length);
 * ```
 * @category Docs
 */
export declare function groupBusinessApiOperations(operations: readonly BusinessApiOperationEntry[], tagOrder?: readonly string[]): Array<{
    tag: string;
    operations: BusinessApiOperationEntry[];
}>;
/**
 * Renders an API reference from an OpenAPI document: a header with title,
 * version, description, and server, then every operation grouped by tag, with
 * its parameters, request body, and responses.
 *
 * It needs no docs data or sign-in; pass it a document you load yourself. It
 * ships no CSS; style its `.fs-docs-api-*` class names.
 *
 * @param props The API reference props.
 * @example
 * ```tsx
 * import { BusinessApiReference } from "@farthershore/farthershore-js/components";
 * import type { BusinessOpenApiDocument } from "@farthershore/farthershore-js/components";
 *
 * declare const spec: BusinessOpenApiDocument;
 *
 * export function ApiReferencePage() {
 *   return (
 *     <BusinessApiReference
 *       document={spec}
 *       filterTags={["Widgets", "Orders"]}
 *       emptyState={<p>No public endpoints yet.</p>}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function BusinessApiReference({ document, title, description, serverUrl, filterTags, showInfo, className, emptyState, }: BusinessApiReferenceProps): import("react").JSX.Element;
