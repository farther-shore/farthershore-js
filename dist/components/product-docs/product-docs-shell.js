"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// The docs shell — the SDK's managed docs experience, ported from
// apps/dev-portal/src/components/product-docs/product-docs-shell.tsx onto the
// kit's plain-React stack: the host-router seam (useDocsNav) instead of
// next/link, inline SVG icons instead of lucide, fs-docs-* classes over
// --fs-* tokens, and overlays (search dialog, mobile drawer) portaled to
// document.body through DocsOverlayPortal — which re-establishes the docs
// theme scope on the portal layer, so the dialog renders right in ANY host
// layout (an in-place position:fixed overlay broke whenever an embedding
// shell hid or transformed an ancestor).
//
// Behavior ported: multi-open nav groups, heading subtrees with
// IntersectionObserver scroll-spy + previous-page pinning, client-side
// search overlay ("/" hotkey, 8 results), copy-markdown page actions, tabbed
// code cards with response strips, prev/next pager, collapsible sidebar
// persisted in localStorage, and the mobile "Browse docs" drawer.
import { useCallback, useEffect, useId, useMemo, useRef, useState, } from "react";
import { hasOtherOpenDialog, useDialogFocus } from "../use-dialog-focus.js";
import { createPortal } from "react-dom";
import { DocsMethodBadge, copyToClipboard, codeTabKeyTarget, focusCodeTab, normalizeHttpMethod, useDocsCodeGroup, useDocsLanguage, useHeadingSpy, useOpenGroups, } from "../docs-chrome/index.js";
import { DocsHighlightedCode } from "../docs-chrome/highlighted-code.js";
import { codeTabLanguageWords } from "../docs-chrome/code-language.js";
import { useDocsNav } from "./navigation.js";
import { productDocsHref } from "./docs-route.js";
import { BarChartIcon, BookOpenIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CopyIcon, CreditCardIcon, ExternalLinkIcon, FileTextIcon, GaugeIcon, KeyIcon, MenuIcon, RouteIcon, SearchIcon, ShieldAlertIcon, ShieldCheckIcon, TerminalIcon, WrenchIcon, XIcon, ZapIcon, } from "./icons.js";
const ICONS = {
    "bar-chart-3": BarChartIcon,
    "book-open": BookOpenIcon,
    check: CheckIcon,
    "credit-card": CreditCardIcon,
    gauge: GaugeIcon,
    key: KeyIcon,
    route: RouteIcon,
    "shield-alert": ShieldAlertIcon,
    "shield-check": ShieldCheckIcon,
    terminal: TerminalIcon,
    wrench: WrenchIcon,
    zap: ZapIcon,
};
const SIDEBAR_COLLAPSED_KEY = "product-docs-sidebar-collapsed";
const SEARCH_SHORTCUT_KEY = "fs-docs-search-shortcut";
const CODE_CARD_TAB_STORAGE_KEY = "fs-docs-code-card-tab";
const CODE_CARD_TAB_EVENT = "fs-docs-code-card-tab-change";
export function cn(...parts) {
    return parts.filter(Boolean).join(" ");
}
function DocIcon({ name }) {
    const Glyph = name && name in ICONS ? ICONS[name] : FileTextIcon;
    return _jsx(Glyph, {});
}
/** Copy `value` to the clipboard (the shared docs-chrome copy: the Clipboard
 *  API, else a throwaway selection that never paints). Resolves whether the
 *  copy worked. */
export async function copyText(value) {
    return copyToClipboard(value);
}
/** Shown (and announced) when a copy fails, instead of a false "Copied". */
export const COPY_FAILED_LABEL = "Couldn't copy. Select the text and copy it.";
/**
 * A copy button's feedback: `copy(value)` copies and shows `copied` or
 * `failed` for a moment, so a failed copy is never reported as done.
 */
export function useCopyFeedback() {
    const [state, setState] = useState("idle");
    const [attempt, setAttempt] = useState(0);
    const timer = useRef(null);
    useEffect(() => () => {
        if (timer.current)
            clearTimeout(timer.current);
    }, []);
    const copy = useCallback(async (value) => {
        const ok = await copyText(value);
        if (timer.current)
            clearTimeout(timer.current);
        setState(ok ? "copied" : "failed");
        setAttempt((n) => n + 1);
        timer.current = setTimeout(() => setState("idle"), 1800);
    }, []);
    return { state, attempt, copy };
}
/**
 * A copy button's result for screen readers (WCAG 4.1.3): a polite status
 * region that is always mounted, with each result in a freshly keyed
 * element so the same result twice is announced twice.
 */
