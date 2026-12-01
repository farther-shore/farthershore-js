// Ported verbatim from apps/dev-portal/src/lib/product-docs-index.ts —
// `_index.yaml` parsing for the R2 docs pipeline. Only the YAML engine differs:
// the SDK ships no `yaml` dependency, so `parseYamlLite` stands in.
import { parseYamlLite } from "./yaml-lite.js";
const LANGUAGE_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const COLLECTION_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
function normalizeLanguages(input) {
    if (!Array.isArray(input))
        return undefined;
    const languages = [];
    for (const entry of input) {
        if (!entry || typeof entry !== "object")
            continue;
        const raw = entry;
        const id = typeof raw.id === "string" ? raw.id.trim() : "";
        const label = typeof raw.label === "string" ? raw.label.trim() : "";
        if (!id || !LANGUAGE_ID_PATTERN.test(id) || !label)
            continue;
        // Core validated the declaration before publishing; read aliases
        // leniently (strings only, lowercased) so tabs match them.
        const aliases = Array.isArray(raw.aliases)
            ? raw.aliases
                .filter((alias) => typeof alias === "string")
                .map((alias) => alias.trim().toLowerCase())
                .filter((alias) => alias.length > 0)
            : [];
        languages.push({
            id,
            label,
            icon: typeof raw.icon === "string" ? raw.icon : undefined,
            ...(aliases.length > 0 ? { aliases } : {}),
        });
    }
    return languages.length > 0 ? languages : undefined;
}
/** Whether a page slug's `/`-segments are safe as URL/R2-key path parts — no
 *  traversal (`.`/`..`), empty/whitespace, or backslash segments. Mirrors the
 *  core parser's guard so the SDK never renders a slug core would reject at
 *  publish. */
function isSafeDocsSlug(slug) {
    return slug.split("/").every((segment) => {
        const trimmed = segment.trim();
        return (trimmed !== "" &&
            trimmed !== "." &&
            trimmed !== ".." &&
            !segment.includes("\\") &&
            // Core's R2 encoder trims segments before writing; an untrimmed segment
            // here would fetch a key that was never published.
            segment === trimmed);
    });
}
function normalizePage(input, slugPrefix) {
    if (!input || typeof input !== "object")
        return null;
    const raw = input;
    const slug = typeof raw.slug === "string" ? raw.slug.trim() : "";
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!slug || !title)
        return null;
    // Drop a page whose slug would traverse or break the R2 key/URL path — the
    // lenient counterpart to the core parser's throw (see isSafeDocsSlug).
    if (!isSafeDocsSlug(slug))
        return null;
    // In collection mode the slug is qualified with the collection id so it
    // doubles as the URL segment and R2 key prefix (`<id>/<slug>`).
    const qualifiedSlug = slugPrefix ? `${slugPrefix}/${slug}` : slug;
    const layout = raw.layout === "codeRail" || raw.layout === "prose"
        ? raw.layout
        : undefined;
    return {
        slug: qualifiedSlug,
        title,
        description: typeof raw.description === "string" ? raw.description : undefined,
        icon: typeof raw.icon === "string" ? raw.icon : undefined,
        badge: typeof raw.badge === "string" ? raw.badge : undefined,
        layout,
        hidden: raw.hidden === true,
    };
}
/** Parse a `navigation` block into groups, dropping empty ones. When
 *  `slugPrefix` is set (collection mode), page slugs are qualified with it. */
function parseNavigation(input, slugPrefix) {
    const groupsInput = Array.isArray(input) ? input : [];
    const navigation = [];
    for (const group of groupsInput) {
        if (!group || typeof group !== "object")
            continue;
        const g = group;
        const pages = Array.isArray(g.pages)
            ? g.pages
                .map((page) => normalizePage(page, slugPrefix))
                .filter((page) => Boolean(page))
            : [];
        if (pages.length === 0)
            continue;
        navigation.push({
            title: typeof g.title === "string" ? g.title : "Docs",
            icon: typeof g.icon === "string" ? g.icon : undefined,
            pages,
        });
    }
    return navigation;
}
/** Flattened, de-duplicated slugs across a navigation, in order. */
function flattenNavigationSlugs(navigation) {
    const seen = new Set();
    const slugs = [];
    for (const group of navigation) {
        for (const page of group.pages) {
            if (seen.has(page.slug))
                continue;
            seen.add(page.slug);
            slugs.push(page.slug);
        }
    }
    return slugs;
}
/** Parse an optional `collections` block. Each collection is a self-contained
 *  bundle whose page slugs are qualified with its id. Collections with an
 *  invalid/duplicate id or no valid pages are dropped; an all-empty result is
 *  `undefined` (the index falls back to a single flat bundle). */
