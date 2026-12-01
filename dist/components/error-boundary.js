"use client";
// FsErrorBoundary — the SDK's reusable render-error boundary (W8.3).
//
// Generalized from the docs-only MarkdownErrorBoundary: catches a render throw
// anywhere in its subtree, renders `renderError(error, reset)`, fires `onError`,
// and resets when `reset()` is called or any `resetKeys` value changes (so a
// route/page change clears a stale error without a manual reset). The bootstrap
// gate (<FartherShoreRoot>) wraps its gated children in one to surface a crash
// view instead of a blank page; MarkdownErrorBoundary delegates here so the docs
// path is unchanged.
import { Component } from "react";
export class FsErrorBoundary extends Component {
    state = { error: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    componentDidCatch(error) {
        this.props.onError?.(error);
    }
    componentDidUpdate(prev) {
        if (this.state.error && this.resetKeysChanged(prev.resetKeys)) {
            this.reset();
        }
    }
    resetKeysChanged(prevKeys) {
        const next = this.props.resetKeys;
        if (!prevKeys || !next)
            return false;
        if (prevKeys.length !== next.length)
            return true;
        return next.some((k, i) => !Object.is(k, prevKeys[i]));
    }
    reset = () => {
        this.setState({ error: null });
    };
    render() {
        if (this.state.error) {
            return this.props.renderError(this.state.error, this.reset);
        }
        return this.props.children;
    }
}
