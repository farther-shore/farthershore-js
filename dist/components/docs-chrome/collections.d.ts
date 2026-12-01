/** A selectable documentation collection (a self-contained docs bundle). */
export type DocsCollection = {
    /** Stable id, used as the URL segment and for matching (e.g. "api"). */
    id: string;
    /** Human label for the selector/tab (e.g. "API reference"). */
    label: string;
    /** Optional tab image URL. The default selector renders it as an `<img src>`,
     *  so it must be an absolute/root-relative URL or data: URI. */
    icon?: string;
};
/** Inputs to {@link resolveActiveCollection} — every source is optional. */
export type ResolveActiveCollectionInput = {
    /** Explicit selection from the route (first path segment); highest precedence. */
    explicit?: string | null;
    /** Last persisted selection (scoped localStorage). */
    stored?: string | null;
    /** The doc's declared default collection. */
    defaultCollection?: string | null;
    /** The doc's full collection list. */
    collections?: ReadonlyArray<DocsCollection> | null;
};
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
export declare function resolveActiveCollection(input: ResolveActiveCollectionInput): string | null;
