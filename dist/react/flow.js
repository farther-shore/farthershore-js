"use client";
// React bindings shared by every flow hook: subscribe to a flow, build its
// access input from the auth and gate contexts, own a flow for the current
// read scope, and hand it host options.
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, } from "react";
import { hasPortalAccess } from "../format/subscriber-lifecycle.js";
import { componentGateState, PassedGateContext, permissionActionAllowed, usePermissionReadOnly, } from "./gate-context.js";
import { useMe } from "./hooks.js";
import { useOptionalFsAuth } from "./mounted-context.js";
import { useReadScope } from "./scope.js";
/**
 * Subscribe to a flow and return its current snapshot. The component
 * re-renders when the snapshot changes.
 *
 * @param flow - Any flow (or store) with `getSnapshot` and `subscribe`.
 * @category Flows
 */
export function useFlow(flow) {
    return useSyncExternalStore(flow.subscribe, flow.getSnapshot, flow.getSnapshot);
}
/**
 * Build a flow's access input for the signed-in member: their permissions,
 * the surrounding read-only gate, the feature's own render gate and whether
 * the customer is on a plan. Fail-closed: nothing is granted while any of
 * that is still loading.
 *
 * @param componentId - The managed component id whose access policy governs
 *   the feature, e.g. `"api_keys_panel"`.
 * @category Flows
 */
export function useFlowAccess(componentId) {
    const auth = useOptionalFsAuth();
    const readOnly = usePermissionReadOnly();
    // A gate above already decided to show this feature (granted, or shown
    // disabled / read-only): the flow must not hide what the gate shows.
    const shown = useContext(PassedGateContext).has(componentId);
    const me = useMe();
    const subscriber = me.data?.subscriber;
    const meFailed = me.error != null;
    // A refetch keeps the previous answer on screen; only the first read waits.
    const meSettled = !(me.isLoading && me.data == null);
    return useMemo(() => {
        const gate = componentGateState(auth, componentId);
        return {
            hasPermission: (permission) => permissionActionAllowed(auth, permission),
            readOnly,
            hasPlanAccess: hasPortalAccess(subscriber),
            canView: (shown || gate.granted) && !meFailed,
            settled: (shown || gate.settled) && (meSettled || meFailed),
        };
    }, [auth, componentId, readOnly, shown, subscriber, meFailed, meSettled]);
}
// Access must reach the flow before paint, so a permission that was just lost
// never shows for a frame. (`useLayoutEffect` warns during server rendering on
// React 18; there is nothing to sync there.)
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/**
 * The flow a hook works with: `external` when the caller passed one, otherwise
 * a flow this hook owns — created for the current business and organization,
 * kept in step with `access`, and replaced (the old one disposed) when the
 * scope changes. A flow passed in is the caller's to keep in step and dispose.
 *
 * @param external - A flow supplied by the caller, or `undefined`.
 * @param create - The flow factory, e.g. `createApiKeysFlow`.
 * @param access - From {@link useFlowAccess}.
 * @category Flows
 */
export function useScopedFlow(external, create, access) {
    const { fs, businessId, organizationId } = useReadScope();
    const identity = fs?.context?.identityVersion;
    const owned = useMemo(() => external ? null : create({ fs, businessId, organizationId, access }), 
    // `access` seeds the new flow; later changes are pushed below.
    [external, create, fs, businessId, organizationId, identity]);
    useBeforePaint(() => {
        owned?.setAccess(access);
    }, [owned, access]);
    useEffect(() => {
        if (!owned)
            return;
        return () => {
            // React StrictMode runs this cleanup and immediately sets the effect up
            // again, re-subscribing in the same pass. A real unmount or a scope
            // change leaves the flow with no subscriber: only then is it disposed.
            queueMicrotask(() => {
                if (!owned.hasSubscribers())
                    owned.dispose();
            });
        };
    }, [owned]);
    return external ?? owned;
}
/**
 * {@link useScopedFlow} for a flow that also takes host options (`canManage`,
 * callbacks, an organization to read). The flow is created with the options of the render that made
 * it — so it never shows, even for a frame, more than the host allows — and
 * later options are pushed before paint. Callbacks are passed through a
 * stable wrapper, so a new function each render is not a change.
 */
export function useOptionedFlow(external, create, access, options) {
    const latest = useRef(options);
    latest.current = options;
    const stable = useMemo(() => {
        const wrapped = {};
        return (current) => {
            const out = {};
            for (const [key, value] of Object.entries(current)) {
                if (typeof value === "function") {
                    wrapped[key] ??= (...args) => latest.current[key]?.(...args);
                    out[key] = wrapped[key];
                }
                else
                    out[key] = value;
            }
            return out;
        };
    }, []);
    const factory = useCallback((scoped) => create({ ...scoped, ...stable(latest.current) }), [create, stable]);
    const flow = useScopedFlow(external, factory, access);
    // A callback's identity is not a change (it is read through the stable
    // wrapper); whether one is given is.
    const values = Object.entries(options)
        .map(([key, value]) => `${key}:${typeof value === "function" ? "fn" : String(value)}`)
        .join("|");
    // A flow passed in keeps the options its owner gave it: a `<X.Root
    // flow={…}>` must not reset `canManage` to its default.
    useBeforePaint(() => {
        if (!external)
            flow.setOptions(stable(latest.current));
    }, [external, flow, stable, values]);
    return flow;
}
