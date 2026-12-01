import { Component, type ReactNode } from "react";
export interface FsErrorBoundaryProps {
    /** Render the fallback for a caught error. `reset` clears the boundary so the
     *  (now-fixed) subtree re-renders. */
    renderError: (error: Error, reset: () => void) => ReactNode;
    /** Side-effect on catch (logging/telemetry). Render stays in `renderError`. */
    onError?: (error: Error) => void;
    /** When any value here changes (shallow ===), the boundary auto-resets — wire
     *  a route/page key so navigating away clears the error. */
    resetKeys?: ReadonlyArray<unknown>;
    children: ReactNode;
}
interface FsErrorBoundaryState {
    error: Error | null;
}
export declare class FsErrorBoundary extends Component<FsErrorBoundaryProps, FsErrorBoundaryState> {
    state: FsErrorBoundaryState;
    static getDerivedStateFromError(error: Error): FsErrorBoundaryState;
    componentDidCatch(error: Error): void;
    componentDidUpdate(prev: FsErrorBoundaryProps): void;
    private resetKeysChanged;
    reset: () => void;
    render(): ReactNode;
}
export {};
