import { type ActionResult } from "./actions.js";
import { type FlowAccess, type FlowAccessLevel } from "./access.js";
/** What `derive` is given besides the state. */
export interface FlowView {
    access: FlowAccess;
    level: FlowAccessLevel;
    /** True at `granted` / `readOnly`. */
    open: boolean;
    disposed: boolean;
}
export interface FlowRuntimeOptions<State, Snapshot> {
    /** A fresh private state. Called at creation and whenever the flow closes,
     *  so nothing from a previous access level survives. */
    initial: () => State;
    access: FlowAccess;
    /** Private state → public snapshot. Must be pure; build fresh objects (the
     *  store shares unchanged structure and freezes what it keeps). */
    derive: (state: State, view: FlowView) => Snapshot;
    /** Start the flow's reads. Called each time the flow becomes active (open
     *  with a subscriber). Use `runtime.read` so stale results are dropped. */
    load: (runtime: FlowRuntime<State, Snapshot>) => void;
    /** What the flow's client currently acts on (`clientScope(fs)`). The
     *  state belongs to one value: under another it is reset (as when access
     *  closes), in-flight operations and reads end, and the reads start again.
     *  So nothing asked, typed or shown for one organization reaches the one
     *  the customer switched to. */
    scope?: () => unknown;
}
/** How one run of an action is guarded. */
export interface FlowOperationOptions {
    /** What the action shares its pending flag with (default: the whole flow):
     *  a later operation in the same lane ends this one. */
    lane?: string;
    /** What the action needs, exactly as in the flow's permission map: a
     *  permission key, a component id, or `"always"` for an action that changes
     *  nothing on the platform (a refresh). Omitted means write access. The
     *  operation ends the moment the viewer no longer has it, and stays ended
     *  if they get it back.
     *
     *  A function is for an action whose `can` is more than that map entry (a
     *  role's own gate, a permission the host supplies): the action needs
     *  write access AND the function to return true. It is asked on every
     *  access or state change and at `live()`; a throw counts as false. It
     *  must say what the viewer MAY do, never whether the flow is busy. */
    requires?: string | (() => boolean);
}
/** One run of a mutating action. See `FlowRuntime.operation`. */
export interface FlowOperation<State> {
    /** True while the action may take its next step: the flow has stayed open
     *  since the operation started (a close and reopen ends it), the client is
     *  still on the scope it started under, the viewer has kept what the action
     *  needs the whole time, and no later operation took its lane. Check after
     *  every await. */
    live(): boolean;
    /** End an operation that is no longer live. `release` (usually
     *  `{ pending: null }`) is applied only if the flow's state still belongs
     *  to this operation (the viewer lost what the action needs; the flow did
     *  not close and no later operation took the lane). Returns the `disposed`
     *  failure for the action to return. */
    drop(release?: Partial<State>): ActionResult;
}
/** The scope a client currently acts on, as one comparable value. */
export declare function clientScope(client: {
    getOrganizationId?: () => string | null;
    context?: {
        businessId?: string | null;
        identityVersion?: number;
    };
} | null | undefined): string | null;
export interface FlowRuntime<State, Snapshot> {
    getSnapshot(): Snapshot;
    subscribe(listener: () => void): () => void;
    hasSubscribers(): boolean;
    setAccess(access: FlowAccess): void;
    dispose(): void;
    /** The current private state. */
    state(): State;
    /** The current access input and its resolved level. */
    view(): FlowView;
    /** Merge a patch into the private state and publish the new snapshot.
     *  Ignored once disposed. */
    update(patch: Partial<State> | ((state: State) => Partial<State>)): void;
    /**
     * Run one read under the current activation. `apply` (or `fail`) is called
     * only if this activation is still the live one and no later read with the
     * same `key` has started; an abort is never an error. Resolves when the read
     * settled or was dropped. Does nothing while the flow is not active.
     */
    read<T>(key: string, fn: (signal: AbortSignal) => Promise<T>, apply: (value: T) => Partial<State>, fail?: (error: unknown) => Partial<State>): Promise<void>;
    /** True while reads may run: open, subscribed, not disposed. */
    isActive(): boolean;
    /**
     * Start one run of a mutating action. Call it before the first await and
     * check `live()` after each one. Pass the action's permission as
     * `requires` (`"always"` for one that only reads); a string is the lane.
     */
    operation(options?: string | FlowOperationOptions): FlowOperation<State>;
}
export declare function createFlowRuntime<State, Snapshot>(options: FlowRuntimeOptions<State, Snapshot>): FlowRuntime<State, Snapshot>;
