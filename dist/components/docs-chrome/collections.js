// Shared docs collection primitives (pure, no React).
//
// A "collection" is a self-contained docs bundle (its own `_index.yaml` +
// pages). A product may expose several collections — e.g. narrative "Docs"
// alongside an "API reference" — and the reader picks ONE active collection,
// which selects the bundle to render. Collections are a ROUTE-BEARING axis
// (each maps to a URL segment and an R2 key prefix), distinct from the
// in-bundle `language` axis (a page-scoped filter). The default portal renders
// the switcher as a tab bar, but that visual is the host's — this layer is
// presentation-neutral (hence "collection", not "tab").
//
// CRITICAL invariant: a doc with NO collections renders BYTE-IDENTICALLY to how
// it did before collections existed. `resolveActiveCollection` returns `null`
// (the "no collections" sentinel) whenever there are none, and every consumer
// treats null as "single bundle → render it directly, no tab bar".
/**
 * Picks which docs collection is active. Checks the route selection, then the
 * stored selection, then the default collection, then the first collection.
 *
 * A candidate only wins when it is one of `collections`, so an unknown route
 * segment or a stale stored value falls through to the next source. With no
 * collections at all the result is `null`: render the single docs bundle and
 * show no collection switcher.
 *
 * @param input The candidate sources and the collection list. Every field is optional.
 * @returns The active collection id, or `null` when there are no collections.
 * @example
 * ```ts
 * import { resolveActiveCollection } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * const active = resolveActiveCollection({
 *   explicit: "api",
 *   defaultCollection: "guides",
 *   collections: [
 *     { id: "guides", label: "Guides" },
 *     { id: "api", label: "API reference" },
 *   ],
 * });
 * // active === "api"
 * ```
 * @category Docs
 */
export function resolveActiveCollection(input) {
    const collections = input.collections ?? [];
    if (collections.length === 0)
        return null;
    const known = new Set(collections.map((collection) => collection.id));
    const candidates = [input.explicit, input.stored, input.defaultCollection];
    for (const candidate of candidates) {
        if (candidate && known.has(candidate))
            return candidate;
    }
    return collections[0]?.id ?? null;
}
