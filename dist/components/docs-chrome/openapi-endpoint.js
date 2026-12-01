// OpenAPI 3.x operation → DocsEndpoint, plus the pure OpenAPI helpers the
// product-docs API reference shares (schema `$ref` resolution, schema labels,
// the merged parameter list). Pure TypeScript: no React, no parser, no
// `@farthershore/contracts`.
import { classifyTabLanguage } from "./language.js";
import { normalizeHttpMethod, pathSegments, } from "./reference-model.js";
/* ── Shared pure helpers ──────────────────────────────────────────── */
/** Whether `input` is a `{ $ref }` object. */
export function isOpenApiReference(input) {
    return Boolean(input &&
        typeof input === "object" &&
        "$ref" in input &&
        typeof input.$ref === "string");
}
/** The last segment of a `$ref`: `#/components/schemas/Key` → `Key`. */
export function openApiRefName(ref) {
    return decodeURIComponent(ref.split("/").pop() ?? ref);
}
const SCHEMA_PREFIX = "#/components/schemas/";
/** One `#/components/schemas/…` hop; anything else is returned as is. */
export function resolveOpenApiSchema(document, schema) {
    if (!isOpenApiReference(schema))
        return schema;
    if (!schema.$ref.startsWith(SCHEMA_PREFIX))
        return schema;
    return (document.components?.schemas?.[schema.$ref.slice(SCHEMA_PREFIX.length)] ??
        schema);
}
/** A schema's display type: `string:date-time`, `array<Item>`,
 *  `oneOf<A | B>`, `Key` for a reference, `… | null` when nullable. */
export function openApiSchemaLabel(document, schema) {
    if (!schema)
        return "unknown";
    if (isOpenApiReference(schema))
        return openApiRefName(schema.$ref);
    const resolved = resolveOpenApiSchema(document, schema);
    if (isOpenApiReference(resolved))
        return openApiRefName(resolved.$ref);
    const union = resolved.oneOf ??
        resolved.anyOf ??
        (resolved.allOf?.length ? resolved.allOf : undefined);
    if (union?.length) {
        const op = resolved.oneOf ? "oneOf" : resolved.anyOf ? "anyOf" : "allOf";
        return `${op}<${union.map((item) => openApiSchemaLabel(document, item)).join(" | ")}>`;
    }
    const baseType = Array.isArray(resolved.type)
        ? resolved.type.join(" | ")
        : resolved.type;
    const type = baseType ??
        (resolved.properties
            ? "object"
            : resolved.items
                ? "array"
                : resolved.enum
                    ? "enum"
                    : "unknown");
    const expanded = type === "array"
        ? `array<${openApiSchemaLabel(document, resolved.items)}>`
        : resolved.format
            ? `${type}:${resolved.format}`
            : type;
    return resolved.nullable ? `${expanded} | null` : expanded;
}
/** A schema's description, through one `$ref` hop. */
export function openApiSchemaDescription(document, schema) {
    if (!schema)
        return undefined;
    return resolveOpenApiSchema(document, schema).description;
}
/**
 * Follow `#/components/<kind>/…` references (a chain of them, too) to the
 * object they name. `undefined` for a missing target, a reference elsewhere,
 * or a cycle.
 */
function resolveComponent(document, kind, value) {
    const prefix = `#/components/${kind}/`;
    const seen = new Set();
    let current = value;
    while (current && isOpenApiReference(current)) {
        const ref = current.$ref;
        if (!ref.startsWith(prefix) || seen.has(ref))
            return undefined;
        seen.add(ref);
        const table = document?.components?.[kind];
        current = table?.[ref.slice(prefix.length)];
    }
    return current;
}
/** A request body, through `#/components/requestBodies/…` references
 *  (cycles stopped); `undefined` when it can't be resolved. */
export function resolveOpenApiRequestBody(document, requestBody) {
    return resolveComponent(document, "requestBodies", requestBody);
}
/**
 * The operation's parameters: the path item's, with any the operation
 * redefines (same `in` + `name`) replaced in place by the operation's, as
 * OpenAPI specifies, then the operation's own. `#/components/parameters/…`
 * references resolve against `document` (cycles stopped); one that doesn't
 * resolve is left out.
 */
export function openApiParameters(pathItem, operation, document) {
    const byKey = new Map();
    const add = (list, override) => {
        for (const entry of list ?? []) {
            const parameter = resolveComponent(document, "parameters", entry);
            if (!parameter)
                continue;
            const key = `${parameter.in}:${parameter.name}`;
            // A Map keeps the first insertion's position when a key is re-set.
            if (override || !byKey.has(key))
                byKey.set(key, parameter);
        }
    };
    add(pathItem.parameters, false);
    add(operation.parameters, true);
    return [...byKey.values()];
}
/** How deep body fields nest before the rest is left to the type label. */
const MAX_BODY_DEPTH = 4;
const PARAM_LOCATIONS = new Set(["path", "query", "header", "cookie"]);
const nonEmpty = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
};
/** A schema's properties and required list, through `$ref`s and `allOf`.
 *  Arrays of objects describe their items. `seen` stops reference cycles. */
