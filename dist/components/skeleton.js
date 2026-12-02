"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { usePendingView } from "../react/mounted-context.js";
import { cx } from "./_internal.js";
import { LoadingText } from "./loading-text.js";
/**
 * One loading placeholder in the shape of the content it stands in for, so
 * nothing jumps when the content arrives. It is decorative and hidden from
 * assistive tech; group bars in an {@link FsSkeletonGroup} to announce
 * loading.
 *
 * It renders `.fs-skeleton` and `.fs-skeleton--<variant>` class names with no
 * styling; your stylesheet decides fill, radius and animation.
 *
 * @param props The shape to reserve and an optional class name.
 * @example
 * ```tsx
 * import {
 *   FsSkeleton,
 *   FsSkeletonGroup,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function ProfileSkeleton() {
 *   return (
 *     <FsSkeletonGroup label="Loading profile">
 *       <FsSkeleton variant="circle" />
 *       <FsSkeleton variant="title" />
 *       <FsSkeleton variant="line" className="profile-bio" />
 *     </FsSkeletonGroup>
 *   );
 * }
 * ```
 * @category Layout
 */
export function FsSkeleton({ variant = "line", className }) {
    return (_jsx("span", { className: cx("fs-skeleton", `fs-skeleton--${variant}`, className), "aria-hidden": "true" }));
}
/**
 * A labelled loading region made of skeleton bars, to use in place of a
 * "Loading…" message. Assistive tech finds one named busy region; no text is
 * shown.
 *
 * With no children it renders `lines` line-shaped bars.
 *
 * @param props The accessible label, bar count or custom bars, and an
 *   optional class name.
 * @example
 * ```tsx
 * import { FsSkeletonGroup } from "@farthershore/farthershore-js/components";
 *
 * export function InvoicesLoading() {
 *   return <FsSkeletonGroup label="Loading invoices" lines={4} />;
 * }
 * ```
 * @category Layout
 */
export function FsSkeletonGroup({ label = "Loading", lines = 3, className, children, }) {
    return (_jsxs("div", { className: cx("fs-skeleton-group", className), role: "status", "aria-label": label, children: [_jsx(LoadingText, { children: label }), children ??
                Array.from({ length: lines }, (_, i) => (_jsx(FsSkeleton, { variant: "line" }, i)))] }));
}
/**
 * INTERNAL (not exported from the package index): what a managed gate renders
 * while it cannot decide yet. Under `<FartherShoreRoot>` that is the Root's
 * single pending view (its `splash`), so every hold between resolve and the
 * first app paint is the SAME node — one continuous placeholder instead of a
 * different interim message per gate. Mounted standalone (no Root), a gate
 * falls back to an inline skeleton card.
 */
export function ManagedPending({ className }) {
    const pending = usePendingView();
    if (pending !== undefined)
        return _jsx(_Fragment, { children: pending });
    return (_jsx("section", { className: cx("fs-card", className), children: _jsx(FsSkeletonGroup, { lines: 3 }) }));
}
