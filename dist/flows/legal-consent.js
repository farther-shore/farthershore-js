// The legal consent flow: the documents a signed-in customer still has to
// accept, one per step, with no markup.
//
// Every acceptance is sent together on the LAST step. The platform records the
// set in one transaction with each document's version and content hash pinned,
// so a document that changed mid-review fails the whole call and the review
// restarts with the new versions; closing mid-review records nothing.
//
// The flow is fed by its host (`setInput`): which documents are outstanding
// comes from the signed-in customer's own record, which the React layer
// already reads.
import { createInputFlow } from "./input-flow.js";
import { defineActions, defineParts, failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the legal consent flow offers. */
export const legalConsentActions = defineActions({
    setAgreed: {
        input: {
            kind: {
                type: "string",
                required: true,
                description: "The document kind, such as `terms`.",
            },
            value: {
                type: "boolean",
                required: true,
                description: "Whether the customer agrees to it.",
            },
        },
        label: "Agree",
    },
    back: { label: "Back" },
    advance: { label: "Next" },
});
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `LegalConsent.*` part and the state attributes it emits. */
export const legalConsentParts = defineParts("legal-consent", {
    root: ["status"],
    dialog: [],
    form: ["step", "steps", "action"],
    title: [],
    progress: [],
    error: ["code"],
    documents: ["direction"],
    document: ["kind"],
    "change-note": [],
    "agree-control": ["checked", "disabled"],
    "back-button": ["disabled"],
    "submit-button": ["disabled", "pending", "action"],
});
export const legalConsentCopy = Object.freeze({
    title: "Review updated terms",
    progress: (step, steps) => `Step ${step} of ${steps}`,
    next: "Next",
    acknowledge: "I acknowledge",
    submit: "Accept and continue",
    saving: "Saving...",
    back: "Back",
    agreeTo: (documentTitle) => `I agree to ${documentTitle}`,
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    documents_changed: "These documents changed while you were reviewing them. Please review the updated versions.",
};
/** Merge copy overrides onto the defaults. */
export function resolveLegalConsentCopy(overrides) {
    if (!overrides)
        return legalConsentCopy;
    return {
        ...legalConsentCopy,
        ...overrides,
        errors: { ...legalConsentCopy.errors, ...overrides.errors },
    };
}
const initial = () => ({
    index: 0,
    agreed: {},
    direction: null,
    submitting: false,
    error: null,
});
/** The documents still to accept, in the order the record lists them. */
export function outstandingLegalDocuments(documents) {
    return documents.filter((doc) => doc.acceptanceMode !== "none" && !doc.accepted);
}
const stepKey = (documents) => outstandingLegalDocuments(documents)
    .map((doc) => `${doc.kind}@${doc.contentHash}`)
    .join("|");
function derive(state, input, disposed) {
    const steps = disposed ? [] : outstandingLegalDocuments(input.documents);
    const current = steps[state.index] ?? null;
    const isLast = steps.length > 0 && state.index === steps.length - 1;
    const canAdvance = current != null &&
        (current.acceptanceMode === "acknowledge" ||
            state.agreed[current.kind] === true);
    const open = !disposed && input.required && current !== null;
    return {
        status: !open ? "closed" : state.submitting ? "submitting" : "reviewing",
        data: {
            required: !disposed && input.required,
            steps,
            index: state.index,
            current,
            isLast,
            agreed: { ...state.agreed },
            canAdvance,
            direction: state.direction,
            primaryAction: isLast
                ? "submit"
                : current?.acceptanceMode === "acknowledge"
                    ? "acknowledge"
                    : "next",
        },
        loading: false,
        error: null,
        pending: state.submitting ? { action: "advance" } : null,
        confirming: null,
        errors: { action: state.error, fields: {} },
        can: {
            setAgreed: current !== null && !disposed,
            back: state.index > 0 && !state.submitting,
            advance: canAdvance && !state.submitting,
        },
        access: disposed ? "denied" : "granted",
    };
}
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
export function createLegalConsentFlow(options) {
    const core = createInputFlow({
        initial,
        input: { required: false, documents: [], ...options.input },
        derive,
        // The outstanding set changed (accepted elsewhere, or a new version was
        // published): start again rather than step through stale positions. A
        // failure message stays, since it explains the restart.
        onInput: (_state, next, previous) => stepKey(next.documents) === stepKey(previous.documents)
            ? undefined
            : { index: 0, agreed: {}, direction: null },
        scope: () => options.scope?.(),
    });
    const actions = {
        async setAgreed(input) {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            core.update((state) => ({
                agreed: { ...state.agreed, [input.kind]: input.value },
            }));
            return succeeded;
        },
        async back() {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            core.update((state) => ({
                error: null,
                direction: "back",
                index: state.index > 0 ? state.index - 1 : state.index,
            }));
            return succeeded;
        },
        async advance() {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            if (core.state().submitting)
                return failed(FLOW_ERRORS.busy);
            const { current, canAdvance, isLast, steps } = core.getSnapshot().data;
            if (!current || !canAdvance)
                return failed(FLOW_ERRORS.notApplicable);
            // Moving past a document that only needs acknowledging IS the
            // acknowledgement.
            if (current.acceptanceMode === "acknowledge") {
                core.update((state) => ({
                    agreed: { ...state.agreed, [current.kind]: true },
                }));
            }
            if (!isLast) {
                core.update((state) => ({
                    error: null,
                    direction: "forward",
                    index: state.index + 1,
                }));
                return succeeded;
            }
            // Consent given for one organization's documents is that
            // organization's: after a switch its answer is not shown.
            const op = core.operation();
            core.update({ error: null, submitting: true });
            try {
                await options.accept(steps.map((doc) => ({
                    kind: doc.kind,
                    version: doc.version,
                    contentHash: doc.contentHash,
                })));
                if (!op.live())
                    return failed(FLOW_ERRORS.disposed);
                core.update({ submitting: false });
                return succeeded;
            }
            catch {
                if (!op.live())
                    return failed(FLOW_ERRORS.disposed);
                // Most likely a document changed during the review, so the pinned
                // hashes no longer match. Restart rather than record stale consent.
                const error = {
                    code: "documents_changed",
                    message: ERROR_FALLBACK.documents_changed,
                };
                core.update({
                    submitting: false,
                    error,
                    index: 0,
                    agreed: {},
                    direction: null,
                });
                return failed(error);
            }
        },
    };
    return {
        getSnapshot: core.getSnapshot,
        subscribe: core.subscribe,
        hasSubscribers: core.hasSubscribers,
        setInput: core.setInput,
        dispose: core.dispose,
        actions,
    };
}
