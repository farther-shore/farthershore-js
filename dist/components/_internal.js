import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Internal shared bits for the components package — NOT exported from the
// package. Public components live one-per-file; this holds the tiny pieces
// several of them share.
/** Join class names, skipping falsy — the host-extension contract: every
 *  public component accepts `className` and appends it to its root. */
export function cx(...parts) {
    return parts.filter(Boolean).join(" ");
}
/** The signed-in user's id on the roster — `GET /me` `member.userExternalId`,
 *  the value Core lists as their row's `userExternalId`, their access
 *  requests' `requestedBy` and their keys' `createdBy`. The ONE id every
 *  "is this you" check compares; the subscriber's own identity is the
 *  subscribing organization's, never a user's. */
export function selfUserExternalId(me) {
    return me?.member?.userExternalId ?? null;
}
// `shortId` / `memberLabel` are framework-free (flows label seats too).
export { memberLabel, shortId } from "../member-label.js";
/** The account-role DISPLAY vocabulary. `VIEWER` is the internal DB enum; the
 *  word the CLI documents — and the only one a subscriber should ever read —
 *  is `member`. Mapped at the UI boundary ONLY: every wire value (the select
 *  `value`, the PATCH body, the invite `role`) stays the enum. */
const TEAM_ROLE_WORDS = {
    OWNER: "owner",
    ADMIN: "admin",
    VIEWER: "member",
};
export function teamRoleLabel(role) {
    return TEAM_ROLE_WORDS[role] ?? role.toLowerCase();
}
export function ArrowIcon() {
    return (_jsx("svg", { className: "fs-btn__arrow", fill: "none", viewBox: "0 0 24 24", "aria-hidden": "true", strokeWidth: 2.5, stroke: "currentColor", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" }) }));
}
export function CheckIcon({ className }) {
    return (_jsx("svg", { className: className, fill: "none", viewBox: "0 0 24 24", "aria-hidden": "true", strokeWidth: 2.5, stroke: "currentColor", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M4.5 12.75l6 6 9-13.5" }) }));
}
/** Kind glyph for a PERSONAL key — a person, because it acts as a human. Purely
 *  decorative (`aria-hidden`); the identity is stated in adjacent text. */
export function PersonalKeyIcon({ className }) {
    return (_jsxs("svg", { className: className, "aria-hidden": "true", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.75, stroke: "currentColor", children: [_jsx("circle", { cx: "12", cy: "8", r: "3.25" }), _jsx("path", { strokeLinecap: "round", d: "M5.5 19a6.5 6.5 0 0 1 13 0" })] }));
}
/** Kind glyph for a SERVICE key — a stacked machine, because it is an org-owned
 *  machine identity, never a person. Decorative (`aria-hidden`). */
export function ServiceKeyIcon({ className }) {
    return (_jsxs("svg", { className: className, "aria-hidden": "true", fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.75, stroke: "currentColor", children: [_jsx("rect", { x: "3.75", y: "4.5", width: "16.5", height: "6", rx: "1.75" }), _jsx("rect", { x: "3.75", y: "13.5", width: "16.5", height: "6", rx: "1.75" }), _jsx("path", { strokeLinecap: "round", d: "M7 7.5h.01M7 16.5h.01" })] }));
}