function objectShape(document, schema, seen) {
    if (!schema)
        return null;
    const refs = new Set(seen);
    if (isOpenApiReference(schema)) {
        if (refs.has(schema.$ref))
            return null;
        refs.add(schema.$ref);
    }
    const resolved = resolveOpenApiSchema(document, schema);
    if (isOpenApiReference(resolved))
        return null;
    if (resolved.items && !resolved.properties) {
        return objectShape(document, resolved.items, refs);
    }
    const properties = new Map(Object.entries(resolved.properties ?? {}));
    const required = new Set(resolved.required ?? []);
    for (const part of resolved.allOf ?? []) {
        const shape = objectShape(document, part, refs);
        if (!shape)
            continue;
        for (const [name, child] of shape.properties) {
            if (!properties.has(name))
                properties.set(name, child);
        }
        for (const name of shape.required)
            required.add(name);
    }
    if (properties.size === 0)
        return null;
    return { properties: [...properties], required };
}
function bodyParams(document, schema, depth, seen) {
    const shape = objectShape(document, schema, seen);
    if (!shape)
        return [];
    const refs = new Set(seen);
    if (schema && isOpenApiReference(schema))
        refs.add(schema.$ref);
    return shape.properties.map(([name, child]) => {
        const children = depth + 1 < MAX_BODY_DEPTH
            ? bodyParams(document, child, depth + 1, refs)
            : [];
        const param = {
            name,
            in: "body",
            type: openApiSchemaLabel(document, child),
            required: shape.required.has(name),
        };
        const description = nonEmpty(openApiSchemaDescription(document, child));
        return {
            ...param,
            ...(description ? { description } : {}),
            ...(children.length > 0 ? { children } : {}),
        };
    });
}
/** The JSON media type when there is one, else the first. */
function preferredMedia(content) {
    const entries = Object.entries(content ?? {});
    return (entries.find(([type]) => /\bjson\b/i.test(type))?.[1] ?? entries[0]?.[1]);
}
function requestBodyParams(document, requestBody) {
    const body = resolveOpenApiRequestBody(document, requestBody);
    if (!body)
        return [];
    const media = preferredMedia(body.content);
    if (!media)
        return [];
    const fields = bodyParams(document, media.schema, 0, new Set());
    const description = nonEmpty(body.description);
    const required = body.required === true;
    // Fields alone carry requiredness when one of them is required. A required
    // body whose fields are all optional (a PATCH-style schema) would read as
    // entirely optional, so it is one required `body` row with the fields
    // nested under it.
    if (fields.length > 0 && (!required || fields.some((f) => f.required))) {
        return fields;
    }
    // A body with no listed fields (a free-form object, an array of scalars):
    // one row with its type.
    return [
        {
            name: "body",
            in: "body",
            type: openApiSchemaLabel(document, media.schema),
            required,
            ...(description ? { description } : {}),
            ...(fields.length > 0 ? { children: fields } : {}),
        },
    ];
}
/** An example, serialized: strings as written, anything else as JSON. */
function serializeExample(value) {
    if (value === undefined)
        return undefined;
    if (typeof value === "string")
        return value;
    try {
        return JSON.stringify(value, null, 2);
    }
    catch {
        return undefined;
    }
}
function mediaExample(document, media) {
    if (!media)
        return undefined;
    if (media.example !== undefined)
        return serializeExample(media.example);
    const named = Object.values(media.examples ?? {}).find((example) => example.value !== undefined);
    if (named)
        return serializeExample(named.value);
    if (!media.schema)
        return undefined;
    const schema = resolveOpenApiSchema(document, media.schema);
    return isOpenApiReference(schema)
        ? undefined
        : serializeExample(schema.example);
}
function responses(document, operation) {
    return Object.entries(operation.responses ?? {}).map(([status, response]) => {
        if (isOpenApiReference(response)) {
            return {
                status,
                description: nonEmpty(response.description) ?? openApiRefName(response.$ref),
            };
        }
        const example = mediaExample(document, preferredMedia(response.content));
        return {
            status,
            description: nonEmpty(response.description) ?? "",
            ...(example !== undefined ? { example } : {}),
        };
    });
}
/** The reader-facing name of a security scheme. */
function schemeLabel(document, key) {
    const scheme = document.components?.securitySchemes?.[key];
    if (!scheme || isOpenApiReference(scheme))
        return { label: key };
    const description = nonEmpty(scheme.description);
    const withDescription = (label) => description ? { label, description } : { label };
    switch (scheme.type) {
        case "apiKey":
            return withDescription(nonEmpty(scheme.name) ?? key);
        case "http": {
            const kind = scheme.scheme?.toLowerCase();
            return withDescription(kind === "bearer"
                ? "Bearer token"
                : kind === "basic"
                    ? "Basic auth"
                    : key);
        }
        case "oauth2":
            return withDescription("OAuth 2.0");
        case "openIdConnect":
            return withDescription("OpenID Connect");
        default:
            return withDescription(key);
    }
}
/**
 * How the operation authenticates: the operation's `security`, else the
 * document's. An empty requirement list (or none at all) is public (`null`).
 * Alternatives are joined with "or"; a requirement needing several schemes
 * at once with "+".
 */
