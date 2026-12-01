"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// <BusinessDocs/> — the SDK's managed product-docs experience, ported from
// apps/dev-portal/src/app/(portal)/docs/[[...slug]]/page.tsx (via the
// dev-portal template's plain-React port).
//
// COMPOSITION CONTRACT: the default experience is deliberately nothing more
// than the public primitives wired together —
//
//     useBusinessDocsPage()  (headless orchestration: route → fetch → mode)
//       └─ BusinessDocsLoading / BusinessDocsEmptyState / BusinessDocsView
//
// — all of which are exported. A builder who outgrows the one-tag default
// recomposes the SAME parts (this file is the reference composition); there
// is nothing private to fork.
//
// Contract:
//   - Mounts at the host's /docs path (fixed in this version): routes are
//     `/docs`, `/docs/{slug…}`, either with `?view=standalone`. When
//     `slugPath`/`view` props are omitted they are
//     read from window.location (re-read on popstate; SSR-safe).
//   - Self-managed: data comes from the SDK bootstrap (product.docsBaseUrl,
//     branding, environment) and embedded-vs-standalone is decided
//     automatically from the managed auth state — signed-in renders the
//     embedded shell (host chrome around it), signed-out renders the public
//     standalone shell, and ?view=standalone forces standalone either way.
//   - Host-agnostic: works on apps NOT served by the platform too — the
//     client is constructed with an explicit `portalHost`, and docs content
//     is read from the public CORS-open docs origin, so any deployment
//     target (own server, Vercel, …) resolves the same product.
//   - react-markdown / remark-gfm are SDK runtime dependencies. They are
//     lazy-loaded, with a plain-text fallback if loading fails — see markdown.tsx.
//   - Styling: headless. Renders `.fs-docs-*` class hooks and no CSS; the host
//     styles them (a provisioned repo keeps this in its own `src/styles/docs.css`,
//     separate from the main component styles — docs weight is opt-in).
//
// Pipeline: boot.business.docsBaseUrl → current/_index.yaml (or
// `env/{name}/current/_index.yaml` on preview-env hosts), plus
// api-reference.json when a collection is generated from the contract → the
// .mdx of the page being read, loaded on navigation. Empty states + copy are
// ported from the SSR original.
import { useCallback, useEffect, useMemo, useRef, useState, } from "react";
import { useBootstrap } from "../../react/index.js";
import { useOptionalFsAuth } from "../auth.js";
import { DefaultDocsLink, defaultDocsNavigate, DocsNavProvider, useDocsNav, } from "./navigation.js";
import { resolveDocsMode } from "./docs-mode.js";
import { fetchBusinessDocs, fetchBusinessDocsPage, } from "./fetch-product-docs.js";
import { buildStandaloneHref, isStandaloneView, productDocsHref, resolveCurrentSlug, resolveDocsRoute, splitSlugPath, withStandaloneView, } from "./docs-route.js";
import { findBusinessDocsPage, } from "./product-docs-index.js";
import { extractHeadings, parsePageFrontmatter, stripFrontmatter, } from "./product-docs-mdx.js";
import { BusinessDocsEmptyShell, BusinessDocsView, } from "./product-docs-view.js";
import { usePreloadMarkdown, } from "./markdown.js";
import { DocsCollectionsProvider, DocsLanguageProvider, resolveActiveCollection, useDocsCollectionsState, useDocsLanguageState, } from "../docs-chrome/index.js";
const INVALID_ROUTE = {
    pageSlug: null,
    valid: false,
};
// Stable empty-languages reference so the language-state effect (keyed on the
// languages array) doesn't re-run every render while docs load / for
// single-language docs.
const NO_LANGUAGES = [];
// Stable empty-collections reference so the collections-state effect (keyed on
// the collections array) doesn't re-run every render for single-bundle docs.
const NO_COLLECTIONS = [];
/* ── Public state primitives (the default's loading/empty bodies) ── */
/**
 * A titled message inside the docs layout, shown when there are no docs to
 * render: nothing is published yet, or the requested page does not exist.
 * `BusinessDocs` uses it for those cases; use it when you compose your own
 * docs page.
 *
 * @param props The empty-state props.
 * @example
 * ```tsx
 * import { BusinessDocsEmptyState } from "@farthershore/farthershore-js/components";
 *
 * export function DocsComingSoon({ signedIn }: { signedIn: boolean }) {
 *   return (
 *     <BusinessDocsEmptyState
 *       title="Documentation coming soon"
 *       body="Docs have not been published for this product yet."
 *       href="/pricing"
 *       linkLabel="See plans"
 *       signedIn={signedIn}
 *       standalonePreview={false}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsEmptyState({ title, body, href, linkLabel, signedIn, standalonePreview, className, children, }) {
    const { Link } = useDocsNav();
    return (_jsx(BusinessDocsEmptyShell, { signedIn: signedIn, standalonePreview: standalonePreview, className: className, children: _jsxs("div", { className: "fs-docs-empty", children: [_jsx("h2", { children: title }), _jsx("p", { children: body }), href && linkLabel ? _jsx(Link, { href: href, children: linkLabel }) : null, children] }) }));
}
/**
 * The docs layout with a loading placeholder, shown while docs are being
 * fetched. `BusinessDocs` uses it while loading; use it when you compose your
 * own docs page.
 *
 * @param props The loading-state props.
 * @example
 * ```tsx
 * import { BusinessDocsLoading } from "@farthershore/farthershore-js/components";
 *
 * export function DocsPlaceholder({ signedIn }: { signedIn: boolean }) {
 *   return <BusinessDocsLoading signedIn={signedIn} standalonePreview={false} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsLoading({ signedIn, standalonePreview, className, }) {
    return (_jsx(BusinessDocsEmptyShell, { signedIn: signedIn, standalonePreview: standalonePreview, className: className, children: _jsx("div", { className: "fs-docs-loading", "aria-hidden": true }) }));
}
/* ── Headless data hook (one fetch feeds every connector-fed part) ── */
/**
 * Headless docs data hook (Tier 3) — fetches current `_index.yaml` → every
 * page .mdx off `docsBaseUrl` (= boot.business.docsBaseUrl) through the
 * session-scoped fetch memo (fetchBusinessDocs), keyed by base/env so a
 * stale resolution is never shown for the current key. Returns
 * `{ loading, docs }` — `docs` is null while unpublished or after a fetch
 * failure. This is the single fetch that feeds every connector-fed docs
 * subcomponent.
 */