export function CopyStatus({ state, attempt, copied = "Copied", }) {
    return (_jsx("span", { className: "fs-sr-only", role: "status", children: state === "idle" ? null : (_jsx("span", { children: state === "copied" ? copied : COPY_FAILED_LABEL }, attempt)) }));
}
/** The glyph for a copy button in `state`. */
export function CopyFeedbackIcon({ state }) {
    return state === "copied" ? (_jsx(CheckIcon, {})) : state === "failed" ? (_jsx(XIcon, {})) : (_jsx(CopyIcon, {}));
}
function readPreferredCodeCardTab() {
    if (typeof window === "undefined")
        return null;
    try {
        return window.localStorage.getItem(CODE_CARD_TAB_STORAGE_KEY);
    }
    catch {
        return null;
    }
}
function writePreferredCodeCardTab(label) {
    if (typeof window === "undefined")
        return;
    try {
        window.localStorage.setItem(CODE_CARD_TAB_STORAGE_KEY, label);
    }
    catch {
        // Storage is progressive; same-page syncing still works through the event.
    }
    window.dispatchEvent(new CustomEvent(CODE_CARD_TAB_EVENT, { detail: label }));
}
function usePreferredCodeCardTab(enabled) {
    const [label, setLabel] = useState(() => enabled ? readPreferredCodeCardTab() : null);
    useEffect(() => {
        if (!enabled) {
            setLabel(null);
            return;
        }
        setLabel(readPreferredCodeCardTab());
        const onTabChange = (event) => {
            const detail = event.detail;
            if (typeof detail === "string")
                setLabel(detail);
        };
        const onStorage = (event) => {
            if (event.key === CODE_CARD_TAB_STORAGE_KEY)
                setLabel(event.newValue);
        };
        window.addEventListener(CODE_CARD_TAB_EVENT, onTabChange);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener(CODE_CARD_TAB_EVENT, onTabChange);
            window.removeEventListener("storage", onStorage);
        };
    }, [enabled]);
    return label;
}
/** Set on <body> while a docs overlay (search, mobile nav) is open. */
const OVERLAY_ATTRIBUTE = "data-fs-docs-overlay";
/** Body scroll-lock marker for docs dialogs. */
function useOverlay(open) {
    useEffect(() => {
        if (!open)
            return;
        // The host's CSS locks the page's scroll while an overlay is open
        // (`body[data-fs-docs-overlay="open"] { overflow: hidden }`).
        const previousOverlay = document.body.getAttribute(OVERLAY_ATTRIBUTE);
        document.body.setAttribute(OVERLAY_ATTRIBUTE, "open");
        return () => {
            if (previousOverlay === null) {
                document.body.removeAttribute(OVERLAY_ATTRIBUTE);
            }
            else {
                document.body.setAttribute(OVERLAY_ATTRIBUTE, previousOverlay);
            }
        };
    }, [open]);
}
/**
 * Render an open overlay in a portal on document.body instead of in place.
 * An in-place position:fixed overlay inherits every hazard of the host
 * layout it happens to be nested in: a display:none ancestor hides it (the
 * search trigger lives in the docs sidebar, which narrow viewports hide),
 * and any transformed/filtered wrapper an embedding shell adds turns
 * `fixed` into "absolute within that box" — a dialog floating mid-content
 * with no backdrop. The portal makes <body> the dialog's only ancestor.
 *
 * The docs styling still applies because the layer re-establishes it: the
 * `.fs-docs-overlay-layer` class carries the docs token mappings in the
 * host's stylesheet — which declares its tokens on `:root` too, so the
 * body-level layer resolves them without any SDK plumbing. The SDK adds
 * nothing but the class hook.
 */
