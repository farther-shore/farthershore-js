// The generated API reference (`api-reference.json`, published beside your
// docs pages) as reader data: the pages of a docs collection declared with
// `generate: contract` in `_index.yaml`.
//
// The collection gets an overview page, then one page per endpoint, grouped
// like the reference: navigation entries carry the endpoint's HTTP method as
// their badge (the sidebar draws a method badge for it), and each endpoint
// page is a `DocsEndpoint` the template's endpoint page draws.
//
// Pure TypeScript and lenient, like the index parser: anything malformed is
// dropped, never thrown.
import { normalizeHttpMethod, } from "../docs-chrome/reference-model.js";
/** The file the reference is published as, next to `_index.yaml`. */
export const BUSINESS_API_REFERENCE_FILE = "api-reference.json";
/** The overview page's slug within a generated collection (its landing
 *  page). Endpoint slugs always start with an HTTP method, so none is this. */
export const BUSINESS_API_REFERENCE_OVERVIEW_SLUG = "overview";
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const PARAM_LOCATIONS = new Set([
    "path",
    "query",
    "header",
    "cookie",
    "body",
]);
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value) => {
    if (typeof value !== "string")
        return undefined;
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
};
const list = (value) => (Array.isArray(value) ? value : []);
function readParam(value, depth = 0) {
    if (!isRecord(value) || depth > 8)
        return null;
    const name = text(value.name);
    const location = typeof value.in === "string" ? value.in : "";
    if (!name || !PARAM_LOCATIONS.has(location))
        return null;
    const description = text(value.description);
    const children = list(value.children)
        .map((child) => readParam(child, depth + 1))
        .filter((child) => child !== null);
    return {
        name,
        in: location,
        type: text(value.type) ?? "any",
        required: value.required === true,
        ...(description ? { description } : {}),
        ...(children.length > 0 ? { children } : {}),
    };
}
function readResponse(value) {
    if (!isRecord(value))
        return null;
    const status = text(value.status);
    if (!status)
        return null;
    return {
        status,
        description: typeof value.description === "string" ? value.description : "",
        ...(typeof value.example === "string" ? { example: value.example } : {}),
    };
}
function readAuth(value) {
    if (!isRecord(value))
        return null;
    const label = text(value.label);
    if (!label)
        return null;
    const description = text(value.description);
    return description ? { label, description } : { label };
}
function readAccess(value) {
    if (!isRecord(value))
        return undefined;
    const plans = [];
    for (const raw of list(value.plans)) {
        if (!isRecord(raw))
            continue;
        const key = text(raw.key);
        const displayName = text(raw.displayName);
        if (!key || !displayName)
            continue;
        const requests = text(raw.requests);
        plans.push({ key, displayName, ...(requests ? { requests } : {}) });
    }
    const facts = [];
    for (const raw of list(value.facts)) {
        if (!isRecord(raw))
            continue;
        const label = text(raw.label);
        const factValue = text(raw.value);
        if (!label || !factValue)
            continue;
        facts.push({
            label,
            value: factValue,
            ...(raw.code === true ? { code: true } : {}),
        });
    }
    const auth = list(value.auth)
        .map(text)
        .filter((entry) => entry !== undefined);
    return { auth, plans, facts };
}
function readSample(value) {
    if (!isRecord(value))
        return null;
    const label = text(value.label);
    if (!label || typeof value.code !== "string")
        return null;
    const syntax = text(value.syntax);
    return {
        label,
        lang: typeof value.lang === "string" ? value.lang : null,
        // The language the code is written in, for highlighting.
        ...(syntax ? { syntax } : {}),
        code: value.code,
    };
}
function readEndpoint(value) {
    if (!isRecord(value))
        return null;
    const slug = text(value.slug);
    const method = normalizeHttpMethod(value.method);
    const path = text(value.path);
    const title = text(value.title);
    if (!slug || !SLUG_PATTERN.test(slug) || !method || !path || !title) {
        return null;
    }
    if (slug === BUSINESS_API_REFERENCE_OVERVIEW_SLUG)
        return null;
    const baseUrl = text(value.baseUrl);
    const group = text(value.group);
    const description = text(value.description);
    const access = readAccess(value.access);
    return {
        slug,
        groupId: text(value.groupId) ?? "",
        endpoint: {
            method,
            path,
            ...(baseUrl ? { baseUrl } : {}),
            ...(group ? { group } : {}),
            title,
            ...(description ? { description } : {}),
            auth: readAuth(value.auth),
            params: list(value.params)
                .map((param) => readParam(param))
                .filter((param) => param !== null),
            responses: list(value.responses)
                .map(readResponse)
                .filter((response) => response !== null),
            ...(access ? { access } : {}),
            samples: list(value.samples)
                .map(readSample)
                .filter((sample) => sample !== null),
        },
    };
}
/**
 * Reads a published `api-reference.json` as the pages of the generated
 * collection `collection`: an overview, then one page per endpoint in the
 * reference's group order. A document of another version, or one that isn't
 * a reference, gives an overview with no endpoints.
 *
 * @param source The parsed `api-reference.json`.
 * @param collection The generated collection (its id and heading).
 * @param options `fromLatestRelease`: the document is the latest release's,
 *   shown in an environment that has none of its own; `liveUrls`: its URLs
 *   still point at the live API.
 * @returns The collection's navigation and its pages' data.
 * @category Docs
 */
