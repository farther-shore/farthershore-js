import type { LegalDocumentStatus } from "../types.js";
import { type InputFlow } from "./input-flow.js";
import { type ActionName, type FlowSnapshot } from "./kit/index.js";
/** Every action the legal consent flow offers. */
export declare const legalConsentActions: Readonly<{
    readonly setAgreed: {
        readonly input: {
            readonly kind: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The document kind, such as `terms`.";
            };
            readonly value: {
                readonly type: "boolean";
                readonly required: true;
                readonly description: "Whether the customer agrees to it.";
            };
        };
        readonly label: "Agree";
    };
    readonly back: {
        readonly label: "Back";
    };
    readonly advance: {
        readonly label: "Next";
    };
}>;
export type LegalConsentAction = ActionName<typeof legalConsentActions>;
/** Every `LegalConsent.*` part and the state attributes it emits. */
export declare const legalConsentParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status"];
    readonly dialog: readonly [];
    readonly form: readonly ["step", "steps", "action"];
    readonly title: readonly [];
    readonly progress: readonly [];
    readonly error: readonly ["code"];
    readonly documents: readonly ["direction"];
    readonly document: readonly ["kind"];
    readonly "change-note": readonly [];
    readonly "agree-control": readonly ["checked", "disabled"];
    readonly "back-button": readonly ["disabled"];
    readonly "submit-button": readonly ["disabled", "pending", "action"];
}>;
/** Stable codes for this flow's failures. */
export type LegalConsentErrorCode = "documents_changed";
/** Every string the consent dialog shows. */
export interface LegalConsentCopy {
    title: string;
    progress: (step: number, steps: number) => string;
    next: string;
    acknowledge: string;
    submit: string;
    saving: string;
    back: string;
    /** The checkbox label of a document that has none of its own. */
    agreeTo: (documentTitle: string) => string;
    /** Text for a failure code. */
    errors: Partial<Record<LegalConsentErrorCode, string>>;
}
export declare const legalConsentCopy: LegalConsentCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveLegalConsentCopy(overrides?: Partial<LegalConsentCopy>): LegalConsentCopy;
/** What the primary control does on the current step. */
export type LegalConsentPrimaryAction = "next" | "acknowledge" | "submit";
export interface LegalConsentData {
    /** The customer's record says consent is required. */
    readonly required: boolean;
    /** One step per OUTSTANDING document. Accepted documents and those that
     *  need no acceptance never appear. */
    readonly steps: readonly LegalDocumentStatus[];
    readonly index: number;
    readonly current: LegalDocumentStatus | null;
    readonly isLast: boolean;
    /** Which documents the customer has ticked or acknowledged so far. */
    readonly agreed: Readonly<Record<string, boolean>>;
    /** The current step's required action has been taken. */
    readonly canAdvance: boolean;
    /** Which way the customer last moved; `null` at the start and after a
     *  restart. */
    readonly direction: "forward" | "back" | null;
    readonly primaryAction: LegalConsentPrimaryAction;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (nothing to accept), `submitting`, `reviewing`.
 */
export type LegalConsentStatus = "closed" | "submitting" | "reviewing";
export type LegalConsentSnapshot = FlowSnapshot<LegalConsentStatus, LegalConsentData, LegalConsentAction>;
/** What the host tells the flow. */
export interface LegalConsentInput {
    /** The customer's record says consent is required. */
    required: boolean;
    /** Every document with its acceptance state, from the customer's record. */
    documents: readonly LegalDocumentStatus[];
}
/** One acceptance as the platform records it. */
export interface LegalAcceptance {
    kind: string;
    version: string;
    contentHash: string;
}
export type LegalConsentFlow = InputFlow<LegalConsentSnapshot, LegalConsentInput, typeof legalConsentActions>;
export interface CreateLegalConsentFlowOptions {
    /** Record the acceptances, then refresh the customer's record. Rejects when
     *  a document changed since it was read. */
    accept: (acceptances: LegalAcceptance[]) => Promise<void>;
    /** The starting input. Push later changes with `setInput()`. */
    input?: Partial<LegalConsentInput>;
    /** What the flow currently acts on, e.g. `() => clientScope(fs)`. Under
     *  another value the flow starts over and a late answer is dropped, so
     *  nothing chosen for one organization is sent or shown for the next. */
    scope?: () => unknown;
}
/** The documents still to accept, in the order the record lists them. */
export declare function outstandingLegalDocuments(documents: readonly LegalDocumentStatus[]): LegalDocumentStatus[];
/**
 * Create the legal consent flow.
 *
 * ```ts
 * const flow = createLegalConsentFlow({
 *   accept: (acceptances) => fs.acceptLegal(acceptances),
 *   input: { required: true, documents },
 * });
 * await flow.actions.setAgreed({ kind: "terms", value: true });
 * await flow.actions.advance(); // next step, or submits on the last one
 * ```
 *
 * In React use `useLegalConsentFlow()`.
 */
export declare function createLegalConsentFlow(options: CreateLegalConsentFlowOptions): LegalConsentFlow;
