import { type DocsEndpoint, type DocsHttpMethod } from "../docs-chrome/reference-model.js";
import type { BusinessDocsCollection, BusinessDocsIndex, BusinessDocsNavGroup } from "./product-docs-index.js";
/** The file the reference is published as, next to `_index.yaml`. */
export declare const BUSINESS_API_REFERENCE_FILE = "api-reference.json";
/** The overview page's slug within a generated collection (its landing
 *  page). Endpoint slugs always start with an HTTP method, so none is this. */
export declare const BUSINESS_API_REFERENCE_OVERVIEW_SLUG = "overview";
/** One endpoint as the overview lists it. */
export type BusinessDocsReferenceEntry = {
    /** The endpoint page's slug (collection-qualified). */
    slug: string;
    method: DocsHttpMethod;
    path: string;
    title: string;
    /** False when the endpoint needs no API key. */
    keyed: boolean;
};
/** The generated collection's overview page. */
export type BusinessDocsReferenceOverviewData = {
    /** The overview page's slug (collection-qualified). */
    slug: string;
    /** The page title, e.g. "Overview". */
    title: string;
    /** The API's base URL, when it has one. */
    baseUrl?: string;
    /** The header keyed endpoints send the API key in; absent when every
     *  endpoint is public. */
    authHeader?: string;
    groups: Array<{
        title: string;
        description?: string;
        endpoints: BusinessDocsReferenceEntry[];
    }>;
};
/** The pages of a docs collection generated from the contract. */
export type BusinessDocsReference = {
    /** The generated collection's id. */
    collection: string;
    overview: BusinessDocsReferenceOverviewData;
    /** Endpoint pages by collection-qualified slug. */
    endpoints: Record<string, DocsEndpoint>;
    /** True when this environment has no reference of its own and these pages
     *  are the latest release's (readers are told so). */
    fromLatestRelease?: boolean;
    /** With `fromLatestRelease`: its URLs still point at the live API (this
     *  portal's own API host isn't known). */
    liveUrls?: boolean;
};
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
export declare function readBusinessApiReference(source: unknown, collection: Pick<BusinessDocsCollection, "id" | "label" | "title">, options?: {
    fromLatestRelease?: boolean;
    liveUrls?: boolean;
}): {
    navigation: BusinessDocsNavGroup[];
    reference: BusinessDocsReference;
};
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
export declare function withGeneratedCollection(index: BusinessDocsIndex, collectionId: string, navigation: BusinessDocsNavGroup[]): BusinessDocsIndex;
