/** `present`: the surface is rendered. `opted-out`: the builder said, with an
 *  explicit prop, that they show it elsewhere. */
export type RequiredSurfaceState = "present" | "opted-out";
/** Surface id → its state, for every surface currently registered. */
export type RequiredSurfaceSnapshot = Readonly<Record<string, RequiredSurfaceState>>;
/** The surfaces every site shows, by when they apply. Other ids
 *  (`purchase-notice`, `collection-notice:<form>`) belong to the action that
 *  needs them: they are reported when opted out, and are missing only when a
 *  caller lists them in `expected`. */
export declare const REQUIRED_SURFACES: Readonly<{
    /** Always: the legal footer. */
    site: readonly ["seller-details", "legal-links", "cookie-notice-link", "accessibility-link"];
    /** For a signed-in customer: the account entries. */
    signedIn: readonly ["data-export-entry", "data-erasure-entry", "email-preferences-entry"];
    /** While the customer has a subscription they can cancel. */
    subscription: readonly ["cancel-entry"];
}>;
export interface RequiredSurfaceContext {
    /** A customer is signed in, so the account entries apply. */
    signedIn?: boolean;
    /** The customer has a subscription they can cancel, so the cancel entry
     *  applies. */
    hasSubscription?: boolean;
    /** More surfaces that must be present, such as `purchase-notice` on a
     *  checkout page. */
    expected?: readonly string[];
    /**
     * `site` (the default): every surface that applies must have registered
     * somewhere — evaluate it over everything the site rendered. `page`: one
     * page need not carry the whole set, so a group applies only when one of
     * its surfaces is on the page (a page with a legal footer needs all of the
     * footer; an account page needs every account entry).
     */
    scope?: "site" | "page";
}
export interface RequiredSurfaceReport {
    /** Applicable surfaces that never registered, sorted. */
    readonly missing: readonly string[];
    /** Surfaces the builder explicitly marked as shown elsewhere, sorted. */
    readonly optedOut: readonly string[];
}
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
export declare function evaluateRequiredSurfaces(snapshot: RequiredSurfaceSnapshot, context?: RequiredSurfaceContext): RequiredSurfaceReport;
