"use client";
// Shared docs-nav hooks, extracted so the dashboard platform-docs renderer and
// the SDK product-docs renderer run the EXACT same nav behavior (no drift
// between two hand-maintained copies):
//
//   useOpenGroups  — nav groups start expanded; collapsed groups stay
//                    collapsed across the per-navigation remount.
//   useHeadingSpy  — the IntersectionObserver h2 scroll-spy both renderers run.
import { useCallback, useEffect, useState, } from "react";
/* ── useOpenGroups: remount-safe multi-open accordion ──────────────── */
// Collapsed-group memory that survives the per-navigation remount of the docs
// shell. The platform docs route is a single `[[...slug]]/page.tsx` with no
// wrapping layout, so the App Router re-mounts the whole shell on every page
// navigation; a plain `useState` would re-expand every group the reader had
// collapsed. We stash the collapsed set in a module-level Set so it carries
// across remounts.
//
// Client-only by construction: it is never written during SSR (writes happen
// in an effect), so the server snapshot stays empty and the first hydration
// matches the all-expanded default. On a full page load the module is freshly
// evaluated (empty), so there is no hydration mismatch.
const collapsedGroupsMemory = new Set();
/** Test-only: reset the cross-navigation collapsed-group memory between cases. */
export function __resetDocsNavOpenGroups() {
    collapsedGroupsMemory.clear();
}
/**
 * Docs nav group state: every group starts EXPANDED and the reader can
 * collapse any of them. Collapsed groups stay collapsed across the
 * per-navigation shell remount (via `collapsedGroupsMemory`); landing on a page
 * inside a collapsed group (`activeGroupTitle`) re-expands that group.
 *
 * Own this ONCE per shell and share the result across the sidebar + mobile
 * drawer nav instances — two states writing the shared memory would race
 * last-writer-wins and drop a group collapsed in the other pane.
 */
export function useOpenGroups(activeGroupTitle) {
    const [collapsedGroups, setCollapsedGroups] = useState(() => {
        const initial = new Set(collapsedGroupsMemory);
        if (activeGroupTitle)
            initial.delete(activeGroupTitle);
        return initial;
    });
    useEffect(() => {
        if (!activeGroupTitle)
            return;
        setCollapsedGroups((current) => {
            if (!current.has(activeGroupTitle))
                return current;
            const next = new Set(current);
            next.delete(activeGroupTitle);
            return next;
        });
    }, [activeGroupTitle]);
    // Remember the collapsed set so the next navigation's remount restores it.
    useEffect(() => {
        collapsedGroupsMemory.clear();
        collapsedGroups.forEach((title) => collapsedGroupsMemory.add(title));
    }, [collapsedGroups]);
    const toggleGroup = useCallback((title) => {
        setCollapsedGroups((current) => {
            const next = new Set(current);
            if (next.has(title))
                next.delete(title);
            else
                next.add(title);
            return next;
        });
    }, []);
    const isGroupOpen = useCallback((title) => !collapsedGroups.has(title), [collapsedGroups]);
    return { isGroupOpen, toggleGroup };
}
/**
 * Track which h2 (`depth === 2`) heading is currently in view, for the active
 * sidebar sub-tree highlight. Observes every h2 element by id with a bottom
 * root-margin so a heading counts as "active" once it scrolls near the top,
 * and seeds the active id to the first h2 so something is highlighted before
 * the first scroll. Re-runs when the heading set or `key` (the current slug)
 * changes. Returns `[activeHeadingId, setActiveHeadingId]` — the setter lets a
 * sub-tree link mark itself active on click (both renderers do this).
 */
export function useHeadingSpy(headings, key) {
    const [activeHeadingId, setActiveHeadingId] = useState(null);
    useEffect(() => {
        const h2Ids = headings.filter((h) => h.depth === 2).map((h) => h.id);
        if (h2Ids.length === 0) {
            setActiveHeadingId(null);
            return;
        }
        setActiveHeadingId(h2Ids[0] ?? null);
        const elements = h2Ids
            .map((id) => document.getElementById(id))
            .filter((el) => el !== null);
        if (elements.length === 0)
            return;
        const observer = new IntersectionObserver((entries) => {
            const visible = entries
                .filter((entry) => entry.isIntersecting)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
            if (visible[0])
                setActiveHeadingId(visible[0].target.id);
        }, { rootMargin: "0% 0% -75% 0%", threshold: 0 });
        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
        // `key` (the current slug) is an intentional re-run trigger alongside the
        // heading set — the SDK eslint config does not run exhaustive-deps.
    }, [headings, key]);
    return [activeHeadingId, setActiveHeadingId];
}
