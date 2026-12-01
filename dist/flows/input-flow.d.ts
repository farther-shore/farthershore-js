import { type ActionDescriptor, type ActionResult, type ActionsOf } from "./kit/index.js";
/** A flow fed by its host. Same store surface as every flow, with `setInput`
 *  in place of `setAccess`. */
export interface InputFlow<Snapshot, Input, Actions extends Record<string, ActionDescriptor>> {
    /** The current immutable snapshot (same reference until it changes). */
    getSnapshot(): Snapshot;
    /** Listen for changes. Returns the unsubscribe function. */
    subscribe(listener: () => void): () => void;
    /** True while at least one subscriber is attached. */
    hasSubscribers(): boolean;
    /** Push what the flow reads from its host. Omitted fields keep their
     *  current value. */
    setInput(input: Partial<Input>): void;
    /** End the flow: clear its state, stop its timers, drop subscribers. */
    dispose(): void;
    readonly actions: ActionsOf<Actions>;
}
/** What `createInputFlow` hands a feature's own code: the store surface plus
 *  the private state, the current input, and `update` to change the state. */
export interface InputFlowCore<State, Input, Snapshot> {
    getSnapshot(): Snapshot;
    subscribe(listener: () => void): () => void;
    hasSubscribers(): boolean;
    setInput(input: Partial<Input>): void;
    dispose(): void;
    state(): State;
    input(): Input;
    disposed(): boolean;
    /** Merge a patch into the private state and publish. Ignored once disposed. */
    update(patch: Partial<State> | ((state: State) => Partial<State>)): void;
    /** Start one run of an action that awaits. `live()` turns false once the
     *  flow is disposed, its `scope` moved, a later operation started, or
     *  `requires` (the host-supplied permission the action runs under, read
     *  from the input) returned false at any point since, even if it is true
     *  again: check it after every await, before navigating, calling the
     *  platform again or showing the result. `drop(release)` ends a run that
     *  is no longer live; `release` is applied only if the state still belongs
     *  to this run (not after a scope change or under a later operation). */
    operation(options?: {
        requires?: (input: Input) => boolean;
    }): {
        live(): boolean;
        drop(release?: Partial<State>): ActionResult;
    };
}
export declare function createInputFlow<State, Input, Snapshot>(options: {
    initial: () => State;
    input: Input;
    /** Private state + input → public snapshot. Pure; builds fresh objects. */
    derive: (state: State, input: Input, disposed: boolean) => Snapshot;
    /** Adjust the private state when the input changes (e.g. restart a wizard
     *  when its documents changed). Returns a patch, or nothing. */
    onInput?: (state: State, next: Input, previous: Input) => Partial<State> | void;
    /** Called after every input, state or subscription change, and on dispose:
     *  start or stop whatever the flow runs in the background. */
    sync?: (core: InputFlowCore<State, Input, Snapshot>) => void;
    /** What the flow currently acts on (the client's organization, the
     *  organization in the input). An operation started under one value is no
     *  longer live under another. */
    scope?: (input: Input) => unknown;
}): InputFlowCore<State, Input, Snapshot>;
