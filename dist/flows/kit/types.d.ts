import type { FlowAccess, FlowAccessLevel } from "./access.js";
import type { ActionDescriptor, ActionsOf, FlowError } from "./actions.js";
/** The action in flight (or awaiting confirmation), and the item it is on. */
export interface FlowPending<Action extends string = string> {
    action: Action;
    id?: string;
}
/** The snapshot fields common to every flow. A flow adds its own fields
 *  beside these (for API keys: `revealed`, `createForm`). */
export interface FlowSnapshot<Status extends string, Data, Action extends string> {
    /** Where the flow is: one closed union per flow, never a set of booleans. */
    readonly status: Status;
    /** The feature's read data. Empty while access is `denied` or `noPlan`. */
    readonly data: Data;
    /** The primary read is in flight (first load or a refetch). */
    readonly loading: boolean;
    /** The primary read failed. */
    readonly error: FlowError | null;
    /** The action in flight. One at a time. */
    readonly pending: FlowPending<Action> | null;
    /** The action waiting for `confirm` / `cancel`. */
    readonly confirming: FlowPending<Action> | null;
    readonly errors: {
        /** The last action's failure, already in public words. */
        readonly action: FlowError | null;
        /** Per-field failures, keyed by input field name. */
        readonly fields: Readonly<Record<string, FlowError>>;
    };
    /** Per action: may the viewer run it. Fail-closed. */
    readonly can: Readonly<Record<Action, boolean>>;
    readonly access: FlowAccessLevel;
}
/** The scope a flow is bound to. A flow never changes scope: make a new one. */
export interface FlowScope {
    readonly businessId: string | null;
    readonly organizationId: string | null;
}
/** A flow: an external store plus its actions. */
export interface Flow<Snapshot, Actions extends Record<string, ActionDescriptor>> {
    /** The current immutable snapshot (same reference until it changes). */
    getSnapshot(): Snapshot;
    /** Listen for changes. The first subscriber starts the flow's reads; when
     *  the last one leaves they are aborted. */
    subscribe(listener: () => void): () => void;
    /** True while at least one subscriber is attached. */
    hasSubscribers(): boolean;
    /** Push a new access input (permissions, read-only, plan). */
    setAccess(access: FlowAccess): void;
    /** End the flow: abort reads, clear its state, drop subscribers. */
    dispose(): void;
    readonly actions: ActionsOf<Actions>;
    readonly scope: FlowScope;
}
/** The snapshot type of a flow. */
export type SnapshotOf<F> = F extends {
    getSnapshot(): infer S;
} ? S : never;
