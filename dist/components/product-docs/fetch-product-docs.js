// The docs pipeline: `current/_index.yaml` first, then each page's `.mdx`
// only when it is opened (with the env-host variant: `env/{name}/current`).
// A docs collection generated from the business contract
// (`generate: contract`) has no `.mdx`: its navigation and pages come from
// `api-reference.json`, fetched with the index.
//
// `docsBaseUrl` is the public docs CDN origin for this product
// (`https://documentation.farthershore-*/docs/{businessId}` — the docs
// bucket's custom domain, which serves a public GET/HEAD CORS policy), as
// provided by `boot.business.docsBaseUrl`.
//
// First load is one request for the index (two with a generated collection)
// plus one for the page being read; search and navigation work from the
// index alone (titles and descriptions). Results are memoized for the page
// session: complete successes are reused across route navigations; failures
// are evicted so the next visit retries. The CDN serves
// `Cache-Control: public,max-age=300`, which the browser HTTP cache honours.
import { BUSINESS_API_REFERENCE_FILE, readBusinessApiReference, withGeneratedCollection, } from "./api-reference-document.js";
import { parseBusinessDocsIndex, } from "./product-docs-index.js";
const FETCH_TIMEOUT_MS = 10_000;
function encodeDocsObjectPath(path) {
    return path
        .split("/")
        .filter(Boolean)
        .map((part) => encodeURIComponent(part))
        .join("/");
}
function docsPrefix(docsBaseUrl, options) {
    const envName = options.envName?.trim();
    return envName
        ? `${docsBaseUrl}/env/${encodeURIComponent(envName)}/current`
        : `${docsBaseUrl}/current`;
}
const cacheKey = (docsBaseUrl, options) => `${docsBaseUrl}|${options.envName?.trim() ?? ""}|${options.apiHost?.trim() ?? ""}`;
/**
 * The reference with every URL on `from` moved to `to`: the document's and
 * each endpoint's base URL, and the request samples' code. Pure: returns a
 * copy. A source that isn't an object is returned unchanged.
 */
function rebaseReference(source, from, to) {
    if (!source || typeof source !== "object" || Array.isArray(source)) {
        return source;
    }
    const raw = source;
    const rebase = (value) => (value === from ? to : value);
    const endpoints = Array.isArray(raw.endpoints)
        ? raw.endpoints.map((endpoint) => {
            if (!endpoint || typeof endpoint !== "object")
                return endpoint;
            const e = endpoint;
            return {
                ...e,
                baseUrl: rebase(e.baseUrl),
                samples: Array.isArray(e.samples)
                    ? e.samples.map((sample) => {
                        if (!sample || typeof sample !== "object")
                            return sample;
                        const s = sample;
                        return typeof s.code === "string"
                            ? { ...s, code: s.code.split(from).join(to) }
                            : s;
                    })
                    : e.samples,
            };
        })
        : raw.endpoints;
    return { ...raw, baseUrl: rebase(raw.baseUrl), endpoints };
}
/** The API reference: its JSON, `null` when it isn't published (404), or
 *  `undefined` when it couldn't be loaded (worth a retry). */
async function fetchReference(prefix) {
    try {
        const res = await fetch(`${prefix}/${BUSINESS_API_REFERENCE_FILE}`, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (res.status === 404 || res.status === 403)
            return null;
        if (!res.ok)
            return undefined;
        return (await res.json());
    }
    catch {
        return undefined;
    }
}
async function fetchBusinessDocsUncached(docsBaseUrl, options) {
    const prefix = docsPrefix(docsBaseUrl, options);
    try {
        const indexRes = await fetch(`${prefix}/_index.yaml`, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (!indexRes.ok)
            return { docs: null, complete: false };
        const index = parseBusinessDocsIndex(await indexRes.text());
        const generated = index.collections?.find((collection) => collection.generate === "contract");
        if (!generated)
            return { docs: { index }, complete: true };
        // A preview environment's docs may have no reference of their own: it
        // then shows the latest release's, labelled as such. A reference that
        // isn't published at all (before the first release) still gets its
        // overview page, which says so.
        let source = await fetchReference(prefix);
        let fromLatestRelease = false;
        let liveUrls = false;
        if (source === null && options.envName?.trim()) {
            source = await fetchReference(`${docsBaseUrl}/current`);
            fromLatestRelease = source !== null && source !== undefined;
            // The release's URLs are the live API's: point them at this portal's
            // API host when it's known, so a copied sample calls this environment.
            const releaseBase = source && typeof source === "object" && !Array.isArray(source)
                ? source.baseUrl
                : undefined;
            const apiHost = options.apiHost?.trim();
            if (fromLatestRelease && typeof releaseBase === "string") {
                if (apiHost) {
                    source = rebaseReference(source, releaseBase, `https://${apiHost}`);
                }
                else {
                    liveUrls = true;
                }
            }
        }
        const { navigation, reference } = readBusinessApiReference(source ?? null, generated, { fromLatestRelease, liveUrls });
        const complete = source !== undefined;
        return {
            docs: {
                index: withGeneratedCollection(index, generated.id, navigation),
                reference,
                ...(complete ? {} : { incomplete: true }),
            },
            complete,
        };
    }
    catch {
        return { docs: null, complete: false };
    }
}
const docsCache = new Map();
const pageCache = new Map();
/**
 * Clears the in-memory docs cache. For tests only.
 *
 * @category Docs
 */
export function _resetBusinessDocsCache() {
    docsCache.clear();
    pageCache.clear();
}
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
export function fetchBusinessDocs(docsBaseUrl, options = {}) {
    if (!docsBaseUrl)
        return Promise.resolve(null);
    const key = cacheKey(docsBaseUrl, options);
    const hit = docsCache.get(key);
    if (hit)
        return hit;
    const promise = fetchBusinessDocsUncached(docsBaseUrl, options).then(({ docs, complete }) => {
        // A failed index, or an API reference that failed to load, is not
        // kept: the next docs navigation retries (the parts that did load come
        // back from the browser HTTP cache).
        if (docs === null || !complete)
            docsCache.delete(key);
        return docs;
    });
    docsCache.set(key, promise);
    return promise;
}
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
export function fetchBusinessDocsPage(docsBaseUrl, slug, options = {}) {
    if (!docsBaseUrl || !slug)
        return Promise.resolve(null);
    const key = `${cacheKey(docsBaseUrl, options)}|${slug}`;
    const hit = pageCache.get(key);
    if (hit)
        return hit;
    const prefix = docsPrefix(docsBaseUrl, options);
    const promise = (async () => {
        try {
            const res = await fetch(`${prefix}/${encodeDocsObjectPath(slug)}.mdx`, {
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            });
            return res.ok ? await res.text() : null;
        }
        catch {
            return null;
        }
    })().then((source) => {
        if (source === null)
            pageCache.delete(key);
        return source;
    });
    pageCache.set(key, promise);
    return promise;
}
