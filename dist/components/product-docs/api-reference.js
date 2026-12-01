"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { cx } from "../_internal.js";
import { isOpenApiReference, openApiParameters, openApiRefName, openApiSchemaDescription, openApiSchemaLabel, resolveOpenApiRequestBody, resolveOpenApiSchema, } from "../docs-chrome/openapi-endpoint.js";
import { mediaTypeLanguageWord } from "../docs-chrome/code-language.js";
import { DocsHighlightedCode } from "../docs-chrome/highlighted-code.js";
import { SafeDocsMarkdown } from "./markdown.js";
const HTTP_METHODS = [
    "get",
    "post",
    "put",
    "patch",
    "delete",
    "options",
    "head",
    "trace",
];
const PARAMETER_GROUPS = ["path", "query", "header", "cookie"];
function nonEmpty(value) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
}
function slugify(value) {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}
/** A media type's `example`, else the first `examples` entry's `value`. */
function openApiMediaExample(media) {
    if (!media)
        return undefined;
    if (media.example !== undefined)
        return media.example;
    for (const entry of Object.values(media.examples ?? {})) {
        if (entry && entry.value !== undefined)
            return entry.value;
    }
    return undefined;
}
function contentEntries(content) {
    return Object.entries(content ?? {}).map(([mediaType, media]) => {
        const example = openApiMediaExample(media);
        return {
            mediaType,
            schema: media.schema,
            ...(example !== undefined ? { example } : {}),
        };
    });
}
function normalizeResponses(operation) {
    return Object.entries(operation.responses ?? {}).map(([status, response]) => {
        if (isOpenApiReference(response)) {
            return {
                status,
                description: response.description ?? openApiRefName(response.$ref),
                content: [],
            };
        }
        return {
            status,
            description: response.description,
            content: contentEntries(response.content),
        };
    });
}
function normalizeTags(operation) {
    const tags = (operation.tags ?? [])
        .map((tag) => nonEmpty(tag))
        .filter((tag) => Boolean(tag));
    return tags.length > 0 ? tags : ["Default"];
}
function securityLabels(operation) {
    const labels = new Set();
    for (const requirement of operation.security ?? []) {
        for (const name of Object.keys(requirement))
            labels.add(name);
    }
    return [...labels];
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
export function collectBusinessApiOperations(document) {
    const operations = [];
    for (const [path, pathItem] of Object.entries(document.paths ?? {})) {
        for (const method of HTTP_METHODS) {
            const operation = pathItem[method];
            if (!operation || isOpenApiReference(operation))
                continue;
            const tags = normalizeTags(operation);
            const summary = nonEmpty(operation.summary) ??
                nonEmpty(operation.operationId) ??
                `${method.toUpperCase()} ${path}`;
            const serverUrl = operation.servers?.[0]?.url ??
                pathItem.servers?.[0]?.url ??
                document.servers?.[0]?.url;
            operations.push({
                id: nonEmpty(operation.operationId) ??
                    `${method}-${slugify(path) || "root"}`,
                method,
                path,
                displayPath: `${serverUrl?.replace(/\/$/, "") ?? ""}${path}`,
                operationId: nonEmpty(operation.operationId),
                summary,
                description: nonEmpty(operation.description),
                tags,
                deprecated: operation.deprecated === true,
                parameters: openApiParameters(pathItem, operation, document),
                requestBody: resolveOpenApiRequestBody(document, operation.requestBody),
                responses: normalizeResponses(operation),
                security: securityLabels(operation),
                serverUrl,
            });
        }
    }
    return operations;
}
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
export function groupBusinessApiOperations(operations, tagOrder = []) {
    const groups = new Map();
    for (const operation of operations) {
        const tag = operation.tags[0] ?? "Default";
        groups.set(tag, [...(groups.get(tag) ?? []), operation]);
    }
    return [...groups.entries()]
        .map(([tag, entries]) => ({ tag, operations: entries }))
        .sort((a, b) => {
        const ai = tagOrder.indexOf(a.tag);
        const bi = tagOrder.indexOf(b.tag);
        if (ai >= 0 && bi >= 0)
            return ai - bi;
        if (ai >= 0)
            return -1;
        if (bi >= 0)
            return 1;
        return 0;
    });
}
function Description({ source }) {
    if (!source)
        return null;
    return (_jsx("div", { className: "fs-docs-api-description", children: _jsx(SafeDocsMarkdown, { source: source }) }));
}
function MethodBadge({ method }) {
    return (_jsx("span", { className: cx("fs-docs-api-method", `fs-docs-api-method--${method}`), children: method.toUpperCase() }));
}
function OperationTags({ tags }) {
    if (tags.length <= 1)
        return null;
    return (_jsx("div", { className: "fs-docs-api-tags", children: tags.slice(1).map((tag) => (_jsx("span", { children: tag }, tag))) }));
}
function ParameterTable({ document, title, parameters, }) {
    if (parameters.length === 0)
        return null;
    return (_jsxs("section", { className: "fs-docs-api-section", children: [_jsx("h4", { children: title }), _jsx("div", { className: "fs-docs-api-table-wrap", children: _jsxs("table", { className: "fs-docs-api-table", "aria-label": title, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Name" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Required" }), _jsx("th", { children: "Description" })] }) }), _jsx("tbody", { children: parameters.map((parameter) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("code", { children: parameter.name }) }), _jsx("td", { children: openApiSchemaLabel(document, parameter.schema) }), _jsx("td", { children: parameter.required ? "Yes" : "No" }), _jsxs("td", { children: [parameter.deprecated ? (_jsx("span", { className: "fs-docs-api-muted", children: "Deprecated. " })) : null, parameter.description ?? "—"] })] }, `${parameter.in}:${parameter.name}`))) })] }) })] }));
}
function SchemaProperties({ document, schema, }) {
    if (!schema)
        return null;
    const resolved = resolveOpenApiSchema(document, schema);
    if (isOpenApiReference(resolved))
        return null;
    const entries = Object.entries(resolved.properties ?? {});
    if (entries.length === 0)
        return null;
    const required = new Set(resolved.required ?? []);
    return (_jsx("div", { className: "fs-docs-api-table-wrap", children: _jsxs("table", { className: "fs-docs-api-table", "aria-label": "Schema properties", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Field" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Required" }), _jsx("th", { children: "Description" })] }) }), _jsx("tbody", { children: entries.map(([name, child]) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("code", { children: name }) }), _jsx("td", { children: openApiSchemaLabel(document, child) }), _jsx("td", { children: required.has(name) ? "Yes" : "No" }), _jsx("td", { children: openApiSchemaDescription(document, child) ?? "—" })] }, name))) })] }) }));
}
function ContentSchemas({ document, title, content, required, }) {
    if (content.length === 0)
        return null;
    return (_jsxs("section", { className: "fs-docs-api-section", children: [_jsxs("h4", { children: [title, required !== undefined ? (_jsx("span", { className: "fs-docs-api-required", children: required ? "required" : "optional" })) : null] }), _jsx("div", { className: "fs-docs-api-content-list", children: content.map((entry) => (_jsxs("div", { className: "fs-docs-api-content", children: [_jsxs("div", { className: "fs-docs-api-content-head", children: [_jsx("code", { children: entry.mediaType }), _jsx("span", { children: openApiSchemaLabel(document, entry.schema) })] }), _jsx(SchemaProperties, { document: document, schema: entry.schema }), entry.example !== undefined ? (_jsxs("div", { className: "fs-docs-api-example", children: [_jsx("span", { children: "Example" }), _jsx("pre", { children: _jsx(DocsHighlightedCode, { code: formatContentExample(entry.mediaType, entry.example), language: mediaTypeLanguageWord(entry.mediaType) }) })] })) : null] }, entry.mediaType))) })] }));
}
/** `application/json` or a `+json` suffix type, ignoring parameters and case. */
function isJsonMediaType(mediaType) {
    const type = mediaType.split(";")[0].trim().toLowerCase();
    return type === "application/json" || type.endsWith("+json");
}
/** A JSON body's example is JSON — a string example renders quoted (`"ready"`,
 *  `""`). Other media types show a string example as the raw payload. */
