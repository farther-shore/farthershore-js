import type { ComponentType, ReactNode } from "react";
/**
 * Wrap a managed component so a render throw degrades to a contained notice.
 *
 * `label` is what the fallback calls the component to a READER ("Usage", not
 * "UsageCard"), so the message reads like the product rather than the SDK.
 */
/**
 * INTERNAL: the boundary `makeSafe` wraps a component in, usable directly by
 * a part family's `Root` (which lets a builder replace the fallback).
 */
export declare function SafeBoundary({ label, renderError, children, }: {
    /** What the fallback calls the component to a reader ("API keys"). */
    label: string;
    /** Replace the default contained-failure notice. */
    renderError?: (error: Error, reset: () => void) => ReactNode;
    children: ReactNode;
}): ReactNode;
export declare function makeSafe<C extends ComponentType<any>>(label: string, Inner: C): C;
