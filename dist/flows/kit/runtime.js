// The flow runtime: the lifecycle every flow shares, so a feature module only
// writes its state, its reads and its actions.
//
//  - Holds the flow's private state and derives the public snapshot from it.
//  - Resolves the access level and closes the flow (state reset, reads
//    aborted) the moment access is no longer `granted` or `readOnly`.
//  - Reads run only while the flow is OPEN and has a subscriber. The first
//    subscriber starts them; the last one leaving aborts them. State survives
//    a resubscribe (React StrictMode unsubscribes and resubscribes at once).
//  - A read that was superseded, aborted or outlived its activation is dropped.
//  - A mutating action runs under an OPERATION (`runtime.operation()`): it
//    stops being live the moment the flow closes or is disposed (even if the
//    flow has reopened since), the client moves to another scope, the viewer
//    loses what the action needs (write access, or its own permission), or a
//    later operation in the same lane starts. An action checks `live()` after
//    every await, before it writes state, calls the platform again, navigates
//    or shows a secret.
//  - The state belongs to the scope it was built under. When the client moves
//    to another scope (the customer switched organization) the state is reset
//    and the reads start again: a typed confirmation, a draft or a one-time
//    secret never carries over to the next organization.
import { FartherShoreAbortError } from "../../errors/index.js";
import { failed, FLOW_ERRORS } from "./actions.js";
import { allows, isOpenLevel, resolveAccessLevel, } from "./access.js";
import { createStore } from "./store.js";
/** The scope a client currently acts on, as one comparable value. */
export function clientScope(client) {
    if (!client)
        return null;
    return `${client.context?.identityVersion ?? 0}|${client.context?.businessId ?? ""}|${client.getOrganizationId?.() ?? ""}`;
}
export function createFlowRuntime(options) {
    let access = options.access;
    let state = options.initial();
    let disposed = false;
    let activation = null;
    const latest = new Map();
    // Counts closes: an operation belongs to the stretch of open access it
    // started in, and a reopened flow is a new stretch.
    let generation = 0;
    const lanes = new Map();
    // Whether the viewer has, right now, what a run needs.
    const permitted = (requires) => {
        if (typeof requires !== "function")
            return allows(access, requires);
        if (!allows(access, undefined))
            return false;
        try {
            return requires() === true;
        }
        catch {
            return false;
        }
    };
    // An action started while the viewer could run it must not go on once
    // they cannot (read-only, or that one permission was taken away).
    const endUnpermitted = () => {
        for (const run of lanes.values())
            if (!run.ended && !permitted(run.requires))
                run.ended = true;
    };
    const scope = () => options.scope?.();
    // The scope the current state was built under.
    let held = scope();
    const viewNow = () => {
        const level = resolveAccessLevel(access);
        return { access, level, open: isOpenLevel(level) && !disposed, disposed };
    };
    const store = createStore(options.derive(state, viewNow()));
    const publish = () => store.set(options.derive(state, viewNow()));
    const shouldBeActive = () => !disposed && store.hasSubscribers() && viewNow().open;
    function stopReads() {
        activation?.abort();
        activation = null;
        latest.clear();
    }
    // The client moved to another scope: what is held was asked, typed or shown
    // for the previous one. Start over, exactly as when access closes.
    function rescope() {
        if (disposed)
            return;
        const now = scope();
        if (Object.is(now, held))
            return;
        held = now;
        state = options.initial();
        generation += 1;
        lanes.clear();
        stopReads();
        publish();
        reconcile();
    }
    const view = () => {
        rescope();
        return viewNow();
    };
    function reconcile() {
        const want = shouldBeActive();
        if (want && !activation) {
            activation = new AbortController();
            options.load(runtime);
        }
        else if (!want && activation) {
            stopReads();
        }
    }
    const runtime = {
        getSnapshot() {
            rescope();
            return store.getSnapshot();
        },
        subscribe(listener) {
            if (disposed)
                return () => { };
            rescope();
            const unsubscribe = store.subscribe(listener);
            reconcile();
            let done = false;
            return () => {
                if (done)
                    return;
                done = true;
                unsubscribe();
                reconcile();
            };
        },
        hasSubscribers: store.hasSubscribers,
        setAccess(next) {
            if (disposed)
                return;
            rescope();
            const wasOpen = viewNow().open;
            access = next;
            const open = viewNow().open;
            // Closing wipes everything the previous level was allowed to hold.
            if (wasOpen && !open) {
                state = options.initial();
                generation += 1;
                lanes.clear();
            }
            if (!open)
                stopReads();
            endUnpermitted();
            publish();
            reconcile();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            generation += 1;
            lanes.clear();
            stopReads();
            state = options.initial();
            publish();
            store.dispose();
        },
        state: () => {
            rescope();
            return state;
        },
        view,
        update(patch) {
            if (disposed)
                return;
            rescope();
            const resolved = typeof patch === "function" ? patch(state) : patch;
            state = { ...state, ...resolved };
            // A permission that depends on the state (or on a host's input held
            // beside it) may have just been taken away.
            endUnpermitted();
            publish();
        },
        async read(key, fn, apply, fail) {
            rescope();
            const current = activation;
            if (!current)
                return;
            const token = {};
            latest.set(key, token);
            const live = () => (rescope(), activation === current) &&
                !current.signal.aborted &&
                latest.get(key) === token;
            try {
                const value = await fn(current.signal);
                if (live())
                    runtime.update(apply(value));
            }
            catch (error) {
                if (error instanceof FartherShoreAbortError)
                    return;
                if (live() && fail)
                    runtime.update(fail(error));
            }
        },
        isActive: () => activation !== null,
        operation(options = "") {
            rescope();
            const { lane = "", requires } = typeof options === "string" ? { lane: options } : options;
            const started = generation;
            const run = { requires, ended: !permitted(requires) };
            lanes.set(lane, run);
            // The state is still the one this run set its pending flag on.
            const holds = () => !disposed &&
                generation === started &&
                lanes.get(lane) === run &&
                viewNow().open;
            return {
                live() {
                    rescope();
                    if (!run.ended && !permitted(requires))
                        run.ended = true;
                    return holds() && !run.ended;
                },
                drop(release) {
                    rescope();
                    if (release && holds())
                        runtime.update(release);
                    return failed(FLOW_ERRORS.disposed);
                },
            };
        },
    };
    return runtime;
}
