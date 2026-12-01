import { type ComponentPropsWithoutRef, type ReactNode, type RefObject } from "react";
import { type LegalConsentCopy, type LegalConsentFlow } from "../../flows/legal-consent.js";
import { type LegalConsentFlowState } from "../use-legal-consent-flow.js";
/** What every `LegalConsent.*` part reads. */
export interface LegalConsentContext extends LegalConsentFlowState {
    /** The current step's document is still loading: its controls wait. */
    documentLoading: boolean;
    /** @internal The element `Dialog` renders, for the focus trap. */
    dialogRef: RefObject<HTMLElement | null>;
}
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface LegalConsentRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Use this flow instead of creating one. */
    flow?: LegalConsentFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<LegalConsentCopy>;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * The legal consent dialog as parts you arrange yourself. Put any of them
 * under `LegalConsent.Root`; each takes `className`, DOM props, a ref and
 * `render`, and always carries `data-slot="legal-consent-<part>"` plus its
 * state as `data-*` attributes. The platform still refuses to record a
 * consent that skips a document, whatever the arrangement.
 *
 * @category Docs
 * @example Consent dialog without the step counter
 * ```tsx
 * import { LegalConsent } from "@farthershore/farthershore-js/components";
 *
 * export function ConsentDialog() {
 *   return (
 *     <LegalConsent.Root>
 *       <LegalConsent.Dialog>
 *         <LegalConsent.Form>
 *           <LegalConsent.Title />
 *           <LegalConsent.Error />
 *           <LegalConsent.Documents />
 *           <LegalConsent.BackButton />
 *           <LegalConsent.SubmitButton />
 *         </LegalConsent.Form>
 *       </LegalConsent.Dialog>
 *     </LegalConsent.Root>
 *   );
 * }
 * ```
 */
export declare const LegalConsent: {
    Root: import("react").ForwardRefExoticComponent<LegalConsentRootProps & import("react").RefAttributes<HTMLElement>>;
    Dialog: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Form: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").FormHTMLAttributes<HTMLFormElement>, HTMLFormElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            action: import("./part.js").PartStateValue;
            step: import("./part.js").PartStateValue;
            steps: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Progress: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Documents: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            direction: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Document: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            kind: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ChangeNote: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    AgreeControl: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").LabelHTMLAttributes<HTMLLabelElement>, HTMLLabelElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
            checked: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    BackButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SubmitButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            action: import("./part.js").PartStateValue;
            pending: import("./part.js").PartStateValue;
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