export function readBusinessApiReference(source, collection, options = {}) {
    const qualify = (slug) => `${collection.id}/${slug}`;
    const raw = isRecord(source) && source.version === 1 ? source : {};
    const baseUrl = text(raw.baseUrl);
    const authHeader = isRecord(raw.auth) ? text(raw.auth.header) : undefined;
    const endpoints = {};
    const bySlug = new Map();
    for (const value of list(raw.endpoints)) {
        const read = readEndpoint(value);
        if (!read || bySlug.has(read.slug))
            continue;
        bySlug.set(read.slug, read);
    }
    const overview = {
        slug: qualify(BUSINESS_API_REFERENCE_OVERVIEW_SLUG),
        title: "Overview",
        ...(baseUrl ? { baseUrl } : {}),
        ...(authHeader ? { authHeader } : {}),
        groups: [],
    };
    const navigation = [
        {
            title: collection.title ?? collection.label,
            pages: [{ slug: overview.slug, title: overview.title }],
        },
    ];
    const listed = new Set();
    for (const value of list(raw.groups)) {
        if (!isRecord(value))
            continue;
        const title = text(value.title);
        if (!title)
            continue;
        const entries = [];
        for (const slugValue of list(value.endpoints)) {
            const slug = text(slugValue);
            const read = slug ? bySlug.get(slug) : undefined;
            if (!slug || !read || listed.has(slug))
                continue;
            listed.add(slug);
            const { endpoint } = read;
            endpoints[qualify(slug)] = endpoint;
            entries.push({
                slug: qualify(slug),
                method: endpoint.method,
                path: endpoint.path,
                title: endpoint.title,
                keyed: endpoint.auth !== null,
            });
        }
        if (entries.length === 0)
            continue;
        const description = text(value.description);
        overview.groups.push({
            title,
            ...(description ? { description } : {}),
            endpoints: entries,
        });
        navigation.push({
            title,
            pages: entries.map((entry) => ({
                slug: entry.slug,
                title: entry.title,
                // Searchable, and the sidebar draws a method badge for it.
                description: `${entry.method} ${entry.path}`,
                badge: entry.method,
            })),
        });
    }
    return {
        navigation,
        reference: {
            collection: collection.id,
            overview,
            endpoints,
            ...(options.fromLatestRelease ? { fromLatestRelease: true } : {}),
            ...(options.fromLatestRelease && options.liveUrls
                ? { liveUrls: true }
                : {}),
        },
    };
}
/**
 * The index with its generated collection's navigation filled in from the
 * reference pages (`navigation` from {@link readBusinessApiReference}), and
 * `pages` recomputed across every collection.
 *
 * @param index The parsed docs index.
 * @param collectionId The generated collection's id.
 * @param navigation Its navigation.
 * @returns A new index.
 * @category Docs
 */
export function withGeneratedCollection(index, collectionId, navigation) {
    if (!index.collections)
        return index;
    const collections = index.collections.map((collection) => {
        if (collection.id !== collectionId)
            return collection;
        const pages = navigation.flatMap((group) => group.pages.map((page) => page.slug));
        return {
            ...collection,
            navigation,
            pages,
            defaultPage: pages[0] ?? collection.defaultPage,
        };
    });
    const seen = new Set();
    const pages = [];
    for (const collection of collections) {
        for (const slug of collection.pages) {
            if (seen.has(slug))
                continue;
            seen.add(slug);
            pages.push(slug);
        }
    }
    return { ...index, collections, pages };
}
