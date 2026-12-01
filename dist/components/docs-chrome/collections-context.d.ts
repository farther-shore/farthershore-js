import { type DocsCollection } from "./collections.js";
export type DocsCollectionsContextValue = {
    /** The resolved active collection id, or null when there are no collections. */
    activeCollection: string | null;
    /** The full collection list (empty when unprovided / single bundle). */
    collections: ReadonlyArray<DocsCollection>;
    /** Switch the active collection (persists + lets the host navigate to it). */
    setCollection: (id: string) => void;
};
/**
 * Provides the active docs collection to `DocsCollectionSelector` and any other
 * collection-aware docs component below it. Without a provider there are no
 * collections, so the docs render as a single bundle.
 *
 * Pass a `value` with the active collection id, the collection list, and a
 * `setCollection` callback that navigates to the chosen collection.
 *
 * @param props - `value` is the collection context (active id, collection
 *   list, `setCollection`); `children` render inside it.
 * @example
 * ```tsx
 * import {
 *   DocsCollectionSelector,
 *   DocsCollectionsProvider,
 * } from "@farthershore/farthershore-js/components/docs-chrome";
 * import type { DocsCollectionsContextValue } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * declare const navigate: (path: string) => void;
 *
 * const collections: DocsCollectionsContextValue = {
 *   activeCollection: "guides",
 *   collections: [
 *     { id: "guides", label: "Guides" },
 *     { id: "api", label: "API reference" },
 *   ],
 *   setCollection: (id) => navigate(`/docs/${id}`),
 * };
 *
 * export function DocsHeader() {
 *   return (
 *     <DocsCollectionsProvider value={collections}>
 *       <DocsCollectionSelector className="docs-tabs" />
 *     </DocsCollectionsProvider>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare const DocsCollectionsProvider: import("react").Provider<DocsCollectionsContextValue>;
/** Read the active docs collection. Unprovided → `{ activeCollection: null, … }`. */
export declare function useDocsCollections(): DocsCollectionsContextValue;
export type UseDocsCollectionsStateOptions = {
    /** The doc's full collection list. */
    collections: ReadonlyArray<DocsCollection>;
    /** The doc's declared default collection. */
    defaultCollection?: string | null;
    /**
     * The collection id encoded in the current route (first path segment). The
     * URL is the source of truth for this route-bearing axis, so it wins;
     * `defaultCollection` then `collections[0]` are the fallbacks for a bare
     * `/docs`.
     */
    routeCollection?: string | null;
    /**
     * Called when the user picks a DIFFERENT collection, so the host can navigate
     * to its landing page. Keeps this layer router-agnostic (no product-docs /
     * router dependency); the route change is what actually flips the active tab.
     */
    onSelect?: (collection: DocsCollection) => void;
};
/**
 * Derives the active-collection context value from the route: the URL segment
 * is the source of truth (see `resolveActiveCollection` precedence), so there is
 * no separate persisted state — a bare `/docs` falls back to `defaultCollection`
 * then `collections[0]`. `setCollection` invokes `onSelect` so the host
 * navigates; the resulting route change re-derives `activeCollection`. SSR-safe:
 * a pure derivation from props, no window access.
 */
export declare function useDocsCollectionsState(options: UseDocsCollectionsStateOptions): DocsCollectionsContextValue;
export type DocsCollectionSelectorProps = {
    /** Class name added to the selector's root element. */
    className?: string;
};
/**
 * Unstyled switcher that renders one button per docs collection, for you to
 * style as a tab bar. It renders nothing when there is one collection or none.
 *
 * It reads and changes the active collection through the nearest
 * `DocsCollectionsProvider`. It ships no CSS; the active button carries
 * `aria-pressed="true"` so you can style it.
 *
 * @param props The selector props.
 * @example
 * ```tsx
 * import {
 *   DocsCollectionSelector,
 *   DocsCollectionsProvider,
 * } from "@farthershore/farthershore-js/components/docs-chrome";
 * import type { DocsCollectionsContextValue } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * declare const collections: DocsCollectionsContextValue;
 *
 * export function DocsTabs() {
 *   return (
 *     <DocsCollectionsProvider value={collections}>
 *       <DocsCollectionSelector className="docs-tabs" />
 *     </DocsCollectionsProvider>
 *   );
 * }
 * ```
 * @category Docs
 */
export declare function DocsCollectionSelector({ className, }?: DocsCollectionSelectorProps): import("react").JSX.Element | null;
