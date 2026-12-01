/** Join class names, skipping falsy — the host-extension contract: every
 *  public component accepts `className` and appends it to its root. */
export declare function cx(...parts: Array<string | null | undefined | false>): string;
/** The signed-in user's id on the roster — `GET /me` `member.userExternalId`,
 *  the value Core lists as their row's `userExternalId`, their access
 *  requests' `requestedBy` and their keys' `createdBy`. The ONE id every
 *  "is this you" check compares; the subscriber's own identity is the
 *  subscribing organization's, never a user's. */
export declare function selfUserExternalId(me: {
    member?: {
        userExternalId: string;
    } | null;
} | null | undefined): string | null;
export { memberLabel, shortId } from "../member-label.js";
export declare function teamRoleLabel(role: string): string;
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
