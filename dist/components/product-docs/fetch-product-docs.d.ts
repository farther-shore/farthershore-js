import { type BusinessDocsReference } from "./api-reference-document.js";
import { type BusinessDocsIndex } from "./product-docs-index.js";
export type BusinessDocs = {
    /**
     * The parsed docs index: navigation, page list, and defaults. A generated
     * collection's navigation is filled in from the API reference.
     */
    index: BusinessDocsIndex;
    /**
     * The pages of the collection generated from the business contract (an
     * overview and one endpoint page each), when the index declares one.
     */
    reference?: BusinessDocsReference;
    /**
     * True when part of the docs failed to load (the API reference timed out,
     * returned an error or invalid JSON): what loaded is shown, the result is
     * not cached, and the reader fetches again on the next navigation.
     */
    incomplete?: boolean;
};
export type FetchBusinessDocsOptions = {
    /**
     * Name of the environment whose docs to load, for a portal running in a
     * non-production environment. Omit it to load the current docs.
     */
    envName?: string | null;
    /**
     * This portal's API host (`business.gatewayHost`). When a preview shows the
     * latest release's API reference, its URLs (endpoint bars, samples) are
     * rewritten to this host; without it, the label says they point at the
     * live API.
     */
    apiHost?: string | null;
};
/**
 * Clears the in-memory docs cache. For tests only.
 *
 * @category Docs
 */
export declare function _resetBusinessDocsCache(): void;
/**
 * Loads your published docs index: navigation, pages, languages and
 * collections. Page bodies are not loaded here; use
 * {@link fetchBusinessDocsPage} for the page being read. When the index
 * declares a collection generated from your API (`generate: contract`), its
 * API reference is loaded too, as `reference`. No sign-in is needed; docs are
 * public.
 *
 * Results are cached for the page session. A failed or incomplete result is
 * not cached, so the next call retries. Each request times out after 10
 * seconds.
 *
 * @param docsBaseUrl The docs base URL from the bootstrap (`business.docsBaseUrl`).
 * @param options Which environment's docs to load. Optional.
 * @returns The docs index (and API reference), or `null` when `docsBaseUrl`
 *   is empty, no docs are published, or the index cannot be loaded.
 * @example
 * ```ts
 * import { fetchBusinessDocs } from "@farthershore/farthershore-js/components";
 *
 * declare const docsBaseUrl: string;
 *
 * const docs = await fetchBusinessDocs(docsBaseUrl);
 * if (docs) {
 *   console.log(docs.index.pages); // every page slug, in navigation order
 * }
 * ```
 * @category Docs
 */
export declare function fetchBusinessDocs(docsBaseUrl: string, options?: FetchBusinessDocsOptions): Promise<BusinessDocs | null>;
/**
 * Loads one published docs page's source (`.mdx`). Pages of a collection
 * generated from your API have no source: they come with
 * {@link fetchBusinessDocs} as `reference`.
 *
 * Results are cached for the page session; a failure is not cached, so the
 * next call retries. The request times out after 10 seconds.
 *
 * @param docsBaseUrl The docs base URL from the bootstrap (`business.docsBaseUrl`).
 * @param slug The page slug, e.g. `guides/quickstart`.
 * @param options Which environment's docs to load. Optional.
 * @returns The page source, or `null` when it can't be loaded.
 * @example
 * ```ts
 * import { fetchBusinessDocsPage } from "@farthershore/farthershore-js/components";
 *
 * declare const docsBaseUrl: string;
 *
 * const source = await fetchBusinessDocsPage(docsBaseUrl, "guides/quickstart");
 * ```
 * @category Docs
 */
export declare function fetchBusinessDocsPage(docsBaseUrl: string, slug: string, options?: FetchBusinessDocsOptions): Promise<string | null>;
