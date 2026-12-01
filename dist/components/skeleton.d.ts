import type { ReactNode } from "react";
export type FsSkeletonVariant = "line" | "title" | "block" | "pill" | "circle";
export interface FsSkeletonProps {
    /** The shape to reserve. `line` is a body-text bar, `title` a heading bar,
     *  `block` a card-sized panel, `pill` a badge/button, `circle` an avatar.
     *  @default "line" */
    variant?: FsSkeletonVariant;
    /** Appended to the root, e.g. to size one bar for a specific layout. */
    className?: string;
}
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
export declare function FsSkeleton({ variant, className }: FsSkeletonProps): import("react").JSX.Element;
export interface FsSkeletonGroupProps {
    /** Accessible name of the busy region. @default "Loading" */
    label?: string;
    /** How many `line` bars to render when no children are given. @default 3 */
    lines?: number;
    /** Appended to the root. */
    className?: string;
    /** Custom bars (any arrangement of {@link FsSkeleton}). */
    children?: ReactNode;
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
export declare function FsSkeletonGroup({ label, lines, className, children, }: FsSkeletonGroupProps): import("react").JSX.Element;
/**
 * INTERNAL (not exported from the package index): what a managed gate renders
 * while it cannot decide yet. Under `<FartherShoreRoot>` that is the Root's
 * single pending view (its `splash`), so every hold between resolve and the
 * first app paint is the SAME node — one continuous placeholder instead of a
 * different interim message per gate. Mounted standalone (no Root), a gate
 * falls back to an inline skeleton card.
 */
export declare function ManagedPending({ className }: {
    className?: string;
}): import("react").JSX.Element;
