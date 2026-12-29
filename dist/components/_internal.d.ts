/** Join class names, skipping falsy — the host-extension contract: every
 *  public component accepts `className` and appends it to its root. */
export declare function cx(...parts: Array<string | null | undefined | false>): string;
export { memberLabel, shortId } from "../member-label.js";
export declare function ArrowIcon(): import("react").JSX.Element;
export declare function CheckIcon({ className }: {
    className?: string;
}): import("react").JSX.Element;
/** Kind glyph for a PERSONAL key — a person, because it acts as a human. Purely
 *  decorative (`aria-hidden`); the identity is stated in adjacent text. */
export declare function PersonalKeyIcon({ className }: {
    className?: string;
}): import("react").JSX.Element;
/** Kind glyph for a SERVICE key — a stacked machine, because it is an org-owned
 *  machine identity, never a person. Decorative (`aria-hidden`). */
export declare function ServiceKeyIcon({ className }: {
    className?: string;
}): import("react").JSX.Element;
