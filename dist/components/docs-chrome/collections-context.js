"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Docs collection context + the selector/state pieces that drive multi-bundle
// ("collection") docs. Mirrors the language context seam in language-context.tsx:
// a consumer rendered WITHOUT a provider gets a safe default (activeCollection =
// null, i.e. "no collections → single bundle"), so the selector is inert in a
// single-bundle doc.
//
// Collections are ROUTE-BEARING (each is its own bundle at a URL/key prefix), so
// switching NAVIGATES via an injected `onSelect` rather than reflecting a query
// param the way the language axis does — that axis only filters within one
// already-loaded bundle. Keeping navigation injected leaves this layer
// dependency-light (no product-docs/router import), so the dashboard can import
// it through ./components/docs-chrome without the whole kit.
import { createContext, useContext, useMemo } from "react";
import { resolveActiveCollection } from "./collections.js";
const DEFAULT_COLLECTIONS_CONTEXT = {
    activeCollection: null,
    collections: [],
    // No provider → switching is a no-op (there is nothing to switch).
    setCollection: () => { },
};
const DocsCollectionsCtx = createContext(DEFAULT_COLLECTIONS_CONTEXT);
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
export const DocsCollectionsProvider = DocsCollectionsCtx.Provider;
/** Read the active docs collection. Unprovided → `{ activeCollection: null, … }`. */
export function useDocsCollections() {
    return useContext(DocsCollectionsCtx);
}
/**
 * Derives the active-collection context value from the route: the URL segment
 * is the source of truth (see `resolveActiveCollection` precedence), so there is
 * no separate persisted state — a bare `/docs` falls back to `defaultCollection`
 * then `collections[0]`. `setCollection` invokes `onSelect` so the host
 * navigates; the resulting route change re-derives `activeCollection`. SSR-safe:
 * a pure derivation from props, no window access.
 */
export function useDocsCollectionsState(options) {
    const { collections, defaultCollection, routeCollection, onSelect } = options;
    const activeCollection = resolveActiveCollection({
        explicit: routeCollection ?? null,
        defaultCollection,
        collections,
    });
    const setCollection = useMemo(() => {
        return (id) => {
            // Already on this collection → no navigation (don't jump the reader back
            // to its landing page).
            if (id === activeCollection)
                return;
            const collection = collections.find((entry) => entry.id === id);
            if (!collection)
                return;
            onSelect?.(collection);
        };
    }, [collections, onSelect, activeCollection]);
    return useMemo(() => ({ activeCollection, collections, setCollection }), [activeCollection, collections, setCollection]);
}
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
export function DocsCollectionSelector({ className, } = {}) {
    const { activeCollection, collections, setCollection } = useDocsCollections();
    if (collections.length <= 1)
        return null;
    const active = activeCollection ?? collections[0]?.id;
    return (_jsx("div", { className: className, role: "group", "aria-label": "Documentation collections", children: collections.map((collection) => (_jsxs("button", { type: "button", "aria-pressed": collection.id === active, onClick: () => setCollection(collection.id), children: [collection.icon && (_jsx("img", { src: collection.icon, alt: "", "aria-hidden": "true" })), collection.label] }, collection.id))) }));
}
