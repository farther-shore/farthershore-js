"use client";
import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Required-surface registry — the seam between parts that carry a legally
// required surface (a purchase notice, the cancel entry, footer legal links)
// and the development report that lists which ones a page is missing.
//
// A part calls `useRequiredSurface(id, state)` while mounted. Without a
// `<RequiredSurfaceRegistry>` above it the call is a no-op, so parts work in
// any tree. Nothing here blocks rendering: a gap is reported, never enforced.
//
// `FartherShoreProvider` mounts the registry. In a development build it also
// logs, once per distinct gap, which required surfaces the current page is
// missing or has opted out of. A production build logs nothing.
import { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore, } from "react";
import { evaluateRequiredSurfaces, } from "../flows/required-surfaces.js";
const EMPTY = Object.freeze({});
function merge(into, id, state) {
    if (into[id] !== "present")
        into[id] = state;
}
function createRegistry() {
    // One entry per mounted registration; `present` wins over `opted-out` when
    // the same surface is registered more than once.
    const entries = new Map();
    const facts = new Map();
    const listeners = new Set();
    let snapshot = EMPTY;
    let seen = EMPTY;
    let currentFacts = null;
    function rebuild() {
        const next = {};
        for (const { id, state } of entries.values())
            merge(next, id, state);
        snapshot = Object.freeze(next);
        const union = { ...seen };
        for (const [id, state] of Object.entries(next))
            merge(union, id, state);
        seen = Object.freeze(union);
        // The latest report wins.
        currentFacts = [...facts.values()].at(-1) ?? null;
        for (const listener of [...listeners])
            listener();
    }
    return {
        register(id, state) {
            const key = Symbol(id);
            entries.set(key, { id, state });
            rebuild();
            return () => {
                entries.delete(key);
                rebuild();
            };
        },
        reportFacts(next) {
            const key = Symbol("facts");
            facts.set(key, next);
            rebuild();
            return () => {
                facts.delete(key);
                rebuild();
            };
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        getSnapshot: () => snapshot,
        getSeen: () => seen,
        getFacts: () => currentFacts,
    };
}
const RegistryContext = createContext(null);
// The registries mounted right now, for the /test-utils report.
const mounted = new Set();
/** True only in a development build. Bundlers replace `process.env.NODE_ENV`;
 *  where nothing defines it, this is not a development build. */
function isDevelopmentBuild() {
    try {
        return process.env.NODE_ENV === "development";
    }
    catch {
        return false;
    }
}
const warned = new Set();
/** The development warning for one report, or `null` when there is no gap. */
export function formatRequiredSurfaceWarning(report) {
    if (report.missing.length === 0 && report.optedOut.length === 0)
        return null;
    const lines = ["[farthershore] Required surfaces on this page:"];
    if (report.missing.length > 0)
        lines.push(`  missing: ${report.missing.join(", ")}`);
    if (report.optedOut.length > 0)
        lines.push(`  shown elsewhere (opted out): ${report.optedOut.join(", ")}`);
    lines.push("  Mount the matching parts (Legal.*, Account.*) or the default components; production renders normally.");
    return lines.join("\n");
}
/** Log a page's gaps once per distinct report. Never throws. */
function warnOnce(registry) {
    try {
        const facts = registry.getFacts();
        const report = evaluateRequiredSurfaces(registry.getSnapshot(), {
            scope: "page",
            signedIn: facts?.signedIn,
            hasSubscription: facts?.hasSubscription,
        });
        const message = formatRequiredSurfaceWarning(report);
        if (message === null || warned.has(message))
            return;
        warned.add(message);
        console.warn(message);
    }
    catch {
        /* A report is advice; it never breaks the page. */
    }
}
/** How long a page must be stable before its gaps are reported, so a page
 *  that is still mounting its parts is not reported half-built. */
export const REQUIRED_SURFACE_WARNING_DELAY_MS = 1000;
function DevelopmentWarnings({ registry }) {
    useEffect(() => {
        let timer;
        const schedule = () => {
            if (timer !== undefined)
                clearTimeout(timer);
            timer = setTimeout(() => warnOnce(registry), REQUIRED_SURFACE_WARNING_DELAY_MS);
        };
        const unsubscribe = registry.subscribe(schedule);
        schedule();
        return () => {
            unsubscribe();
            if (timer !== undefined)
                clearTimeout(timer);
        };
    }, [registry]);
    return null;
}
/** Collects the required surfaces mounted beneath it. `FartherShoreProvider`
 *  already mounts one; a nested registry is ignored. */
export function RequiredSurfaceRegistry({ children, warn = true, }) {
    const outer = useContext(RegistryContext);
    const ref = useRef(null);
    ref.current ??= createRegistry();
    const registry = ref.current;
    useEffect(() => {
        if (outer)
            return;
        mounted.add(registry);
        return () => {
            mounted.delete(registry);
        };
    }, [outer, registry]);
    // One registry per tree: a nested one would hide surfaces from the outer.
    if (outer)
        return _jsx(_Fragment, { children: children });
    return (_jsxs(RegistryContext.Provider, { value: registry, children: [warn && isDevelopmentBuild() ? (_jsx(DevelopmentWarnings, { registry: registry })) : null, children] }));
}
/** Declare that a required surface is mounted (or explicitly opted out).
 *  Pass `null` as the state to register nothing. */
export function useRequiredSurface(id, state = "present") {
    const registry = useContext(RegistryContext);
    useEffect(() => {
        if (!registry || state === null)
            return;
        return registry.register(id, state);
    }, [registry, id, state]);
}
/** Report what applies to the viewer while mounted. Pass `null` while it is
 *  not known yet. */
export function useRequiredSurfaceFacts(facts) {
    const registry = useContext(RegistryContext);
    const signedIn = facts?.signedIn;
    const hasSubscription = facts?.hasSubscription;
    useEffect(() => {
        if (!registry || signedIn === undefined || hasSubscription === undefined)
            return;
        return registry.reportFacts({ signedIn, hasSubscription });
    }, [registry, signedIn, hasSubscription]);
}
function OptOutOne({ id }) {
    useRequiredSurface(id, "opted-out");
    return null;
}
/**
 * Say that you show a required surface your own way, so the development
 * report lists it as opted out instead of missing. Renders nothing.
 *
 * @category Docs
 * @example A footer that links the cookie notice from a custom menu
 * ```tsx
 * import { RequiredSurfaceOptOut } from "@farthershore/farthershore-js/react";
 *
 * export function CustomFooter() {
 *   return <RequiredSurfaceOptOut surfaces={["cookie-notice-link"]} />;
 * }
 * ```
 */
export function RequiredSurfaceOptOut({ surfaces, }) {
    return (_jsx(_Fragment, { children: [...new Set(surfaces)].map((id) => (_jsx(OptOutOne, { id: id }, id))) }));
}
const noopSubscribe = () => () => { };
const empty = () => EMPTY;
/** The surfaces currently registered under the nearest registry. */
export function useRequiredSurfaces() {
    const registry = useContext(RegistryContext);
    const subscribe = useMemo(() => (registry ? registry.subscribe : noopSubscribe), [registry]);
    return useSyncExternalStore(subscribe, registry ? registry.getSnapshot : empty, empty);
}
/**
 * Which required surfaces are missing or opted out, on this page and across
 * everything rendered so far. Whether the account entries apply comes from
 * the signed-in customer when the managed root knows it; pass `context` to
 * decide it yourself.
 *
 * @param context - Overrides for what applies, and extra expected surfaces.
 * @category Docs
 */
export function useRequiredSurfaceReport(context = {}) {
    const registry = useContext(RegistryContext);
    const subscribe = useMemo(() => (registry ? registry.subscribe : noopSubscribe), [registry]);
    const current = useSyncExternalStore(subscribe, registry ? registry.getSnapshot : empty, empty);
    const seen = useSyncExternalStore(subscribe, registry ? registry.getSeen : empty, empty);
    const facts = useSyncExternalStore(subscribe, registry ? registry.getFacts : () => null, () => null);
    const { signedIn, hasSubscription, expected } = context;
    return useMemo(() => {
        const applied = {
            signedIn: signedIn ?? facts?.signedIn,
            hasSubscription: hasSubscription ?? facts?.hasSubscription,
            expected,
        };
        return {
            page: evaluateRequiredSurfaces(current, { ...applied, scope: "page" }),
            site: evaluateRequiredSurfaces(seen, { ...applied, scope: "site" }),
        };
    }, [current, seen, facts, signedIn, hasSubscription, expected]);
}
/** @internal For /test-utils: every surface seen by the registries mounted
 *  now, and the latest facts any of them was told. */
export function _readMountedRequiredSurfaces() {
    const seen = {};
    const current = {};
    let facts = null;
    for (const registry of mounted) {
        for (const [id, state] of Object.entries(registry.getSeen()))
            merge(seen, id, state);
        for (const [id, state] of Object.entries(registry.getSnapshot()))
            merge(current, id, state);
        facts = registry.getFacts() ?? facts;
    }
    return { seen, current, facts };
}
/** @internal Forget which warnings were already logged (tests). */
export function _resetRequiredSurfaceWarnings() {
    warned.clear();
}
