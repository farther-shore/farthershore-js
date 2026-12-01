// Which legally required surfaces a page or a site is missing. Pure: given the
// surfaces that registered (see `useRequiredSurface` in /react) and what
// applies to the viewer, list the gaps. A gap is reported, never enforced —
// nothing here throws or blocks a page.
/** The surfaces every site shows, by when they apply. Other ids
 *  (`purchase-notice`, `collection-notice:<form>`) belong to the action that
 *  needs them: they are reported when opted out, and are missing only when a
 *  caller lists them in `expected`. */
export const REQUIRED_SURFACES = Object.freeze({
    /** Always: the legal footer. */
    site: Object.freeze([
        "seller-details",
        "legal-links",
        "cookie-notice-link",
        "accessibility-link",
    ]),
    /** For a signed-in customer: the account entries. */
    signedIn: Object.freeze([
        "data-export-entry",
        "data-erasure-entry",
        "email-preferences-entry",
    ]),
    /** While the customer has a subscription they can cancel. */
    subscription: Object.freeze(["cancel-entry"]),
});
const EMPTY_REPORT = Object.freeze({
    missing: Object.freeze([]),
    optedOut: Object.freeze([]),
});
/** On a single page these appear together or not at all. */
const PAGE_GROUPS = [
    REQUIRED_SURFACES.site,
    ["data-export-entry", "data-erasure-entry", "cancel-entry"],
    ["email-preferences-entry"],
];
/**
 * The required surfaces a snapshot is missing, and those opted out. Never
 * throws: a malformed input reports nothing.
 *
 * ```ts
 * evaluateRequiredSurfaces(
 *   { "seller-details": "present", "legal-links": "present" },
 *   { signedIn: false },
 * ); // { missing: ["accessibility-link", "cookie-notice-link"], optedOut: [] }
 * ```
 */
export function evaluateRequiredSurfaces(snapshot, context = {}) {
    try {
        const registered = (id) => snapshot[id] === "present" || snapshot[id] === "opted-out";
        const applies = new Set(REQUIRED_SURFACES.site);
        if (context.signedIn === true) {
            for (const id of REQUIRED_SURFACES.signedIn)
                applies.add(id);
            if (context.hasSubscription === true)
                for (const id of REQUIRED_SURFACES.subscription)
                    applies.add(id);
        }
        let required = [...applies];
        if (context.scope === "page") {
            required = required.filter((id) => PAGE_GROUPS.some((group) => group.includes(id) && group.some(registered)));
        }
        for (const id of context.expected ?? []) {
            if (typeof id === "string")
                required.push(id);
        }
        const missing = [...new Set(required)].filter((id) => !registered(id));
        const optedOut = Object.keys(snapshot).filter((id) => snapshot[id] === "opted-out");
        if (missing.length === 0 && optedOut.length === 0)
            return EMPTY_REPORT;
        return Object.freeze({
            missing: Object.freeze(missing.sort()),
            optedOut: Object.freeze(optedOut.sort()),
        });
    }
    catch {
        return EMPTY_REPORT;
    }
}
