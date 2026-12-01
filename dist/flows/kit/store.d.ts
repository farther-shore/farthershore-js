/** A minimal external store. */
export interface FlowStore<S> {
    /** The current immutable snapshot. Same reference until something changes. */
    getSnapshot(): S;
    /** Listen for snapshot changes. Returns the unsubscribe function. */
    subscribe(listener: () => void): () => void;
    /** Replace the snapshot. Unchanged parts keep their previous reference; when
     *  nothing changed at all the snapshot keeps its identity and nobody is
     *  notified. Returns the snapshot now held. */
    set(next: S): S;
    /** True while at least one listener is subscribed. */
    hasSubscribers(): boolean;
    /** Drop every listener. Later `set` calls still update the snapshot. */
    dispose(): void;
}
/**
 * Structural sharing: returns `prev` wherever `next` is deeply equal to it, so
 * an unchanged subtree keeps its reference. Every new plain object and array
 * that is kept is frozen. Class instances and functions compare by reference.
 */
export declare function shareStructure<T>(prev: unknown, next: T): T;
/** Create a {@link FlowStore} holding `initial` (frozen). */
export declare function createStore<S>(initial: S): FlowStore<S>;
