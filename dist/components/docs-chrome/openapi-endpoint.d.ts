import { type DocsLanguage } from "./language.js";
import { type DocsEndpoint } from "./reference-model.js";
export type BusinessOpenApiHttpMethod = "get" | "post" | "put" | "patch" | "delete" | "options" | "head" | "trace";
export type BusinessOpenApiReferenceObject = {
    $ref: string;
    summary?: string;
    description?: string;
};
export type BusinessOpenApiSchemaObject = {
    type?: string | string[];
    format?: string;
    title?: string;
    description?: string;
    enum?: unknown[];
    const?: unknown;
    default?: unknown;
    example?: unknown;
    nullable?: boolean;
    required?: string[];
    properties?: Record<string, BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject>;
    items?: BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
    allOf?: Array<BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject>;
    anyOf?: Array<BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject>;
    oneOf?: Array<BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject>;
    additionalProperties?: boolean | BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
};
export type BusinessOpenApiMediaTypeObject = {
    schema?: BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
    example?: unknown;
    examples?: Record<string, {
        summary?: string;
        description?: string;
        value?: unknown;
        externalValue?: string;
    }>;
};
export type BusinessOpenApiParameterObject = {
    name: string;
    in: "path" | "query" | "header" | "cookie" | string;
    required?: boolean;
    deprecated?: boolean;
    description?: string;
    schema?: BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
    example?: unknown;
};
export type BusinessOpenApiRequestBodyObject = {
    required?: boolean;
    description?: string;
    content?: Record<string, BusinessOpenApiMediaTypeObject>;
};
export type BusinessOpenApiResponseObject = {
    description?: string;
    content?: Record<string, BusinessOpenApiMediaTypeObject>;
};
export type BusinessOpenApiSecurityRequirement = Record<string, string[]>;
/** A security scheme from `components.securitySchemes`. */
export type BusinessOpenApiSecuritySchemeObject = {
    type: "apiKey" | "http" | "oauth2" | "openIdConnect" | string;
    description?: string;
    /** apiKey: the header, query or cookie name. */
    name?: string;
    in?: "header" | "query" | "cookie" | string;
    /** http: `bearer`, `basic`, … */
    scheme?: string;
};
export type BusinessOpenApiServer = {
    url: string;
    description?: string;
};
/** One `x-codeSamples` entry (the Redoc convention). */
export type BusinessOpenApiCodeSample = {
    lang: string;
    label?: string;
    source: string;
};
export type BusinessOpenApiOperationObject = {
    operationId?: string;
    summary?: string;
    description?: string;
    tags?: string[];
    deprecated?: boolean;
    parameters?: Array<BusinessOpenApiParameterObject | BusinessOpenApiReferenceObject>;
    requestBody?: BusinessOpenApiRequestBodyObject | BusinessOpenApiReferenceObject;
    responses?: Record<string, BusinessOpenApiResponseObject | BusinessOpenApiReferenceObject>;
    security?: BusinessOpenApiSecurityRequirement[];
    servers?: BusinessOpenApiServer[];
    "x-codeSamples"?: BusinessOpenApiCodeSample[];
};
export type BusinessOpenApiPathItemObject = {
    summary?: string;
    description?: string;
    servers?: BusinessOpenApiServer[];
    parameters?: Array<BusinessOpenApiParameterObject | BusinessOpenApiReferenceObject>;
} & Partial<Record<BusinessOpenApiHttpMethod, BusinessOpenApiOperationObject | BusinessOpenApiReferenceObject>>;
export type BusinessOpenApiDocument = {
    /** The OpenAPI version string, such as "3.1.0". */
    openapi?: string;
    /** The API's title, version, and markdown description. */
    info?: {
        title?: string;
        version?: string;
        description?: string;
    };
    /** Base URLs for the API. The first one is shown and prefixed to paths. */
    servers?: BusinessOpenApiServer[];
    /** Tag definitions. Their order sets the order of operation groups. */
    tags?: Array<{
        name: string;
        description?: string;
    }>;
    /** Operations, keyed by path and then HTTP method. */
    paths?: Record<string, BusinessOpenApiPathItemObject>;
    /** The document's default security requirements. */
    security?: BusinessOpenApiSecurityRequirement[];
    /** Reusable components. `$ref`s to `#/components/...` resolve against them. */
    components?: {
        schemas?: Record<string, BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject>;
        securitySchemes?: Record<string, BusinessOpenApiSecuritySchemeObject | BusinessOpenApiReferenceObject>;
        parameters?: Record<string, BusinessOpenApiParameterObject | BusinessOpenApiReferenceObject>;
        requestBodies?: Record<string, BusinessOpenApiRequestBodyObject | BusinessOpenApiReferenceObject>;
    };
};
type SchemaOrRef = BusinessOpenApiSchemaObject | BusinessOpenApiReferenceObject;
/** Whether `input` is a `{ $ref }` object. */
export declare function isOpenApiReference(input: unknown): input is BusinessOpenApiReferenceObject;
/** The last segment of a `$ref`: `#/components/schemas/Key` → `Key`. */
export declare function openApiRefName(ref: string): string;
/** One `#/components/schemas/…` hop; anything else is returned as is. */
export declare function resolveOpenApiSchema(document: BusinessOpenApiDocument, schema: SchemaOrRef): SchemaOrRef;
/** A schema's display type: `string:date-time`, `array<Item>`,
 *  `oneOf<A | B>`, `Key` for a reference, `… | null` when nullable. */
export declare function openApiSchemaLabel(document: BusinessOpenApiDocument, schema?: SchemaOrRef): string;
/** A schema's description, through one `$ref` hop. */
export declare function openApiSchemaDescription(document: BusinessOpenApiDocument, schema?: SchemaOrRef): string | undefined;
/** A request body, through `#/components/requestBodies/…` references
 *  (cycles stopped); `undefined` when it can't be resolved. */
export declare function resolveOpenApiRequestBody(document: BusinessOpenApiDocument | undefined, requestBody: BusinessOpenApiOperationObject["requestBody"]): BusinessOpenApiRequestBodyObject | undefined;
/**
 * The operation's parameters: the path item's, with any the operation
 * redefines (same `in` + `name`) replaced in place by the operation's, as
 * OpenAPI specifies, then the operation's own. `#/components/parameters/…`
 * references resolve against `document` (cycles stopped); one that doesn't
 * resolve is left out.
 */
export declare function openApiParameters(pathItem: BusinessOpenApiPathItemObject, operation: BusinessOpenApiOperationObject, document?: BusinessOpenApiDocument): BusinessOpenApiParameterObject[];
export type OpenApiEndpointInput = {
    document: BusinessOpenApiDocument;
    /** The path key, e.g. `/v1/summaries/{id}`. */
    path: string;
    method: BusinessOpenApiHttpMethod | string;
    /** Override the server; defaults to the operation's, the path's, then the
     *  document's first server. */
    serverUrl?: string;
    /** The site's declared languages, for classifying code samples. */
    languages?: ReadonlyArray<DocsLanguage>;
};
/**
 * The {@link DocsEndpoint} for one OpenAPI operation (any of the eight
 * OpenAPI methods, `trace` included), or `null` when the path has no such
 * operation. Path, query, header and cookie parameters are all kept.
 */
export declare function openApiOperationToEndpoint({ document, path, method, serverUrl, languages, }: OpenApiEndpointInput): DocsEndpoint | null;
export {};
