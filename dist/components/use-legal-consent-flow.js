"use client";
import { useMemo, useRef } from "react";
import { createLegalConsentFlow, resolveLegalConsentCopy, } from "../flows/legal-consent.js";
import { getSubscriberStatusPresentation, hasPortalAccess, } from "../format/subscriber-lifecycle.js";
import { clientScope } from "../flows/kit/index.js";
import { useReadScope } from "../react/index.js";
import { useOptionalFsAuth } from "../react/mounted-context.js";
import { useRequiredSurfaceFacts } from "../react/required-surfaces.js";
import { useAsync } from "../react/use-async.js";
import { useHostedFlow } from "./use-hosted-flow.js";
/**
 * The subscriber context, read only once a signed-in identity is known.
 *
 * The consent gate is mounted beside the app from the first frame, before
 * auth has resolved. A `/me` read then goes out without a credential; its 401
 * is cached as a signed-out `null`, and the readers that joined it after
 * sign-in settled as signed out. No managed gate reads before auth is known:
 * signed out (or still resolving) there is nothing to consent to, so this
 * resolves `null` without a request. Outside the managed auth layer (no auth
 * context) it reads as `useMe()` always has.
 */
export function useSignedInMe() {
    const auth = useOptionalFsAuth();
    const ready = auth === null || (auth.loaded && auth.signedIn);
    const { fs, businessId, organizationId } = useReadScope();
    return useAsync((signal) => (ready ? fs.me({ signal }) : Promise.resolve(null)), [fs, businessId, organizationId, ready], ["me", businessId, organizationId, ready]);
}
/**
 * The legal consent flow for the signed-in customer, with no markup: the
 * documents they still have to accept, one per step, every acceptance sent
 * together on the last step. `status` is `closed` when there is nothing to
 * accept.
 *
 * @param options - A flow to share, and string overrides.
 * @category Docs
 * @example Custom consent step
 * ```tsx
 * import { useLegalConsentFlow } from "@farthershore/farthershore-js/components";
 *
 * export function MyConsent() {
 *   const consent = useLegalConsentFlow();
 *   const doc = consent.data.current;
 *   if (consent.status === "closed" || !doc) return null;
 *   return (
 *     <button
 *       type="button"
 *       disabled={!consent.can.advance}
 *       onClick={() => void consent.actions.advance()}
 *     >
 *       Continue past {doc.title}
 *     </button>
 *   );
 * }
 * ```
 */
export function useLegalConsentFlow(options = {}) {
    const { fs, businessId, organizationId } = useReadScope();
    const auth = useOptionalFsAuth();
    const me = useSignedInMe();
    const meRef = useRef(me);
    meRef.current = me;
    const legalConsent = me.data?.legalConsent;
    const input = useMemo(() => ({
        required: legalConsent?.required === true,
        documents: legalConsent?.documents ?? [],
    }), [legalConsent?.required, legalConsent?.documents]);
    const { flow, snapshot } = useHostedFlow(options.flow, (initial) => createLegalConsentFlow({
        accept: async (acceptances) => {
            await fs.acceptLegal(acceptances);
            await meRef.current.refetch();
        },
        input: initial,
        scope: () => clientScope(fs),
    }), input, 
    // One flow per organization: boxes ticked for one are not carried to
    // the next.
    [fs, businessId, organizationId]);
    // This hook already knows who is signed in, so it tells the
    // required-surface report which account surfaces apply.
    const subscriber = me.data?.subscriber ?? null;
    const signedIn = auth ? auth.loaded && auth.signedIn : me.data != null;
    useRequiredSurfaceFacts(me.isLoading && me.data == null
        ? null
        : {
            signedIn,
            hasSubscription: signedIn &&
                hasPortalAccess(subscriber) &&
                !(subscriber &&
                    getSubscriberStatusPresentation(subscriber).pendingCancellation),
        });
    const copy = useMemo(() => resolveLegalConsentCopy(options.copy), [options.copy]);
    return useMemo(() => ({ ...snapshot, actions: flow.actions, flow, copy }), [snapshot, flow, copy]);
}