export function useBusinessDocs(docsBaseUrl, envName, 
/** This portal's API host (`boot.business.gatewayHost`): a preview's
 *  fallback to the latest release's reference shows its URLs. */
apiHost = null, 
/** The page being read (e.g. the slug path). When the last result was
 *  incomplete, a change of this fetches again — once per navigation, never
 *  in a loop. */
retryKey = null) {
    const key = `${docsBaseUrl ?? ""}|${envName ?? ""}|${apiHost ?? ""}`;
    const [state, setState] = useState(null);
    const incomplete = state !== null && state.key === key && state.docs?.incomplete === true;
    // Bumped when the reader navigates while the docs are incomplete; the
    // fetch below re-runs once per bump, keeping what is shown meanwhile.
    const [attempt, setAttempt] = useState(0);
    const lastRetryKey = useRef(retryKey);
    useEffect(() => {
        if (retryKey === lastRetryKey.current)
            return;
        lastRetryKey.current = retryKey;
        if (incomplete)
            setAttempt((n) => n + 1);
    }, [retryKey, incomplete]);
    useEffect(() => {
        if (!docsBaseUrl) {
            setState({ key, docs: null });
            return;
        }
        let cancelled = false;
        void fetchBusinessDocs(docsBaseUrl, { envName, apiHost }).then((docs) => {
            if (!cancelled)
                setState({ key, docs });
        });
        return () => {
            cancelled = true;
        };
    }, [docsBaseUrl, envName, apiHost, key, attempt]);
    const ready = state !== null && state.key === key;
    return { loading: !ready, docs: ready ? state.docs : null };
}
/**
 * Loads one docs page's source on demand (the page being read), through the
 * session-scoped page memo (fetchBusinessDocsPage). `slug` null loads
 * nothing. Returns `{ loading, source }`; `source` is null while loading or
 * after a failure.
 */