function endpointAuth(document, operation) {
    const requirements = operation.security ?? document.security ?? [];
    if (requirements.length === 0)
        return null;
    // `{}` among the alternatives means auth is optional: the endpoint is
    // callable without it.
    if (requirements.some((r) => Object.keys(r).length === 0))
        return null;
    const labels = [];
    const descriptions = [];
    for (const requirement of requirements) {
        const parts = Object.keys(requirement).map((key) => schemeLabel(document, key));
        const label = parts.map((part) => part.label).join(" + ");
        if (!labels.includes(label))
            labels.push(label);
        for (const part of parts) {
            if (part.description && !descriptions.includes(part.description)) {
                descriptions.push(part.description);
            }
        }
    }
    return descriptions.length > 0
        ? { label: labels.join(" or "), description: descriptions.join(" ") }
        : { label: labels.join(" or ") };
}
function codeSamples(operation, languages) {
    const samples = operation["x-codeSamples"];
    if (!Array.isArray(samples))
        return [];
    return samples
        .filter((sample) => sample &&
        typeof sample.source === "string" &&
        typeof sample.lang === "string")
        .map((sample) => {
        const label = nonEmpty(sample.label) ?? sample.lang;
        return {
            label,
            lang: sampleLanguage(sample.lang, label, languages),
            // The code is in the language its sample names, even when the tab is
            // selected under another (an `fsharp` sample under a declared .NET).
            syntax: sample.lang,
            code: sample.source,
        };
    });
}
/** A sample's language: its `lang`, or, when that names none of the declared
 *  languages, its label's (`lang: "dotnet-cli", label: "F#"` → the language
 *  labelled F#). */
function sampleLanguage(lang, label, languages) {
    const fromLang = classifyTabLanguage(lang, languages);
    if (!languages || languages.length === 0)
        return fromLang;
    const isDeclared = (id) => id !== null && languages.some((language) => language.id === id);
    if (isDeclared(fromLang))
        return fromLang;
    const fromLabel = classifyTabLanguage(label, languages);
    return isDeclared(fromLabel) ? fromLabel : fromLang;
}
/**
 * The {@link DocsEndpoint} for one OpenAPI operation (any of the eight
 * OpenAPI methods, `trace` included), or `null` when the path has no such
 * operation. Path, query, header and cookie parameters are all kept.
 */
export function openApiOperationToEndpoint({ document, path, method, serverUrl, languages, }) {
    const httpMethod = normalizeHttpMethod(method);
    const pathItem = document.paths?.[path];
    if (!httpMethod || !pathItem)
        return null;
    const operation = pathItem[httpMethod.toLowerCase()];
    if (!operation || isOpenApiReference(operation))
        return null;
    const params = openApiParameters(pathItem, operation, document)
        .filter((parameter) => PARAM_LOCATIONS.has(parameter.in))
        .map((parameter) => {
        const description = nonEmpty(parameter.description) ??
            nonEmpty(openApiSchemaDescription(document, parameter.schema));
        return {
            name: parameter.name,
            in: parameter.in,
            type: openApiSchemaLabel(document, parameter.schema),
            // Path parameters are always required.
            required: parameter.in === "path" || parameter.required === true,
            ...(description ? { description } : {}),
        };
    });
    params.push(...requestBodyParams(document, operation.requestBody));
    const baseUrl = nonEmpty(serverUrl ??
        operation.servers?.[0]?.url ??
        pathItem.servers?.[0]?.url ??
        document.servers?.[0]?.url);
    const group = nonEmpty(operation.tags?.[0]);
    const description = nonEmpty(operation.description) ?? nonEmpty(pathItem.description);
    const displayPath = pathSegments(path)
        .map((segment) => segment.text)
        .join("");
    return {
        method: httpMethod,
        path,
        ...(baseUrl ? { baseUrl } : {}),
        ...(group ? { group } : {}),
        title: nonEmpty(operation.summary) ??
            nonEmpty(operation.operationId) ??
            `${httpMethod} ${displayPath}`,
        ...(description ? { description } : {}),
        auth: endpointAuth(document, operation),
        params,
        responses: responses(document, operation),
        samples: codeSamples(operation, languages),
    };
}
