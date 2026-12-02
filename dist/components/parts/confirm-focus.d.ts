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
/**
 * Props for a button that runs an action and stays mounted while it is out
 * (WCAG 2.4.3). Setting `disabled` on the focused button drops focus to the
 * page in some browsers, so the button that is pending only reads as
 * disabled (`aria-disabled`) and ignores clicks; every other reason to be
 * unusable still disables it.
 */
export declare function pendingButtonProps<Click>(pending: boolean, disabled: boolean, onClick: Click | undefined): {
    disabled: boolean;
    "aria-disabled": true | undefined;
    onClick: Click | undefined;
};
/** Focus `el` if focus was lost to the page (its control just unmounted).
 *  A customer who already moved on is left where they are. */
export declare function landIfLost(el: HTMLElement | null | undefined): void;
/** Watches whether focus goes anywhere but `from` from now on. Stops
 *  listening as soon as it does, or when `stop()` is called. */
export declare function watchMovedOn(from: Element | null): {
    movedOn: () => boolean;
    stop: () => void;
};
/**
 * Call from a button's click handler when that click removes the button
 * (Dismiss, Done, Save): once the page has updated (after `after` settles,
 * for an action that answers later), focus moves to the closest part of
 * the page that is still there (its heading if it has one), else the main
 * heading, rather than falling to the page. A customer who focused
 * something else meanwhile is left there, and a late answer does nothing
 * once the component the button belonged to (its `*-root`) has gone.
 */
export declare function refocusAfterRemoval(button: EventTarget | null, after?: PromiseLike<unknown>): void;
/**
 * A ref that focuses its element when it appears, if focus was lost or is
 * still on one of the controls (by `data-slot`) that opened it. For a panel
 * a button opens in place, such as an editor (WCAG 2.4.3).
 */
export declare function focusOnArrival(openers: readonly string[]): (node: HTMLElement | null) => void;