export function useBusinessDocsPageSource(docsBaseUrl, envName, slug) {
    const key = `${docsBaseUrl ?? ""}|${envName ?? ""}|${slug ?? ""}`;
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!docsBaseUrl || !slug) {
            setState({ key, source: null });
            return;
        }
        let cancelled = false;
        void fetchBusinessDocsPage(docsBaseUrl, slug, { envName }).then((source) => {
            if (!cancelled)
                setState({ key, source });
        });
        return () => {
            cancelled = true;
        };
    }, [docsBaseUrl, envName, slug, key]);
    const ready = state !== null && state.key === key;
    return { loading: !ready, source: ready ? state.source : null };
}
/* ── Location defaults (props win) ─────────────────────────────── */
function readLocationSlugPath() {
    if (typeof window === "undefined")
        return "";
    const path = window.location.pathname;
    // Mounted somewhere other than /docs → treat as the docs index.
    if (path !== "/docs" && !path.startsWith("/docs/"))
        return "";
    return path.replace(/^\/docs\/?/, "");
}
function readLocationStandalone() {
    if (typeof window === "undefined")
        return false;
    return isStandaloneView(new URLSearchParams(window.location.search).getAll("view"));
}
/** Current /docs location state, re-read on popstate (back/forward). Pushes
 *  from a host router are expected to re-render us with fresh props instead.
 *  The docs language is not location state: `useDocsLanguageState` owns it
 *  (`?lang=` is only a one-time seed there). */
