// Ported verbatim from apps/dev-portal/src/lib/docs-mode.ts — the single
// source of truth for "what kind of docs page is this". Pure: no React, no
// DOM, no I/O. Only the class names changed (`fs-docs-*` kit prefix).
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
export function resolveDocsMode(input) {
    const standalone = input.standalonePreview || !input.signedIn;
    if (standalone) {
        return {
            kind: "standalone",
            isEmbedded: false,
            isStandalone: true,
            showStandaloneHeader: true,
            showMobileNav: false,
            sidebar: { collapsible: true, showSearch: true, showFooter: true },
            hrefView: "standalone",
            rootClassName: "fs-docs fs-docs-standalone",
            emptyShellClassName: "fs-docs fs-docs-standalone fs-docs-empty-shell",
        };
    }
    return {
        kind: "embedded",
        isEmbedded: true,
        isStandalone: false,
        showStandaloneHeader: false,
        showMobileNav: true,
        sidebar: { collapsible: false, showSearch: true, showFooter: false },
        hrefView: undefined,
        rootClassName: "fs-docs",
        emptyShellClassName: "fs-docs-empty-shell",
    };
}
