import { type ReactNode } from "react";
export interface ConfirmFocus {
    /** Ref for the row of `id`. */
    row(id: string): (node: HTMLElement | null) => void;
    /** Ref for where focus lands when no row is left (the list's heading). */
    list(node: HTMLElement | null): void;
    /** Ref for an action's result worth landing on (e.g. a new secret). Pass
     *  a new callback when the result changes, even if the element is reused,
     *  so it registers again. */
    result(node: HTMLElement | null): void;
    /** A trigger opened the confirm step of `id`. */
    opened(id: string, trigger: EventTarget | null): void;
    /** The confirm step of `id` was cancelled. */
    cancelled(id: string, button: EventTarget | null): void;
    /** The action on `id` was confirmed; `message` is announced if `outcome`
     *  says it succeeded. */
    done(id: string, message: string, button: EventTarget | null, outcome: PromiseLike<{
        ok: boolean;
    }>): void;
}
/** The surrounding Root's confirm focus, or null outside one. */
export declare function useConfirmFocusContext(): ConfirmFocus | null;
/**
 * Run confirm-step focus for one Root. Returns a wrapper for the Root's
 * element: it provides the focus API to the parts and renders the status
 * region beside the element.
 *
 * @param flow `busy` while an action is out; `failed` when the last one
 *   failed (focus then skips the result: there is no new one).
 */
export declare function useConfirmFocus(flow: {
    busy: boolean;
    failed: boolean;
}): (children: ReactNode) => ReactNode;