function useLocationDocsState() {
    const [state, setState] = useState(() => ({
        slugPath: readLocationSlugPath(),
        standalone: readLocationStandalone(),
    }));
    useEffect(() => {
        const onPopState = () => setState({
            slugPath: readLocationSlugPath(),
            standalone: readLocationStandalone(),
        });
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);
    return state;
}
/**
 * The entire /docs page, headless (Tier 3): route parsing → bootstrap-fed
 * fetch → embedded/standalone mode → ready/empty/loading state. This is
 * EXACTLY what `<BusinessDocs/>` renders from — builders composing a custom
 * docs page get the same orchestration without re-deriving any of it.
 * Side-effect-free beyond the data fetch: navigation (redirectTo), document
 * title, and scroll behavior belong to the caller.
 */
export function useBusinessDocsPage(input = {}) {
    const location = useLocationDocsState();
    const slugPath = input.slugPath ?? location.slugPath;
    const standalonePreview = input.view === "standalone" ? true : location.standalone;
    const boot = useBootstrap();
    const auth = useOptionalFsAuth();
    // ?view=standalone skips auth entirely in the SSR app (token = null).
    const authSignedIn = auth?.loaded ? auth.signedIn : false;
    const signedIn = standalonePreview ? false : authSignedIn;
    const mode = resolveDocsMode({ signedIn, standalonePreview });
    const productName = boot.data?.branding.displayName || "Documentation";
    const iconUrl = boot.data?.branding.iconUrl ?? null;
    const logoUrl = boot.data?.branding.logoUrl ?? null;
    const docsBaseUrl = boot.data?.business.docsBaseUrl ?? null;
    const envName = boot.data?.environment?.name ?? null;
    const apiHost = boot.data?.business.gatewayHost ?? null;
    const segments = splitSlugPath(slugPath);
    const route = segments === null ? INVALID_ROUTE : resolveDocsRoute(segments);
    const shouldFetch = route.valid && Boolean(docsBaseUrl);
    const { loading, docs } = useBusinessDocs(shouldFetch ? docsBaseUrl : null, envName, apiHost, slugPath);
    // The page being read: an endpoint or the overview of a generated API
    // reference (data that came with the index), or a written page whose
    // source loads now.
    const resolved = (() => {
        if (!docs || docs.index.pages.length === 0)
            return null;
        const currentSlug = resolveCurrentSlug(docs.index, route.pageSlug);
        const endpoint = docs.reference?.endpoints[currentSlug];
        const referenceOverview = docs.reference?.overview.slug === currentSlug
            ? docs.reference.overview
            : undefined;
        return { currentSlug, endpoint, referenceOverview };
    })();
    const sourceSlug = resolved && !resolved.endpoint && !resolved.referenceOverview
        ? resolved.currentSlug
        : null;
    const pageSource = useBusinessDocsPageSource(shouldFetch ? docsBaseUrl : null, envName, sourceSlug);
    const redirectTo = null;
    const state = (() => {
        if (boot.isLoading)
            return { status: "booting" };
        if (!route.valid) {
            return {
                status: "empty",
                reason: "invalid-route",
                backHref: withStandaloneView("/docs", standalonePreview),
            };
        }
        if (loading)
            return { status: "loading" };
        if (!docs || docs.index.pages.length === 0) {
            return {
                status: "empty",
                reason: "not-published",
                backHref: withStandaloneView("/docs", standalonePreview),
            };
        }
        if (redirectTo)
            return { status: "loading" };
        const defaultSlug = docs.index.defaultPage ?? docs.index.pages[0] ?? "";
        const currentSlug = resolved.currentSlug;
        const page = findBusinessDocsPage(docs.index, currentSlug);
        const notFound = {
            status: "empty",
            reason: "page-not-found",
            backHref: withStandaloneView("/docs", standalonePreview),
        };
        if (!page)
            return notFound;
        const standaloneHref = buildStandaloneHref({
            slug: currentSlug,
            defaultSlug,
        });
        const generated = resolved.endpoint ?? resolved.referenceOverview;
        if (generated || pageSource.loading) {
            // An API reference page (no source), or a written page still loading:
            // the navigation renders now.
            return {
                status: "ready",
                docs,
                currentSlug,
                defaultSlug,
                pageTitle: generated?.title ?? page.title,
                ...(page.description !== undefined && !generated
                    ? { pageDescription: page.description }
                    : {}),
                mdxSource: "",
                headings: [],
                frontmatter: {},
                standaloneHref,
                ...(generated ? {} : { pageLoading: true }),
                ...(resolved.endpoint ? { endpoint: resolved.endpoint } : {}),
                ...(resolved.referenceOverview
                    ? { referenceOverview: resolved.referenceOverview }
                    : {}),
            };
        }
        const rawSource = pageSource.source ?? "";
        if (!rawSource)
            return notFound;
        const frontmatter = parsePageFrontmatter(rawSource);
        const layout = frontmatter.layout ?? page.layout;
        return {
            status: "ready",
            docs,
            currentSlug,
            defaultSlug,
            pageTitle: frontmatter.title ?? page.title,
            pageDescription: frontmatter.description ?? page.description,
            mdxSource: stripFrontmatter(rawSource),
            headings: extractHeadings(rawSource),
            frontmatter,
            ...(layout ? { layout } : {}),
            standaloneHref,
        };
    })();
    // The index's declared languages: empty until the index is ready and for
    // single-language docs. The active language is NOT resolved here — that is
    // `useDocsLanguageState`'s job (one source of truth).
    const languages = state.status === "ready"
        ? (state.docs.index.languages ?? NO_LANGUAGES)
        : NO_LANGUAGES;
    // Single-page projection — the bare {slug,title,description,mdxSource,
    // headings,frontmatter} shape, available whenever the page resolved. The
    // `single` input flag is purely a documentation seam: callers that asked
    // for single-page mode read `page`; shell callers ignore it.
    const page = state.status === "ready" && !state.pageLoading
        ? {
            slug: state.currentSlug,
            title: state.pageTitle,
            ...(state.pageDescription !== undefined
                ? { description: state.pageDescription }
                : {}),
            mdxSource: state.mdxSource,
            headings: state.headings,
            frontmatter: state.frontmatter,
            ...(state.layout ? { layout: state.layout } : {}),
            // Generated pages carry their content here, and the page body
            // renders it.
            ...(state.endpoint ? { endpoint: state.endpoint } : {}),
            ...(state.referenceOverview
                ? { referenceOverview: state.referenceOverview }
                : {}),
        }
        : null;
    // Collections (route-bearing multi-bundle axis). Empty/null for single-bundle
    // docs, so the downstream tab-bar/provider wiring is inert in the common case.
    const collections = state.status === "ready"
        ? (state.docs.index.collections ?? NO_COLLECTIONS)
        : NO_COLLECTIONS;
    const activeCollection = state.status === "ready" && state.docs.index.collections
        ? resolveActiveCollection({
            explicit: state.currentSlug.split("/")[0] || null,
            defaultCollection: state.docs.index.defaultCollection,
            collections,
        })
        : null;
    return {
        mode,
        signedIn,
        standalonePreview,
        productName,
        iconUrl,
        logoUrl,
        redirectTo,
        state,
        page,
        languages,
        collections,
        activeCollection,
    };
}
/* ── The one-tag default (Tier 1): hook + states + primitives ───── */
// Presentation copy for each empty reason — kept in the COMPONENT (the hook
// reports the reason; what to say about it is a rendering decision).
const EMPTY_COPY = {
    "invalid-route": {
        title: "Page not found",
        body: "This docs page has not been published.",
        linkLabel: "Go to first page",
    },
    "not-published": {
        title: "Documentation coming soon",
        body: "Docs have not been published for this product yet.",
    },
    "page-not-found": {
        title: "Page not found",
        body: "This docs page has not been published.",
        linkLabel: "Go to first page",
    },
};
/**
 * Your product's complete docs page: navigation, search, page content, and
 * code samples, read from the docs you publish. Mount it on your `/docs` route
 * inside `FartherShoreRoot`; it works with no props.
 *
 * Signed-in visitors get a layout that sits inside your portal. Signed-out
 * visitors, and any URL with `?view=standalone`, get a public, full-page
 * layout. It ships no CSS; style its `.fs-docs-*` class names.
 *
 * @param props The docs props. All optional.
 * @example
 * ```tsx
 * import { BusinessDocs } from "@farthershore/farthershore-js/components";
 * import type { DocsLinkProps } from "@farthershore/farthershore-js/components";
 * import type { ReactElement } from "react";
 *
 * declare function RouteLink(props: DocsLinkProps): ReactElement;
 * declare const navigate: (to: string, opts?: { replace?: boolean }) => void;
 *
 * export function DocsPage({ slugPath }: { slugPath: string }) {
 *   return (
 *     <BusinessDocs
 *       slugPath={slugPath}
 *       Link={RouteLink}
 *       navigate={navigate}
 *       slots={{ asideRail: <a href="/dashboard/keys">API keys</a> }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocs(props = {}) {
    const { className } = props;
    const boot = useBootstrap();
    // The renderer loads while the docs are fetched, not after them.
    usePreloadMarkdown();
    const navigate = props.navigate ?? defaultDocsNavigate;
    const navValue = useMemo(() => ({ Link: props.Link ?? DefaultDocsLink, navigate }), [props.Link, navigate]);
    const page = useBusinessDocsPage({
        slugPath: props.slugPath,
        view: props.view,
    });
    const { signedIn, standalonePreview, redirectTo, state, languages } = page;
    // Stateful multi-language selection — the ONE source of the active
    // language: seeded from the resolved index languages/default (empty until
    // ready / single-language → activeLanguage: null → byte-identical to
    // no-language docs), scoped per docs title so two products on one origin
    // don't share a stored choice.
    // `<LangBlock>` and the code-card tabs read this context.
    const defaultLanguage = state.status === "ready"
        ? (state.docs.index.defaultLanguage ?? null)
        : null;
    const docsScopeKey = state.status === "ready" ? (state.docs.index.title ?? null) : null;
    const languageState = useDocsLanguageState({
        languages,
        defaultLanguage,
        scopeKey: docsScopeKey,
    });
    // Stateful collection selection: routeCollection = the resolved active
    // collection (first slug segment); onSelect navigates to the picked
    // collection's landing page (canonicalized against the global default).
    // Empty collections → inert (the selector hides itself at ≤1).
    const collectionDefault = state.status === "ready"
        ? (state.docs.index.defaultCollection ?? null)
        : null;
    const globalDefaultPage = state.status === "ready" ? state.docs.index.defaultPage : undefined;
    const indexCollections = state.status === "ready" ? state.docs.index.collections : undefined;
    const onSelectCollection = useCallback((collection) => {
        const full = indexCollections?.find((c) => c.id === collection.id);
        if (!full)
            return;
        const href = productDocsHref(full.defaultPage, globalDefaultPage, standalonePreview ? "standalone" : undefined);
        const destination = new URL(href, "https://docs.invalid");
        if (languageState.activeLanguage) {
            destination.searchParams.set("lang", languageState.activeLanguage);
        }
        navigate(`${destination.pathname}${destination.search}${destination.hash}`);
    }, [
        indexCollections,
        globalDefaultPage,
        standalonePreview,
        languageState.activeLanguage,
        navigate,
    ]);
    const collectionsState = useDocsCollectionsState({
        collections: page.collections,
        defaultCollection: collectionDefault,
        routeCollection: page.activeCollection,
        onSelect: onSelectCollection,
    });
    useEffect(() => {
        if (redirectTo)
            navigate(redirectTo, { replace: true });
    }, [redirectTo, navigate]);
    // Tab title is business-derived: the product's display name from the
    // resolved bootstrap — never a hardcoded product-type assumption.
    const productDisplayName = boot.data?.branding.displayName ?? null;
    useEffect(() => {
        document.title = productDisplayName
            ? `Documentation · ${productDisplayName}`
            : "Documentation";
    }, [productDisplayName]);
    // SPA navigation keeps scroll position; mirror the SSR full-page behavior
    // (top on page change, anchor when a #hash is present).
    // A written page's body loads after the navigation: scroll once it has
    // (so a `#heading` link reaches a heading that wasn't in the DOM yet).
    const scrollSlug = state.status === "ready" && !state.pageLoading ? state.currentSlug : null;
    useEffect(() => {
        if (!scrollSlug)
            return;
        const hash = window.location.hash.slice(1);
        if (hash) {
            let id = hash;
            try {
                id = decodeURIComponent(hash);
            }
            catch {
                // keep the raw hash
            }
            return scrollToElementWhenRendered(id);
        }
        else {
            // Embedded mode renders inside the host shell's own scroll container
            // (an overflow-y:auto <main>), which window.scrollTo cannot reach —
            // reset any scrolled ancestor of the docs root too (the SSR full-page
            // navigation got this for free).
            const root = document.querySelector(".fs-docs");
            for (let el = root?.parentElement ?? null; el; el = el.parentElement) {
                if (el.scrollTop > 0)
                    el.scrollTop = 0;
            }
            window.scrollTo(0, 0);
        }
    }, [scrollSlug]);
    const body = (() => {
        switch (state.status) {
            case "booting":
            case "loading":
                return (_jsx(BusinessDocsLoading, { signedIn: signedIn, standalonePreview: standalonePreview, className: className }));
            case "empty": {
                const copy = EMPTY_COPY[state.reason];
                return (_jsx(BusinessDocsEmptyState, { title: copy.title, body: copy.body, href: copy.linkLabel ? state.backHref : undefined, linkLabel: copy.linkLabel, signedIn: signedIn, standalonePreview: standalonePreview, className: className }));
            }
            case "ready":
                return (_jsx(BusinessDocsView, { signedIn: signedIn, standalonePreview: standalonePreview, productName: page.productName, docs: state.docs, currentSlug: state.currentSlug, defaultSlug: state.defaultSlug, iconUrl: page.iconUrl, logoUrl: page.logoUrl, pageTitle: state.pageTitle, pageDescription: state.pageDescription, mdxSource: state.mdxSource, headings: state.headings, standaloneHref: state.standaloneHref, className: className, activeCollection: page.activeCollection, ...(state.layout ? { layout: state.layout } : {}), ...(props.mdxComponents
                        ? { mdxComponents: props.mdxComponents }
                        : {}), ...(props.renderCodeRailSection
                        ? { renderCodeRailSection: props.renderCodeRailSection }
                        : {}), ...(props.slots ? { slots: props.slots } : {}), ...(state.pageLoading ? { pageLoading: true } : {}), ...(state.endpoint ? { endpoint: state.endpoint } : {}), ...(state.referenceOverview
                        ? { referenceOverview: state.referenceOverview }
                        : {}), ...(props.renderEndpointPage
                        ? { renderEndpointPage: props.renderEndpointPage }
                        : {}), ...(props.renderReferenceOverview
                        ? { renderReferenceOverview: props.renderReferenceOverview }
                        : {}) }));
        }
    })();
    return (_jsx(DocsNavProvider, { value: navValue, children: _jsx(DocsCollectionsProvider, { value: collectionsState, children: _jsx(DocsLanguageProvider, { value: languageState, children: body }) }) }));
}
/** How long a `#heading` link waits for its heading to render (the markdown
 *  renderer loads lazily) before giving up. */
const HASH_SCROLL_WAIT_MS = 5_000;
/**
 * Scroll to the element with `id` now, or as soon as it is rendered (within
 * HASH_SCROLL_WAIT_MS). Returns a cleanup that stops waiting.
 */
function scrollToElementWhenRendered(id) {
    const target = document.getElementById(id);
    if (target) {
        target.scrollIntoView();
        return () => { };
    }
    const observer = new MutationObserver(() => {
        const found = document.getElementById(id);
        if (!found)
            return;
        stop();
        found.scrollIntoView();
    });
    const timer = window.setTimeout(() => stop(), HASH_SCROLL_WAIT_MS);
    const stop = () => {
        observer.disconnect();
        window.clearTimeout(timer);
    };
    observer.observe(document.body, { childList: true, subtree: true });
    return stop;
}
/* ── Customization surface (re-exported for one-import access) ───── */
export { BusinessDocsPageBody } from "./product-docs-customize.js";
