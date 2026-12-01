// A flow whose reads belong to its host. The legal and account flows sit on
// data the React layer already reads (the signed-in customer, the business,
// notification preferences), so instead of reading through a client behind a
// `FlowAccess` they take that data as an INPUT the host pushes with
// `setInput()`, and keep only what is theirs: the step, the pending action,
// the confirm status, errors.
//
// Feature-local adapter, not a second runtime: it is the kit's
// `createFlowRuntime` held permanently open (access is the host's business,
// already folded into the input), with the input stored beside the private
// state. Snapshot identity, update-after-dispose and the state reset on
// dispose all come from the kit. The one addition is `sync`, called after
// every change and every subscribe / unsubscribe, for a flow that starts or
// stops background work (the erasure flow's status poll).
import { createFlowRuntime, } from "./kit/index.js";
// The host decides who may use the feature and says so in the input; the
// runtime only needs to stay open.
const HOST_ACCESS = Object.freeze({
    hasPermission: () => false,
    readOnly: false,
    hasPlanAccess: true,
});
export function createInputFlow(options) {
    // The input outlives a dispose (the runtime re-runs `initial` then).
    let input = options.input;
    const runtime = createFlowRuntime({
        initial: () => ({ state: options.initial(), input }),
        access: HOST_ACCESS,
        derive: (held, view) => options.derive(held.state, held.input, view.disposed),
        load: () => { },
        scope: () => options.scope?.(input),
    });
    let syncing = false;
    const sync = () => {
        // `sync` may itself update the state; one pass at a time.
        if (syncing || !options.sync)
            return;
        syncing = true;
        try {
            options.sync(core);
        }
        finally {
            syncing = false;
        }
    };
    const core = {
        getSnapshot: runtime.getSnapshot,
        subscribe(listener) {
            const unsubscribe = runtime.subscribe(listener);
            sync();
            let done = false;
            return () => {
                if (done)
                    return;
                done = true;
                unsubscribe();
                sync();
            };
        },
        hasSubscribers: runtime.hasSubscribers,
        setInput(patch) {
            if (runtime.view().disposed)
                return;
            const previous = input;
            input = { ...input, ...patch };
            const state = runtime.state().state;
            const adjusted = options.onInput?.(state, input, previous);
            runtime.update({
                input,
                state: adjusted ? { ...state, ...adjusted } : state,
            });
            sync();
        },
        dispose() {
            if (runtime.view().disposed)
                return;
            runtime.dispose();
            sync();
        },
        state: () => runtime.state().state,
        input: () => input,
        disposed: () => runtime.view().disposed,
        operation(operationOptions) {
            const requires = operationOptions?.requires;
            const op = runtime.operation(requires ? { requires: () => requires(input) } : {});
            return {
                live: op.live,
                drop(release) {
                    // The runtime's ownership check; the patch is the feature's state.
                    const result = op.drop(release
                        ? { state: { ...runtime.state().state, ...release } }
                        : undefined);
                    sync();
                    return result;
                },
            };
        },
        update(patch) {
            if (runtime.view().disposed)
                return;
            runtime.update((held) => {
                const resolved = typeof patch === "function" ? patch(held.state) : patch;
                return { state: { ...held.state, ...resolved } };
            });
            sync();
        },
    };
    return core;
}
