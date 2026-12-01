import { type LegalConsentCopy, type LegalConsentFlow, type LegalConsentSnapshot } from "../flows/legal-consent.js";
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
export declare function useSignedInMe(): import("../react/use-async.js").AsyncResult<import("../types.js").SubscriberContext | null>;
export interface UseLegalConsentFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useLegalConsentFlow()` call returned. */
    flow?: LegalConsentFlow;
    /** Replace any of the default strings. */
    copy?: Partial<LegalConsentCopy>;
}
/** What {@link useLegalConsentFlow} returns. */
export interface LegalConsentFlowState extends LegalConsentSnapshot {
    actions: LegalConsentFlow["actions"];
    /** The flow behind this state, to share with `<LegalConsent.Root flow>`. */
    flow: LegalConsentFlow;
    copy: LegalConsentCopy;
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
export declare function useLegalConsentFlow(options?: UseLegalConsentFlowOptions): LegalConsentFlowState;
