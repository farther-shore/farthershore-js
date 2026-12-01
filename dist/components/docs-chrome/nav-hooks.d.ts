import { type Dispatch, type SetStateAction } from "react";
/** Test-only: reset the cross-navigation collapsed-group memory between cases. */
export declare function __resetDocsNavOpenGroups(): void;
export type UseOpenGroupsResult = {
    /** Whether a group is expanded. Every group starts expanded. */
    isGroupOpen: (title: string) => boolean;
    /** Collapse or re-expand one group; the others are untouched. */
    toggleGroup: (title: string) => void;
};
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
export declare function useOpenGroups(activeGroupTitle: string | null): UseOpenGroupsResult;
/** Minimal heading shape both renderers share (depth-tagged TOC entries). */
export type SpyHeading = {
    id: string;
    depth: number;
};
/**
 * Track which h2 (`depth === 2`) heading is currently in view, for the active
 * sidebar sub-tree highlight. Observes every h2 element by id with a bottom
 * root-margin so a heading counts as "active" once it scrolls near the top,
 * and seeds the active id to the first h2 so something is highlighted before
 * the first scroll. Re-runs when the heading set or `key` (the current slug)
 * changes. Returns `[activeHeadingId, setActiveHeadingId]` — the setter lets a
 * sub-tree link mark itself active on click (both renderers do this).
 */
export declare function useHeadingSpy(headings: ReadonlyArray<SpyHeading>, key: string): [string | null, Dispatch<SetStateAction<string | null>>];
