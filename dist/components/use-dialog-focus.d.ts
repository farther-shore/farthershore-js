import { type RefObject } from "react";
/** Whether another modal currently owns keyboard interaction. */
export declare function hasOtherOpenDialog(dialog: HTMLElement | null): boolean;
/** Shared modal keyboard custody and restoration, based on CancelSubscription. */
export declare function useDialogFocus(open: boolean, ref: RefObject<HTMLElement | null>, dismiss?: () => void): void;
