"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { FsErrorBoundary } from "./error-boundary.js";
import { cx } from "./_internal.js";
/** The contained-failure fallback: small, quiet, and honest. */
function ComponentFailure({ label, reset, }) {
    return (_jsxs("div", { className: cx("fs-card", "fs-component-error"), role: "status", children: [_jsxs("p", { className: "fs-muted fs-card__note", children: [label, " couldn\u2019t be displayed."] }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", onClick: reset, children: "Try again" })] }));
}
/**
 * Wrap a managed component so a render throw degrades to a contained notice.
 *
 * `label` is what the fallback calls the component to a READER ("Usage", not
 * "UsageCard"), so the message reads like the product rather than the SDK.
 */
// Typed to preserve the WRAPPED component's exact props. An earlier
// `<P extends object>(Inner: ComponentType<P>): ComponentType<P>` re-inferred P
// and collapsed it to `object` for components whose props parameter carries a
// default (`({ title = "Team" }: Props = {})`), silently erasing their props at
// every call site. Threading the component type itself keeps them intact.
/**
 * INTERNAL: the boundary `makeSafe` wraps a component in, usable directly by
 * a part family's `Root` (which lets a builder replace the fallback).
 */
export function SafeBoundary({ label, renderError, children, }) {
    return (_jsx(FsErrorBoundary, { onError: (error) => {
            // Diagnosable without being fatal. The host gets a console error with
            // the component named, not a mystery blank page.
            console.error(`[farthershore] ${label} failed to render:`, error);
        }, renderError: renderError ??
            ((_error, reset) => _jsx(ComponentFailure, { label: label, reset: reset })), children: children }));
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export function makeSafe(label, Inner) {
    const Safe = (props) => (_jsx(SafeBoundary, { label: label, children: _jsx(Inner, { ...props }) }));
    // Keep the name useful in React DevTools and error stacks.
    Safe.displayName = `Safe(${Inner.displayName ?? Inner.name ?? label})`;
    return Safe;
}
