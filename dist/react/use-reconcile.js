"use client";
// React wrapper over `reconcileAfterCheckout` (W8.4). Drop on a checkout-return
// page (e.g. the `successUrl` route): it kicks off the poll on mount, exposes
// `{ reconciling, settled, subscriber }`, and aborts on unmount. The host then
// routes / shows a "finishing up…" state while it settles.
import { useEffect, useRef, useState } from "react";
import { reconcileAfterCheckout, } from "../reconcile.js";
import { useFartherShore } from "./provider.js";
/**
 * Reconcile the subscriber lifecycle after returning from checkout.
 * Polls `me()` (cache-busted, backed off) until ACTIVE/TRIALING or a timeout.
 *
 * `enabled` (default true) lets a page mount the hook unconditionally but only
 * start the loop when it knows it just returned from checkout (e.g. a
 * `?checkout=success` query flag).
 */
export function useReconcileAfterCheckout(options) {
    const fs = useFartherShore();
    const enabled = options?.enabled ?? true;
    const [state, setState] = useState({
        reconciling: enabled,
        settled: false,
        finished: false,
        subscriber: null,
        error: null,
    });
    const [nonce, setNonce] = useState(0);
    // Keep the latest options without re-running the effect on every render (the
    // caller often passes an inline object).
    const optsRef = useRef(options);
    optsRef.current = options;
    useEffect(() => {
        if (!enabled) {
            setState((s) => ({ ...s, reconciling: false, finished: false }));
            return;
        }
        let active = true;
        const controller = new AbortController();
        setState({
            reconciling: true,
            settled: false,
            finished: false,
            subscriber: null,
            error: null,
        });
        reconcileAfterCheckout(fs, {
            ...optsRef.current,
            signal: controller.signal,
        })
            .then((result) => {
            if (!active)
                return;
            setState({
                reconciling: false,
                settled: result.settled,
                finished: true,
                subscriber: result.subscriber,
                error: null,
            });
        })
            .catch((e) => {
            if (!active)
                return;
            setState({
                reconciling: false,
                settled: false,
                finished: true,
                subscriber: null,
                error: e instanceof Error ? e : new Error(String(e)),
            });
        });
        return () => {
            active = false;
            controller.abort();
        };
    }, [fs, enabled, nonce]);
    return { ...state, retry: () => setNonce((n) => n + 1) };
}