function DocsOverlayPortal({ children }) {
    // Non-browser render (SSR): fall back to in-place markup.
    if (typeof document === "undefined")
        return _jsx(_Fragment, { children: children });
    return createPortal(_jsx("div", { className: "fs-docs-overlay-layer", children: children }), document.body);
}
// ── Page actions (copy markdown / open standalone) ─────────────────
/**
 * Page actions for a docs page: a "Copy markdown" button, and an optional link
 * that opens the page's public layout in a new tab.
 *
 * @param props The page action props.
 * @example
 * ```tsx
 * import { BusinessDocsPageActions } from "@farthershore/farthershore-js/components";
 *
 * export function PageHeader({ title, source }: { title: string; source: string }) {
 *   return (
 *     <header>
 *       <h1>{title}</h1>
 *       <BusinessDocsPageActions
 *         markdown={source}
 *         standaloneHref="/docs/quickstart?view=standalone"
 *       />
 *     </header>
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsPageActions({ markdown, standaloneHref, }) {
    const { state, attempt, copy } = useCopyFeedback();
    return (_jsxs("div", { className: "fs-docs-page-actions", role: "group", "aria-label": "Page actions", children: [_jsxs("button", { type: "button", className: "fs-docs-action-button", "data-copied": state === "copied" || undefined, "data-copy-failed": state === "failed" || undefined, title: state === "failed" ? COPY_FAILED_LABEL : undefined, onClick: () => void copy(markdown), children: [_jsx(CopyFeedbackIcon, { state: state }), _jsx("span", { children: state === "copied"
                            ? "Copied"
                            : state === "failed"
                                ? "Couldn't copy"
                                : "Copy markdown" })] }), _jsx(CopyStatus, { state: state, attempt: attempt, copied: "Markdown copied" }), standaloneHref ? (_jsx("a", { href: standaloneHref, target: "_blank", rel: "noopener noreferrer", className: "fs-docs-icon-action", "aria-label": "Open standalone docs in a new window", title: "Open standalone", children: _jsx(ExternalLinkIcon, {}) })) : null] }));
}
// ── Navigation ─────────────────────────────────────────────────────
/**
 * The docs navigation tree: groups of page links, with the current page's
 * section headings listed under it. Hidden pages are left out; pages are
 * never filtered by language.
 *
 * Any number of groups can be open at once, and the group holding the current
 * page opens automatically.
 *
 * @param props The navigation props.
 * @example
 * ```tsx
 * import { BusinessDocsNav } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsNavPanel({ slug }: { slug: string }) {
 *   return <BusinessDocsNav index={index} currentSlug={slug} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsNav({ index, currentSlug, collapsed = false, onNavigate, collapsibleGroups = true, view, headings, }) {
    const { Link } = useDocsNav();
    const navIdBase = useId();
    // Multi-open nav groups: any number of sections can be expanded at once —
    // builders author arbitrary docs trees, so readers must never be forced to
    // close one section to look at another. The group holding the current page
    // opens automatically on navigation and stays open until explicitly closed.
    // (Deliberate upgrade over the SSR original's single-open accordion.) The
    // remount-safe accordion + h2 scroll-spy are the shared docs-chrome hooks,
    // identical to the dashboard platform-docs renderer.
    const activeGroupTitle = useMemo(() => index.navigation.find((group) => group.pages.some((page) => page.slug === currentSlug))?.title ??
        index.navigation[0]?.title ??
        null, [index.navigation, currentSlug]);
    const { isGroupOpen, toggleGroup } = useOpenGroups(activeGroupTitle);
    const [activeHeadingId, setActiveHeadingId] = useHeadingSpy(headings ?? [], currentSlug);
    return (_jsx("nav", { className: collapsed ? "fs-docs-nav fs-docs-nav-collapsed" : "fs-docs-nav", "aria-label": "Documentation", children: index.navigation.map((group, groupIndex) => {
            const groupClosed = collapsibleGroups && !collapsed && !isGroupOpen(group.title);
            // useId-scoped: the sidebar and the drawer both render this nav,
            // so ids derived from titles alone would collide.
            const groupItemsId = `${navIdBase}-group-${groupIndex}`;
            return (_jsxs("section", { className: "fs-docs-nav-group", children: [collapsibleGroups ? (_jsxs("button", { type: "button", className: "fs-docs-nav-group-title", "aria-expanded": !groupClosed, "aria-controls": groupItemsId, onClick: () => toggleGroup(group.title), children: [_jsx("span", { children: group.title }), _jsx(ChevronDownIcon, { className: groupClosed
                                    ? "fs-docs-nav-chevron fs-docs-nav-chevron-closed"
                                    : "fs-docs-nav-chevron" })] })) : (_jsx("div", { className: "fs-docs-nav-group-title fs-docs-nav-group-title-static", children: _jsx("span", { children: group.title }) })), _jsx("div", { id: groupItemsId, className: "fs-docs-nav-collapse", "data-closed": groupClosed ? "true" : undefined, 
                        // Set as a DOM attribute via ref, NOT JSX: React 18 silently
                        // drops boolean-valued unknown attributes (`inert` became a
                        // known prop only in React 19) and this package peers both.
                        // Inline callback re-runs on every commit, tracking groupClosed.
                        ref: (el) => {
                            if (!el)
                                return;
                            if (groupClosed)
                                el.setAttribute("inert", "");
                            else
                                el.removeAttribute("inert");
                        }, children: _jsx("div", { className: "fs-docs-nav-items", children: group.pages
                                .filter((page) => !page.hidden)
                                .map((page) => {
                                const isActive = page.slug === currentSlug;
                                // Only the page being read lists its sections.
                                const subtreeHeadings = !collapsed && isActive && headings
                                    ? headings.filter((h) => h.depth === 2)
                                    : [];
                                const pageHref = productDocsHref(page.slug, index.defaultPage, view);
                                // An HTTP-method badge ("GET", "post") is an endpoint row:
                                // the method takes the icon's fixed column, so labels line
                                // up. Any other badge keeps the trailing pill.
                                const method = normalizeHttpMethod(page.badge);
                                return (_jsxs("div", { children: [_jsxs(Link, { href: pageHref, className: isActive
                                                ? "fs-docs-nav-link fs-docs-nav-link-active"
                                                : "fs-docs-nav-link", onClickCapture: onNavigate, "aria-current": isActive ? "page" : undefined, title: collapsed ? page.title : undefined, "aria-label": collapsed ? page.title : undefined, children: [method ? (_jsx(DocsMethodBadge, { method: method, compact: true, decorative: collapsed })) : (_jsx(DocIcon, { name: page.icon })), _jsx("span", { className: "fs-docs-nav-title", children: page.title }), page.badge && !method ? (_jsx("span", { className: "fs-docs-badge", children: page.badge })) : null] }), subtreeHeadings.length > 0 ? (_jsx("div", { className: "fs-docs-nav-subtree", children: subtreeHeadings.map((heading) => (_jsx(Link, { href: `#${heading.id}`, className: cn("fs-docs-nav-subtree-link", heading.id === activeHeadingId && "is-active"), "aria-current": heading.id === activeHeadingId
                                                    ? "location"
                                                    : undefined, onClickCapture: () => setActiveHeadingId(heading.id), children: heading.text }, heading.id))) })) : null] }, page.slug));
                            }) }) })] }, group.title));
        }) }));
}
// ── Sidebar ────────────────────────────────────────────────────────
/**
 * The docs sidebar: search, navigation, and an optional collapse button and
 * footer. There is no language picker; readers choose a language on a code
 * block's own tabs.
 *
 * @param props The sidebar props.
 * @example
 * ```tsx
 * import { BusinessDocsSidebar } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsSidebar({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsSidebar
 *       title={index.title ?? "Documentation"}
 *       index={index}
 *       currentSlug={slug}
 *       collapsible
 *       showFooter={false}
 *       extraFooter={<a href="/support">Contact support</a>}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsSidebar({ title, index, currentSlug, collapsible = false, showSearch = true, showFooter = true, view, headings, extraFooter, }) {
    const [collapsed, setCollapsed] = useState(() => {
        if (typeof window === "undefined" || !collapsible)
            return false;
        try {
            return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
        }
        catch {
            return false;
        }
    });
    const collapseLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
    // Remembered only when the reader toggles it: opening the docs writes
    // nothing to the browser's storage.
    const toggleCollapsed = () => {
        const next = !collapsed;
        setCollapsed(next);
        try {
            window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
        }
        catch {
            // Ignore storage failures; the collapse control is progressive UI.
        }
    };
    return (_jsx("aside", { "aria-label": title, className: collapsed
            ? "fs-docs-sidebar fs-docs-sidebar-collapsed"
            : "fs-docs-sidebar", children: _jsxs("div", { className: "fs-docs-sidebar-inner", children: [showSearch ? (_jsx("div", { className: "fs-docs-sidebar-search", children: _jsx(BusinessDocsSearch, { index: index, view: view }) })) : null, _jsx(BusinessDocsNav, { index: index, currentSlug: currentSlug, collapsed: collapsed, collapsibleGroups: !collapsed, view: view, headings: headings }), collapsible || showFooter || (extraFooter && !collapsed) ? (_jsxs("div", { className: "fs-docs-sidebar-bottom", children: [collapsible ? (_jsxs("button", { type: "button", className: "fs-docs-collapse-btn", "aria-label": collapseLabel, "aria-expanded": !collapsed, onClick: toggleCollapsed, children: [_jsx(ChevronLeftIcon, {}), _jsx("span", { children: collapseLabel })] })) : null, extraFooter && !collapsed ? (_jsx("div", { className: "fs-docs-sidebar-extra-footer", children: extraFooter })) : null, showFooter ? (_jsx("div", { className: "fs-docs-sidebar-footer", children: _jsx("span", { children: "Powered by Farther Shore" }) })) : null] })) : null] }) }));
}
// ── Top bar ────────────────────────────────────────────────────────
/**
 * The top bar of the public docs layout: your brand (linking to the default
 * docs page), a mobile "Browse docs" menu, and a "Back to portal" link.
 *
 * `BusinessDocsView` shows it only in the public, full-page layout; inside your
 * portal, your own header takes its place.
 *
 * @param props The top bar props.
 * @example
 * ```tsx
 * import { BusinessDocsTopBar } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function PublicDocsHeader({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsTopBar
 *       productName="Acme API"
 *       index={index}
 *       currentSlug={slug}
 *       logoUrl="/logo.svg"
 *       view="standalone"
 *       signedIn={false}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsTopBar({ productName, index, currentSlug, iconUrl, logoUrl, view, signedIn, }) {
    const { Link } = useDocsNav();
    const homeHref = productDocsHref(index.defaultPage ?? index.pages[0] ?? "", index.defaultPage, view);
    return (_jsxs("header", { className: "fs-docs-topbar", children: [_jsxs(Link, { href: homeHref, className: "fs-docs-brand", children: [iconUrl ? (_jsx("img", { src: iconUrl, alt: "", className: "fs-docs-brand-logo" })) : (_jsx("span", { "aria-hidden": true, className: "fs-docs-brand-mark" })), logoUrl ? (_jsx("img", { src: logoUrl, alt: productName, className: "fs-docs-brand-wordmark" })) : (_jsx("span", { children: productName })), _jsx("em", { children: "Docs" })] }), _jsxs("div", { className: "fs-docs-topbar-actions", children: [_jsx(BusinessDocsMobileNav, { index: index, currentSlug: currentSlug, view: view }), _jsx(Link, { href: signedIn ? "/dashboard" : "/", className: "fs-docs-portal-link", children: "Back to portal" })] })] }));
}
// ── Search overlay ─────────────────────────────────────────────────
/**
 * A "Search docs" button that opens a search dialog over page titles,
 * descriptions, group names, and slugs. Readers can also press `/` to open it. Shows
 * up to 8 results, skipping hidden pages. Pages are never filtered by
 * language.
 *
 * @param props The search props.
 * @example
 * ```tsx
 * import { BusinessDocsSearch } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function HeaderSearch() {
 *   return <BusinessDocsSearch index={index} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsSearch({ index, view, }) {
    const { Link } = useDocsNav();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const panelRef = useRef(null);
    const triggerRef = useRef(null);
    const close = useCallback(() => {
        setOpen(false);
        setQuery("");
    }, []);
    // WCAG 2.1.4: a single-character shortcut must be possible to turn off.
    // The reader's choice is stored only once they change it.
    // Starts enabled on server and client alike; the stored choice is read
    // after mount so hydration never mismatches.
    const [shortcutEnabled, setShortcutEnabledState] = useState(true);
    useEffect(() => {
        try {
            if (window.localStorage.getItem(SEARCH_SHORTCUT_KEY) === "off") {
                setShortcutEnabledState(false);
            }
        }
        catch {
            // Storage unavailable: keep the default.
        }
    }, []);
    const setShortcutEnabled = (next) => {
        setShortcutEnabledState(next);
        try {
            window.localStorage.setItem(SEARCH_SHORTCUT_KEY, next ? "on" : "off");
        }
        catch {
            // Ignore storage failures; the choice still holds for this page.
        }
    };
    useEffect(() => {
        if (!shortcutEnabled)
            return;
        const onKeyDown = (event) => {
            if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
                return;
            }
            if (hasOtherOpenDialog(panelRef.current))
                return;
            const target = event.target;
            const tagName = target?.tagName;
            if (target?.isContentEditable ||
                tagName === "INPUT" ||
                tagName === "TEXTAREA" ||
                tagName === "SELECT") {
                return;
            }
            event.preventDefault();
            setOpen(true);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [shortcutEnabled]);
    useOverlay(open);
    useDialogFocus(open, panelRef, close);
    const pages = useMemo(() => index.navigation.flatMap((group) => group.pages.map((page) => ({
        ...page,
        groupTitle: group.title,
    }))), [index]);
    const results = pages
        .filter((page) => !page.hidden)
        .filter((page) => {
        const haystack = `${page.title} ${page.description ?? ""} ${page.groupTitle} ${page.slug}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
    })
        .slice(0, 8);
    return (_jsxs(_Fragment, { children: [_jsxs("button", { ref: triggerRef, type: "button", className: "fs-docs-search-trigger", onClick: () => setOpen(true), children: [_jsx(SearchIcon, {}), _jsx("span", { children: "Search docs..." }), shortcutEnabled ? _jsx("kbd", { children: "/" }) : null] }), open ? (_jsx(DocsOverlayPortal, { children: _jsx("div", { className: "fs-docs-search-overlay", "data-testid": "fs-docs-search-overlay", role: "presentation", onPointerDown: close, children: _jsxs("div", { ref: panelRef, className: "fs-docs-search-panel", tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": "Search documentation", onPointerDown: (event) => event.stopPropagation(), children: [_jsxs("div", { className: "fs-docs-search-input-row", children: [_jsx(SearchIcon, {}), _jsx("input", { value: query, onChange: (event) => setQuery(event.target.value), "aria-label": "Search documentation", placeholder: "Search docs, plans, examples..." }), _jsx("button", { type: "button", onClick: close, "aria-label": "Close search (esc)", children: "esc" })] }), _jsxs("label", { className: "fs-docs-search-shortcut", children: [_jsx("input", { type: "checkbox", checked: shortcutEnabled, onChange: (event) => setShortcutEnabled(event.target.checked) }), _jsxs("span", { children: ["Open search with ", _jsx("kbd", { children: "/" })] })] }), _jsx("div", { className: "fs-docs-search-results", children: results.map((page) => (_jsxs(Link, { href: productDocsHref(page.slug, index.defaultPage, view), onClickCapture: close, children: [_jsx(DocIcon, { name: page.icon }), _jsx("span", { children: page.title }), _jsx("em", { children: page.badge ?? page.groupTitle })] }, page.slug))) }), query.trim() && results.length === 0 ? (_jsxs("p", { className: "fs-docs-search-empty", children: ["No pages match \u201C", query.trim(), "\u201D."] })) : null, _jsx("p", { className: "fs-sr-only", role: "status", children: query.trim()
                                    ? results.length === 1
                                        ? "1 result"
                                        : `${results.length} results`
                                    : "" })] }) }) })) : null] }));
}
// ── Mobile drawer ──────────────────────────────────────────────────
/**
 * A "Browse docs" button that opens the docs navigation in a full-screen
 * panel, for small screens. The panel closes when the reader
 * picks a page.
 *
 * @param props The mobile navigation props.
 * @example
 * ```tsx
 * import { BusinessDocsMobileNav } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function MobileDocsMenu({ slug }: { slug: string }) {
 *   return <BusinessDocsMobileNav index={index} currentSlug={slug} />;
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsMobileNav({ index, currentSlug, view, }) {
    const [open, setOpen] = useState(false);
    const panelRef = useRef(null);
    const triggerRef = useRef(null);
    const close = useCallback(() => {
        setOpen(false);
    }, []);
    useOverlay(open);
    useDialogFocus(open, panelRef, close);
    return (_jsxs("div", { className: "fs-docs-mobile-nav", children: [_jsxs("button", { ref: triggerRef, type: "button", "aria-expanded": open, "aria-controls": "fs-docs-mobile-sheet", "aria-label": "Browse docs", onClick: () => setOpen(true), children: [_jsx(MenuIcon, {}), _jsx("span", { children: "Browse docs" })] }), open ? (_jsx(DocsOverlayPortal, { children: _jsx("div", { className: "fs-docs-mobile-overlay", role: "presentation", onPointerDown: close, children: _jsxs("div", { ref: panelRef, id: "fs-docs-mobile-sheet", className: "fs-docs-mobile-panel", tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-label": "Documentation navigation", onPointerDown: (event) => event.stopPropagation(), children: [_jsxs("div", { className: "fs-docs-mobile-panel-header", children: [_jsx("span", { children: "Browse docs" }), _jsx("button", { type: "button", onClick: close, "aria-label": "Close docs navigation", children: _jsx(XIcon, {}) })] }), _jsx(BusinessDocsNav, { index: index, currentSlug: currentSlug, onNavigate: close, collapsibleGroups: false, view: view })] }) }) })) : null] }));
}
// ── Code card ──────────────────────────────────────────────────────
/**
 * A tabbed code card with a copy button, as rendered for `<CodeBlock>` and
 * `<CodeGroup>` in docs pages. Every tab always shows. When a docs language is
 * active it only picks the selected tab, and choosing a language tab sets the
 * docs language for every code block. A card with language tabs but none for
 * the active language keeps its first tab and shows a "Not available in
 * {label}" note.
 *
 * When the card has a `response` tab or a `status`, a strip under the code
 * shows the status (default "200 OK"), latency, tokens, cost, and method and
 * endpoint.
 *
 * @param props The code card props.
 * @example
 * ```tsx
 * import { BusinessDocsCodeCard } from "@farthershore/farthershore-js/components";
 *
 * export function CreateWidgetExample() {
 *   return (
 *     <BusinessDocsCodeCard
 *       block={{
 *         title: "Create a widget",
 *         method: "POST",
 *         endpoint: "/v1/widgets",
 *         tabs: [
 *           { label: "curl", code: "curl -X POST https://api.acme.dev/v1/widgets" },
 *           { label: "node", code: "await acme.widgets.create();" },
 *         ],
 *       }}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsCodeCard({ block, }) {
    const [active, setActive] = useState(0);
    const { state, attempt, copy } = useCopyFeedback();
    const { activeLanguage } = useDocsLanguage();
    const preferredTabLabel = usePreferredCodeCardTab(activeLanguage === null);
    // Every tab shows. On a multi-language site the docs language picks the
    // selected tab (and a language tab click switches every card); with ≤1
    // language `group.selectedIndex` is null and the card keeps its own choice.
    const group = useDocsCodeGroup(block.tabs);
    // With one declared language the card starts on its first tab; with none,
    // it mirrors the reader's last tab choice across cards.
    useEffect(() => {
        if (activeLanguage !== null) {
            setActive(0);
            return;
        }
        const preferredIndex = preferredTabLabel
            ? block.tabs.findIndex((item) => item.label === preferredTabLabel)
            : -1;
        setActive(preferredIndex >= 0 ? preferredIndex : 0);
    }, [activeLanguage, preferredTabLabel, block.tabs]);
    const selected = group.selectedIndex ?? active;
    const safeActive = selected < block.tabs.length ? selected : 0;
    const tab = block.tabs[safeActive] ?? block.tabs[0];
    // ARIA tabs: one tab stop (the selected tab), arrows/Home/End move focus
    // AND selection, and the code is the tab panel the selected tab controls.
    const idBase = useId();
    const tabRefs = useRef([]);
    const selectTab = (index) => {
        const item = block.tabs[index];
        if (!item)
            return;
        setActive(index);
        group.selectTab(index, tabRefs.current[index]);
        if (activeLanguage === null)
            writePreferredCodeCardTab(item.label);
    };
    if (!tab)
        return null;
    const hasResponseTab = block.tabs.some((t) => t.label === "response");
    const panelId = `${idBase}-panel`;
    return (_jsxs("div", { className: "fs-docs-code-card", children: [_jsxs("div", { className: "fs-docs-code-card-header", children: [_jsx("span", { className: "fs-docs-code-card-eyebrow", children: block.title }), _jsx("div", { className: "fs-docs-code-card-tabs", role: "tablist", "aria-label": block.title || "Code samples", children: block.tabs.map((item, index) => (_jsx("button", { ref: (element) => {
                                tabRefs.current[index] = element;
                            }, id: `${idBase}-tab-${index}`, type: "button", role: "tab", "aria-selected": index === safeActive, "aria-controls": panelId, tabIndex: index === safeActive ? 0 : -1, onClick: () => selectTab(index), onKeyDown: (event) => {
                                const target = codeTabKeyTarget(event.key, index, block.tabs.length);
                                if (target === null)
                                    return;
                                event.preventDefault();
                                // Focus without the browser's own page scroll, THEN select:
                                // the scroll anchor is recorded where the focused tab sits.
                                focusCodeTab(tabRefs.current[target]);
                                selectTab(target);
                            }, children: item.label }, `${index}:${item.label}`))) }), _jsxs("div", { className: "fs-docs-code-card-tools", children: [_jsx("button", { type: "button", "aria-label": state === "failed" ? COPY_FAILED_LABEL : "Copy code", title: state === "failed" ? COPY_FAILED_LABEL : undefined, "data-copied": state === "copied" || undefined, "data-copy-failed": state === "failed" || undefined, onClick: () => void copy(tab.code), children: _jsx(CopyFeedbackIcon, { state: state }) }), _jsx(CopyStatus, { state: state, attempt: attempt, copied: "Code copied" })] })] }), group.missingLanguage ? (_jsxs("div", { className: "fs-docs-code-card-note", children: ["Not available in ", group.missingLanguage.label] })) : null, _jsx("pre", { id: panelId, role: "tabpanel", "aria-labelledby": `${idBase}-tab-${safeActive}`, tabIndex: 0, children: _jsx(DocsHighlightedCode, { code: tab.code, language: codeTabLanguageWords(tab) }) }, `${safeActive}:${tab.label}`), hasResponseTab || block.status ? (_jsxs("div", { className: "fs-docs-code-card-response", children: [_jsxs("span", { className: "fs-docs-code-card-response-item", children: [_jsx("span", { className: "fs-docs-code-card-response-dot", "aria-hidden": true }), _jsx("span", { className: "fs-docs-code-card-response-status", children: block.status ?? "200 OK" }), block.latency ? (_jsxs("span", { className: "fs-docs-code-card-response-dim", children: ["\u00B7 ", block.latency] })) : null] }), block.tokens ? (_jsxs("span", { className: "fs-docs-code-card-response-item", children: [_jsx("span", { className: "fs-docs-code-card-response-dim", children: "Tokens \u00B7 " }), _jsx("span", { className: "fs-docs-code-card-response-value", children: block.tokens })] })) : null, block.cost ? (_jsxs("span", { className: "fs-docs-code-card-response-item", children: [_jsx("span", { className: "fs-docs-code-card-response-dim", children: "Cost \u00B7 " }), _jsx("span", { className: "fs-docs-code-card-response-value", children: block.cost })] })) : null, block.method && block.endpoint ? (_jsxs("span", { className: "fs-docs-code-card-response-item fs-docs-code-card-response-endpoint", children: [block.method, " ", block.endpoint] })) : null] })) : null] }));
}
// ── Pager ──────────────────────────────────────────────────────────
/**
 * "Previous" and "Next" links to the neighboring docs pages. Hidden pages are
 * skipped; pages are never filtered by language. Renders nothing
 * when the current page has no neighbors or is not in `pages`.
 *
 * @param props The pager props.
 * @example
 * ```tsx
 * import {
 *   BusinessDocsPager,
 *   flattenBusinessDocsPages,
 * } from "@farthershore/farthershore-js/components";
 * import type { BusinessDocsIndex } from "@farthershore/farthershore-js/components";
 *
 * declare const index: BusinessDocsIndex;
 *
 * export function DocsFooter({ slug }: { slug: string }) {
 *   return (
 *     <BusinessDocsPager
 *       pages={flattenBusinessDocsPages(index)}
 *       current={slug}
 *       defaultSlug={index.defaultPage}
 *     />
 *   );
 * }
 * ```
 * @category Docs
 */
