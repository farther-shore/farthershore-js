export type DocsModeKind = "embedded" | "standalone";
export type DocsModeInput = {
    /** True when the visitor is signed in to your portal. */
    signedIn: boolean;
    /**
     * True when ?view=standalone is on the URL. Forces the standalone shell
     * even for a signed-in user (used to preview the public-facing docs).
     */
    standalonePreview: boolean;
};
export type DocsMode = {
    kind: DocsModeKind;
    isEmbedded: boolean;
    isStandalone: boolean;
    /** Render the brand top bar above the docs (standalone only in SSR). */
    showStandaloneHeader: boolean;
    /** Render the mobile-nav hamburger (only meaningful for signed-in users). */
    showMobileNav: boolean;
    /** Props to spread into <BusinessDocsSidebar />. */
    sidebar: {
        collapsible: boolean;
        showSearch: boolean;
        showFooter: boolean;
    };
    /**
     * The `view` argument to plumb into productDocsHref / withStandaloneView.
     * "standalone" preserves the ?view=standalone query when navigating;
     * undefined lets links flow back into the embedded portal.
     */
    hrefView: "standalone" | undefined;
    /** className for the root .fs-docs element. */
    rootClassName: string;
    /** className for the empty-state wrapper. */
    emptyShellClassName: string;
};
/**
 * Decides which docs layout to render. Signed-in visitors get the layout that
 * sits inside your portal; signed-out visitors, and any request with
 * `standalonePreview`, get the public, full-page layout.
 *
 * Use it when you compose your own docs page and need the same layout
 * decisions `BusinessDocs` makes: which header and sidebar options to show,
 * which class names to put on the root, and which `view` to pass to
 * `productDocsHref`.
 *
 * @param input Whether the visitor is signed in and whether the public layout is forced.
 * @returns The layout settings for the docs page.
 * @example
 * ```ts
 * import { resolveDocsMode } from "@farthershore/farthershore-js/components";
 *
 * const mode = resolveDocsMode({ signedIn: false, standalonePreview: false });
 * // mode.kind === "standalone", mode.showStandaloneHeader === true
 * ```
 * @category Docs
 */
export declare function resolveDocsMode(input: DocsModeInput): DocsMode;
