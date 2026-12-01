"use client";
// The React side of a host-fed flow (src/flows/input-flow.ts): own one flow
// per scope, push the host's current input into it before paint, and dispose
// it when nothing subscribes any more. The input-flow counterpart of the
// kit's `useScopedFlow`; feature-local to the legal and account flows.
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useFlow } from "../react/flow.js";
// The input must reach the flow before paint, so a stale answer never shows
// for a frame. (`useLayoutEffect` warns during server rendering on React 18.)
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
/**
 * The flow a hook works with, and its snapshot: `external` when the caller
 * passed one (the caller keeps it in step), otherwise one owned here —
 * created with `input` for the current `scope`, given each new `input`, and
 * replaced (the old one disposed) when `scope` changes.
 */
export function useHostedFlow(external, create, input, scope) {
    const owned = useMemo(() => (external ? null : create(input)), 
    // `input` seeds the new flow; later changes are pushed below.
    [external, ...scope]);
    useBeforePaint(() => {
        owned?.setInput(input);
    }, [owned, input]);
    useEffect(() => {
        if (!owned)
            return;
        return () => {
            // StrictMode re-subscribes in the same pass; only a real unmount or a
            // scope change leaves the flow with no subscriber.
            queueMicrotask(() => {
                if (!owned.hasSubscribers())
                    owned.dispose();
            });
        };
    }, [owned]);
    const flow = external ?? owned;
    return {
        flow,
        snapshot: useFlow(flow),
    };
}