export function BusinessDocsPager({ pages, current, defaultSlug, view, }) {
    const { Link } = useDocsNav();
    const visible = pages.filter((page) => !page.hidden);
    const index = visible.findIndex((page) => page.slug === current);
    const previous = (index > 0 ? visible[index - 1] : null) ?? null;
    const next = (index >= 0 ? visible[index + 1] : null) ?? null;
    if (!previous && !next)
        return null;
    return (_jsxs("nav", { className: "fs-docs-pager", "aria-label": "Pagination", children: [previous ? (_jsxs(Link, { href: productDocsHref(previous.slug, defaultSlug, view), children: [_jsx(ChevronLeftIcon, { className: "fs-docs-pager-arrow-prev" }), _jsxs("span", { className: "fs-docs-pager-content", children: [_jsx("span", { className: "fs-docs-pager-kicker", children: "Previous" }), _jsx("span", { className: "fs-docs-pager-title", children: previous.title })] })] })) : (_jsx("div", {})), next ? (_jsxs(Link, { href: productDocsHref(next.slug, defaultSlug, view), className: "fs-docs-pager-next", children: [_jsxs("span", { className: "fs-docs-pager-content", children: [_jsx("span", { className: "fs-docs-pager-kicker", children: "Next" }), _jsx("span", { className: "fs-docs-pager-title", children: next.title })] }), _jsx(ChevronRightIcon, { className: "fs-docs-pager-arrow-next" })] })) : null] }));
}
