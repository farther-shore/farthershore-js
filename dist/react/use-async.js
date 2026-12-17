"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onReadChanged, } from "../flows/kit/resource-signal.js";
import { FartherShoreAbortError } from "../errors/index.js";
import { useOptionalFartherShore } from "./client-context.js";
/** @internal Test seam for proving generations remain distinct beyond the
 * largest exactly representable number. BigInt avoids rollover entirely, so
 * live waiter generations never need to be reset or remapped. */
export function _nextAsyncGenerationForTest(current) {
    return current + 1n;
}
/** A small data-fetching primitive the hooks share: tracks {data, isLoading,
 *  error}, re-runs when `deps` change or `refetch()` is called, and ignores a
 *  resolution after unmount/dep-change (no setState-after-unmount). The `fn`
 *  receives an {@link AbortSignal} that fires on unmount/dep-change/refetch, so
 *  the stale in-flight read is cancelled rather than left to resolve.
 *
 *  `queryKey` is the stable per-hook identity array a caller passes through to
 *  the returned result (e.g. `["apiKeys", businessId, orgId]`) — `useAsync`
 *  does not derive it from `deps` (deps often carry non-serializable values
 *  like the client instance), so each hook builds its own. */
export function useAsync(fn, deps, queryKey) {
    return useResourceRead(({ signal }) => fn(signal), deps, queryKey);
}
export function useResourceRead(fn, deps, queryKey, resource) {
    const fs = useOptionalFartherShore();
    const fresh = useRef(false);
    const identity = fs?.context.identityVersion;
    const scope = [fs, identity, ...deps];
    const [state, setState] = useState({
        data: null,
        loading: true,
        error: null,
        scopeDeps: scope,
    });
    // BigInt keeps batched refetch invalidations distinct without rollover.
    const [refetchNonce, setRefetchNonce] = useState(0n);
    const fnRef = useRef(fn);
    // Update the callback only after a render commits. Mutating refs while
    // rendering leaks abandoned concurrent renders into the committed tree.
    useEffect(() => {
        fnRef.current = fn;
    });
    // W4 — GENERATION-BOUND refetch waiters.
    //
    // Every fetch-effect run gets a monotonically increasing generation
    // (`runGen`, incremented at run START). `refetch()` registers a waiter
    // stamped with the LATEST STARTED generation (`afterGen`): the waiter may
    // only be released by the COMMIT of a run with a HIGHER generation — i.e. a
    // run started AFTER the refetch call, which is by construction at least as
    // fresh as the read the caller asked for.
    //
    // Release happens from a COMMIT-PHASE effect keyed on `committedGen` (set in
    // the same batch as the run's setState), never inline after setState — so an
    // awaited `refetch()` continuation always observes the committed snapshot.
    // A superseded run (active === false) or an aborted run never advances
    // `committedGen`, so a stale settlement can never release ANY waiter.
    const runGen = useRef(0n);
    const [committedGen, setCommittedGen] = useState(0n);
    const refetchWaiters = useRef([]);
    // Mounted flag (StrictMode-safe: re-armed in the mount effect body). A
    // post-unmount refetch is a documented no-op that resolves immediately.
    const mounted = useRef(true);
    const pendingUnmount = useRef(null);
    useEffect(() => {
        const scopeDeps = scope;
        const current = () => active && identity === fs?.context.identityVersion;
        if (identity !== fs?.context.identityVersion)
            return;
        const gen = _nextAsyncGenerationForTest(runGen.current);
        runGen.current = gen;
        let active = true;
        const controller = new AbortController();
        setState((s) => ({
            data: sameDependencies(s.scopeDeps, scopeDeps) ? s.data : null,
            loading: true,
            error: null,
            scopeDeps,
        }));
        const options = { signal: controller.signal, fresh: fresh.current };
        fresh.current = false;
        fnRef
            .current(options)
            .then((data) => {
            if (current()) {
                // Batched with setCommittedGen: waiters release from the
                // commit-phase effect AFTER this snapshot is committed.
                setState({
                    data,
                    loading: false,
                    error: null,
                    scopeDeps,
                });
                setCommittedGen((g) => (g > gen ? g : gen));
            }
            // Inactive (superseded): NEVER release waiters — the replacement run
            // (or unmount) owns them.
        })
            .catch((e) => {
            // An abort is never a user-facing error — the read was cancelled by
            // unmount/dep-change/refetch, so leave state untouched (and keep the
            // waiters: the replacement run settles them).
            if (e instanceof FartherShoreAbortError)
                return;
            if (current()) {
                setState({
                    data: null,
                    loading: false,
                    error: e instanceof Error ? e : new Error(String(e)),
                    scopeDeps,
                });
                setCommittedGen((g) => (g > gen ? g : gen));
            }
        });
        return () => {
            active = false;
            controller.abort();
        };
    }, [...scope, refetchNonce]);
    // COMMIT-PHASE waiter release: runs after React has committed the snapshot
    // the generation produced. Only waiters whose registration PRECEDES the
    // committed run (afterGen < committedGen) release; the rest keep waiting
    // for their own (newer) run.
    useEffect(() => {
        if (committedGen === 0n)
            return;
        const kept = [];
        for (const waiter of refetchWaiters.current) {
            if (waiter.afterGen < committedGen)
                waiter.resolve();
            else
                kept.push(waiter);
        }
        refetchWaiters.current = kept;
    }, [committedGen]);
    // Mount lifecycle: re-arm the mounted flag (StrictMode remount) and, on
    // final unmount, release any still-pending waiters so an awaiting mutation
    // helper can settle (there is no authoritative read to wait for once the
    // hook is gone).
    useEffect(() => {
        // React StrictMode immediately follows its probe cleanup with another
        // setup. Cancelling the pending release here preserves live waiters; a
        // real unmount has no re-setup, so its queued release proceeds.
        pendingUnmount.current = null;
        mounted.current = true;
        return () => {
            mounted.current = false;
            const unmount = {};
            pendingUnmount.current = unmount;
            queueMicrotask(() => {
                if (pendingUnmount.current !== unmount || mounted.current)
                    return;
                const waiters = refetchWaiters.current;
                refetchWaiters.current = [];
                for (const waiter of waiters)
                    waiter.resolve();
            });
        };
    }, []);
    // Read-cache invalidation → refetch. A bust (auth change, org switch,
    // entitlement mutation) clears the cache so the NEXT read is fresh, but the
    // reads already on screen have resolved and nothing re-runs them; without
    // this every mounted surface keeps rendering pre-bust data until something
    // remounts it.
    //
    // Deliberately NOT routed through `refetch()`: this registers no waiter. The
    // waiter protocol exists so a caller can await its own refetch, and an
    // invalidation has no such caller — parking a waiter here would queue a
    // promise nobody holds. Bumping the nonce directly re-runs the effect on the
    // exact same path a `refetch()` takes, minus the bookkeeping.
    useEffect(() => {
        if (!fs)
            return;
        const wake = () => {
            if (mounted.current)
                setRefetchNonce(_nextAsyncGenerationForTest);
        };
        if (identity !== fs.context.identityVersion)
            wake();
        const unsubscribe = fs.readCache.subscribe(wake);
        const stop = resource && onReadChanged(fs.context, resource, wake);
        return () => {
            unsubscribe();
            stop?.();
        };
    }, [fs, identity, resource]);
    const refetch = useCallback((options) => {
        // Post-unmount: nothing will run (setNonce on an unmounted component is a
        // no-op) — resolve immediately rather than registering a waiter that can
        // never be released.
        if (!mounted.current)
            return Promise.resolve();
        fresh.current = options?.fresh ?? true;
        const promise = new Promise((resolve) => {
            refetchWaiters.current.push({ afterGen: runGen.current, resolve });
        });
        setRefetchNonce(_nextAsyncGenerationForTest);
        return promise;
    }, []);
    // A dependency change is a new authorization/data scope. Effects start
    // after render, so the stored state still belongs to the previous scope for
    // one render; mask it synchronously or a newly-selected organization can
    // momentarily receive UI authorized by the old organization's snapshot.
    const visibleState = sameDependencies(state.scopeDeps, scope)
        ? state
        : { data: null, loading: true, error: null };
    return useMemo(() => ({
        data: visibleState.data,
        error: visibleState.error,
        isLoading: visibleState.loading,
        isError: visibleState.error != null,
        isSuccess: !visibleState.loading &&
            visibleState.error == null &&
            visibleState.data != null,
        refetch,
        queryKey,
    }), [
        visibleState.data,
        visibleState.error,
        visibleState.loading,
        refetch,
        ...queryKey,
    ]);
}
function sameDependencies(left, right) {
    return (left.length === right.length &&
        left.every((value, index) => Object.is(value, right[index])));
}
