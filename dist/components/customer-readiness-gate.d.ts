import { type ReactNode } from "react";
export interface CustomerReadinessGateProps {
    /** App content for an authenticated customer once account readiness resolves. */
    children: ReactNode;
    /** Public content that remains visible before sign-in. */
    signedOut: ReactNode;
}
export declare function CustomerReadinessGate({ children, signedOut, }: CustomerReadinessGateProps): import("react").JSX.Element;