// A collection's icon is rendered as an `<img src>` (see DocsCollectionSelector),
// so only an absolute or root-relative URL — or a data: URI — is a usable image
// source. A bare token (e.g. "book-open") would resolve against the current
// /docs route and 404 as a broken image, so the lenient reader drops it. (This
// is deliberately distinct from a nav *page* icon, which is a glyph key rendered
// via <DocIcon>.)
function normalizeCollectionIcon(raw) {
    if (typeof raw !== "string")
        return undefined;
    const icon = raw.trim();
    return /^(https?:\/\/|\/|data:)/.test(icon) ? icon : undefined;
}
/** A generated collection's tab label when it declares none. */
const GENERATED_COLLECTION_LABEL = "API reference";
function normalizeCollections(input) {
    if (!Array.isArray(input))
        return undefined;
    const collections = [];
    const seenIds = new Set();
    let generated = false;
    for (const entry of input) {
        if (!entry || typeof entry !== "object")
            continue;
        const raw = entry;
        const id = typeof raw.id === "string" ? raw.id.trim() : "";
        const rawLabel = typeof raw.label === "string" ? raw.label.trim() : "";
        if (!id || !COLLECTION_ID_PATTERN.test(id) || seenIds.has(id))
            continue;
        if (raw.generate === "contract") {
            // Generated from the contract: its pages come from api-reference.json
            // (fetchBusinessDocs fills them in). Only the first one counts.
            if (generated)
                continue;
            generated = true;
            seenIds.add(id);
            const title = typeof raw.title === "string" ? raw.title.trim() : "";
            collections.push({
                id,
                label: rawLabel || GENERATED_COLLECTION_LABEL,
                icon: normalizeCollectionIcon(raw.icon),
                defaultPage: "",
                navigation: [],
                pages: [],
                generate: "contract",
                ...(title ? { title } : {}),
            });
            continue;
        }
        const label = rawLabel;
        if (!label)
            continue;
        const navigation = parseNavigation(raw.navigation, id);
        if (navigation.length === 0)
            continue;
        const pages = flattenNavigationSlugs(navigation);
        const rawDefault = typeof raw.defaultPage === "string" ? raw.defaultPage.trim() : "";
        const qualifiedDefault = rawDefault ? `${id}/${rawDefault}` : "";
        const defaultPage = qualifiedDefault && pages.includes(qualifiedDefault)
            ? qualifiedDefault
            : pages[0];
        seenIds.add(id);
        collections.push({
            id,
            label,
            icon: normalizeCollectionIcon(raw.icon),
            defaultPage,
            navigation,
            pages,
        });
    }
    return collections.length > 0 ? collections : undefined;
}
/**
 * Parses the YAML source of a docs index into navigation, pages, and defaults.
 * Parsing is lenient: invalid pages, groups, languages, and collections are
 * dropped rather than rejected.
 *
 * A page without a slug or title, or with an unsafe slug (empty, `.`, `..`, or
 * backslash segments), is dropped, as is any group left with no pages. An
 * unknown `defaultPage` falls back to the first page.
 *
 * @param source The index YAML text.
 * @returns The parsed docs index.
 * @example
 * ```ts
 * import { parseBusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * const index = parseBusinessDocsIndex(`
 * title: Acme API
 * navigation:
 *   - title: Getting started
 *     pages:
 *       - slug: introduction
 *         title: Introduction
 * `);
 * // index.pages => ["introduction"]
 * ```
 * @category Docs
 */
export function parseBusinessDocsIndex(source) {
    const raw = (parseYamlLite(source) ?? {});
    const languages = normalizeLanguages(raw.languages);
    const declaredLanguageIds = new Set((languages ?? []).map((language) => language.id));
    const defaultLanguage = typeof raw.defaultLanguage === "string" &&
        declaredLanguageIds.has(raw.defaultLanguage)
        ? raw.defaultLanguage
        : undefined;
    const title = typeof raw.title === "string" ? raw.title : undefined;
    const description = typeof raw.description === "string" ? raw.description : undefined;
    const version = typeof raw.version === "string" ? raw.version : undefined;
    const parsedCollections = normalizeCollections(raw.collections);
    // A generated collection alone is not a docs set (it needs a written one).
    const collections = parsedCollections?.some((c) => c.generate !== "contract")
        ? parsedCollections
        : undefined;
    if (collections) {
        // Multi-collection mode: top-level navigation is empty; `pages` span every
        // collection (qualified slugs) for the fetch loop, and `defaultPage` is the
        // default collection's landing page.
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
        const requestedDefault = typeof raw.defaultCollection === "string"
            ? raw.defaultCollection.trim()
            : "";
        // Docs open on a written collection; a generated one never is the default.
        const written = collections.filter((c) => c.generate !== "contract");
        const defaultCollection = written.some((c) => c.id === requestedDefault)
            ? requestedDefault
            : written[0].id;
        const active = collections.find((c) => c.id === defaultCollection);
        return {
            title,
            description,
            defaultPage: active.defaultPage,
            version,
            languages,
            defaultLanguage,
            navigation: [],
            pages,
            collections,
            defaultCollection,
        };
    }
    const navigation = parseNavigation(raw.navigation);
    const pages = flattenNavigationSlugs(navigation);
    return {
        title,
        description,
        defaultPage: typeof raw.defaultPage === "string" && pages.includes(raw.defaultPage)
            ? raw.defaultPage
            : pages[0],
        version,
        languages,
        defaultLanguage,
        navigation,
        pages,
    };
}
/**
 * Lists every page entry in a docs index, in navigation order. With
 * collections, it lists the pages of every collection in turn. Hidden pages
 * are included.
 *
 * @param index The docs index, or any object with its `navigation` and `collections`.
 * @returns Every page entry, in navigation order.
 * @example
 * ```ts
 * import { flattenBusinessDocsPages } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * const titles = flattenBusinessDocsPages(index).map((page) => page.title);
 * ```
 * @category Docs
 */
export function flattenBusinessDocsPages(index) {
    if (index.collections) {
        return index.collections.flatMap((collection) => collection.navigation.flatMap((group) => group.pages));
    }
    return index.navigation.flatMap((group) => group.pages);
}
/**
 * Finds a page entry in a docs index by its slug.
 *
 * @param index The docs index.
 * @param slug The page slug to look up.
 * @returns The page entry, or `null` when no page has that slug.
 * @example
 * ```ts
 * import { findBusinessDocsPage } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * const page = findBusinessDocsPage(index, "guides/quickstart");
 * document.title = page?.title ?? "Documentation";
 * ```
 * @category Docs
 */
export function findBusinessDocsPage(index, slug) {
    return (flattenBusinessDocsPages(index).find((page) => page.slug === slug) ?? null);
}
