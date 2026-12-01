"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// LegalConsentGate — the default arrangement of the `LegalConsent` parts, and
// the older consent hooks (`useLegalConsent`, `useLegalConsentWizard`), kept
// as views over the same flow.
import { useCallback, useState } from "react";
import { useFartherShore } from "../react/index.js";
import { LegalConsent } from "./parts/legal-consent.js";
import { useLegalConsentFlow, useSignedInMe, } from "./use-legal-consent-flow.js";
export function useLegalConsent() {
    const fs = useFartherShore();
    const me = useSignedInMe();
    const [accepting, setAccepting] = useState(false);
    const legalConsent = me.data?.legalConsent;
    const accept = useCallback(async (kinds) => {
        const documents = legalConsent?.documents ?? [];
        const selected = new Set(kinds);
        const acceptances = documents
            .filter((doc) => selected.has(doc.kind))
            .map((doc) => ({
            kind: doc.kind,
            version: doc.version,
            contentHash: doc.contentHash,
        }));
        if (acceptances.length === 0)
            return;
        setAccepting(true);
        try {
            await fs.acceptLegal(acceptances);
            await me.refetch();
        }
        finally {
            setAccepting(false);
        }
    }, [fs, legalConsent?.documents, me]);
    return {
        required: legalConsent?.required === true,
        documents: legalConsent?.documents ?? [],
        accept,
        accepting,
    };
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
export function useLegalConsentWizard() {
    const consent = useLegalConsentFlow();
    const { data, actions } = consent;
    const setAgreed = useCallback((kind, value) => void actions.setAgreed({ kind, value }), [actions]);
    const back = useCallback(() => void actions.back(), [actions]);
    const advance = useCallback(async () => {
        await actions.advance();
    }, [actions]);
    const error = consent.errors.action;
    return {
        steps: [...data.steps],
        index: data.index,
        current: data.current,
        canAdvance: data.canAdvance,
        isLast: data.isLast,
        agreed: { ...data.agreed },
        setAgreed,
        back,
        advance,
        submitting: consent.status === "submitting",
        error: error
            ? (consent.copy.errors[error.code] ??
                error.message)
            : null,
        direction: data.direction,
        primaryAction: data.primaryAction,
    };
}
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
export function LegalConsentGate() {
    const consent = useLegalConsentFlow();
    const { data } = consent;
    return (_jsx(LegalConsent.Root, { flow: consent.flow, children: _jsx(LegalConsent.Dialog, { children: _jsxs(LegalConsent.Form, { "data-fs-legal-step": data.index + 1, "data-fs-legal-steps": data.steps.length, "data-fs-legal-action": data.primaryAction, children: [_jsxs("header", { className: "fs-legal-consent__header", children: [_jsx(LegalConsent.Title, {}), _jsx(LegalConsent.Progress, {})] }), _jsx(LegalConsent.Error, {}), _jsx(LegalConsent.Documents, { "data-fs-legal-direction": data.direction ?? undefined, children: _jsx(LegalConsent.Document, {}, data.current?.kind) }), _jsxs("div", { className: "fs-legal-consent__actions", children: [_jsx(LegalConsent.BackButton, {}), _jsx(LegalConsent.SubmitButton, {})] })] }) }) }));
}
