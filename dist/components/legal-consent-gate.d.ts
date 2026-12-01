import type { LegalDocumentStatus } from "../types.js";
export interface UseLegalConsentResult {
    required: boolean;
    documents: LegalDocumentStatus[];
    accept(kinds: string[]): Promise<void>;
    accepting: boolean;
}
export declare function useLegalConsent(): UseLegalConsentResult;
export interface UseLegalConsentWizardResult {
    /** One step per OUTSTANDING document (already-accepted and `none`-mode
     *  documents never appear — someone who accepted terms and later gets a new
     *  policy sees a one-step wizard for just that policy). */
    steps: LegalDocumentStatus[];
    index: number;
    current: LegalDocumentStatus | null;
    /** Whether this step's required action has been taken (an `agree` document
     *  needs its checkbox; an `acknowledge` document is satisfied by advancing). */
    canAdvance: boolean;
    isLast: boolean;
    agreed: Record<string, boolean>;
    setAgreed(kind: string, value: boolean): void;
    back(): void;
    /** Advance a step, or submit EVERY acceptance when on the last one. */
    advance(): Promise<void>;
    submitting: boolean;
    error: string | null;
    /** Which way the reader last moved, for hosts that animate the transition.
     *  `null` on first render and after a restart — the SDK ships no CSS, so
     *  this is exposed as state (and as `data-fs-legal-direction`) rather than
     *  animated here. */
    direction: "forward" | "back" | null;
    /** What the primary control does on THIS step, so a host can style it
     *  semantically instead of matching on label text. */
    primaryAction: "next" | "acknowledge" | "submit";
}
/**
 * Step-per-document consent state: a view over {@link useLegalConsentFlow}.
 *
 * Submission is batched to the END: the accept API records the whole array in
 * one transaction with each document's version+contentHash pinned, so the set
 * is accepted atomically and a mid-wizard content change fails the whole call
 * (409) instead of leaving a half-consented subscriber. Closing mid-wizard
 * therefore records nothing and the gate simply reappears.
 */
export declare function useLegalConsentWizard(): UseLegalConsentWizardResult;
/**
 * Asks a signed-in customer to accept legal documents they have not yet
 * accepted, one document per step in a dialog, before they continue. A
 * document that needs agreement has a checkbox; one that only needs
 * acknowledgement has an "I acknowledge" button. All acceptances are saved
 * together on the last step. If a document changes mid-review, the customer
 * starts again with the new versions.
 *
 * It renders nothing outside production, or when nothing is outstanding.
 * `FartherShoreRoot` already mounts it; mount it yourself only inside a
 * custom root built on `FsBootGate`.
 *
 * @category Docs
 * @example Custom root without the managed shell
 * ```tsx
 * import type { ReactNode } from "react";
 * import {
 *   FsBootGate,
 *   LegalConsentGate,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function CustomShell({ children }: { children: ReactNode }) {
 *   return (
 *     <FsBootGate>
 *       {children}
 *       <LegalConsentGate />
 *     </FsBootGate>
 *   );
 * }
 * ```
 */
export declare function LegalConsentGate(): import("react").JSX.Element;
