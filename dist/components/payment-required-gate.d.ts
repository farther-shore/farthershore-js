declare function PaymentRequiredGateImpl({ children }: {
    children?: React.ReactNode;
}): import("react").JSX.Element;
/**
 * Error-boundaried: if this gate itself throws, the host sees a contained box.
 * A throw here must never be able to blank the page — that would strand a
 * subscriber who is already unable to pay.
 */
export declare const PaymentRequiredGate: typeof PaymentRequiredGateImpl;
export {};