function formatContentExample(mediaType, example) {
    if (typeof example === "string" && !isJsonMediaType(mediaType)) {
        return example;
    }
    return JSON.stringify(example, null, 2) ?? String(example);
}
function RequestBody({ document, requestBody, }) {
    if (!requestBody)
        return null;
    const content = contentEntries(requestBody.content);
    return (_jsxs(_Fragment, { children: [_jsx(Description, { source: requestBody.description }), _jsx(ContentSchemas, { document: document, title: "Request body", content: content, required: requestBody.required === true })] }));
}
function Responses({ document, responses, }) {
    if (responses.length === 0)
        return null;
    return (_jsxs("section", { className: "fs-docs-api-section", children: [_jsx("h4", { children: "Responses" }), _jsx("div", { className: "fs-docs-api-responses", children: responses.map((response) => (_jsxs("div", { className: "fs-docs-api-response", children: [_jsxs("div", { className: "fs-docs-api-response-head", children: [_jsx("code", { children: response.status }), _jsx("span", { children: response.description ?? "Response" })] }), _jsx(ContentSchemas, { document: document, title: "Body", content: response.content })] }, response.status))) })] }));
}
function OperationsNav({ groups, }) {
    if (groups.length <= 1)
        return null;
    return (_jsx("nav", { className: "fs-docs-api-nav", "aria-label": "API reference sections", children: groups.map((group) => (_jsxs("a", { href: `#${slugify(`api-${group.tag}`)}`, children: [group.tag, _jsx("span", { children: group.operations.length })] }, group.tag))) }));
}
function Operation({ document, operation, serverUrl, }) {
    const groupedParameters = PARAMETER_GROUPS.map((group) => ({
        group,
        parameters: operation.parameters.filter((p) => p.in === group),
    }));
    const otherParameters = operation.parameters.filter((p) => !PARAMETER_GROUPS.includes(p.in));
    const displayPath = `${serverUrl?.replace(/\/$/, "") ?? operation.serverUrl?.replace(/\/$/, "") ?? ""}${operation.path}`;
    return (_jsxs("article", { className: "fs-docs-api-operation", id: operation.id, children: [_jsxs("header", { className: "fs-docs-api-operation-header", children: [_jsxs("div", { className: "fs-docs-api-route", children: [_jsx(MethodBadge, { method: operation.method }), _jsx("code", { children: displayPath }), operation.deprecated ? (_jsx("span", { className: "fs-docs-api-deprecated", children: "Deprecated" })) : null] }), _jsx("h3", { children: operation.summary }), _jsx(OperationTags, { tags: operation.tags }), _jsx(Description, { source: operation.description }), operation.security.length > 0 ? (_jsxs("div", { className: "fs-docs-api-security", children: [_jsx("span", { children: "Auth" }), operation.security.map((label) => (_jsx("code", { children: label }, label)))] })) : null] }), groupedParameters.map(({ group, parameters }) => (_jsx(ParameterTable, { document: document, title: `${group[0]?.toUpperCase() ?? ""}${group.slice(1)} parameters`, parameters: parameters }, group))), _jsx(ParameterTable, { document: document, title: "Parameters", parameters: otherParameters }), _jsx(RequestBody, { document: document, requestBody: operation.requestBody }), _jsx(Responses, { document: document, responses: operation.responses })] }));
}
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
export function BusinessApiReference({ document, title, description, serverUrl, filterTags, showInfo = true, className, emptyState, }) {
    const allowedTags = new Set(filterTags ?? []);
    const operations = collectBusinessApiOperations(document).filter((operation) => allowedTags.size === 0 ||
        operation.tags.some((tag) => allowedTags.has(tag)));
    const tagOrder = (document.tags ?? []).map((tag) => tag.name);
    const groups = groupBusinessApiOperations(operations, tagOrder);
    const displayTitle = title ?? document.info?.title ?? "API reference";
    const displayDescription = description ?? document.info?.description;
    const displayServer = serverUrl ?? document.servers?.[0]?.url;
    return (_jsxs("section", { className: cx("fs-docs-api-reference", className), children: [showInfo ? (_jsxs("header", { className: "fs-docs-api-info", children: [_jsx("p", { className: "fs-docs-api-eyebrow", children: "API Reference" }), _jsx("h1", { children: displayTitle }), document.info?.version ? (_jsxs("span", { className: "fs-docs-api-version", children: ["v", document.info.version] })) : null, _jsx(Description, { source: displayDescription }), displayServer ? (_jsxs("div", { className: "fs-docs-api-server", children: [_jsx("span", { children: "Server" }), _jsx("code", { children: displayServer })] })) : null] })) : null, operations.length === 0 ? ((emptyState ?? (_jsx("div", { className: "fs-docs-api-empty", children: "No API operations found." })))) : (_jsxs(_Fragment, { children: [_jsx(OperationsNav, { groups: groups }), _jsx("div", { className: "fs-docs-api-groups", children: groups.map((group) => (_jsxs("section", { className: "fs-docs-api-group", id: slugify(`api-${group.tag}`), children: [_jsxs("header", { className: "fs-docs-api-group-header", children: [_jsx("h2", { children: group.tag }), _jsxs("span", { children: [group.operations.length, " operations"] })] }), _jsx("div", { className: "fs-docs-api-operations", children: group.operations.map((operation) => (_jsx(Operation, { document: document, operation: operation, serverUrl: serverUrl }, operation.id))) })] }, group.tag))) })] }))] }));
}
