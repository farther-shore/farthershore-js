// The flow store: one immutable snapshot, change notification, and stable
// identity when nothing changed — the three things `useSyncExternalStore`
// needs. Framework-free.
function isPlain(value) {
    if (value === null || typeof value !== "object")
        return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}
/**
 * Structural sharing: returns `prev` wherever `next` is deeply equal to it, so
 * an unchanged subtree keeps its reference. Every new plain object and array
 * that is kept is frozen. Class instances and functions compare by reference.
 */
export function shareStructure(prev, next) {
    if (Object.is(prev, next))
        return next;
    if (Array.isArray(next)) {
        const previous = Array.isArray(prev) ? prev : null;
        let same = previous !== null && previous.length === next.length;
        const out = next.map((item, index) => {
            const shared = shareStructure(previous?.[index], item);
            if (same && !Object.is(shared, previous?.[index]))
                same = false;
            return shared;
        });
        return (same ? previous : Object.freeze(out));
    }
    if (isPlain(next)) {
        const previous = isPlain(prev) ? prev : null;
        const keys = Object.keys(next);
        let same = previous !== null && Object.keys(previous).length === keys.length;
        const out = {};
        for (const key of keys) {
            const shared = shareStructure(previous?.[key], next[key]);
            out[key] = shared;
            if (same &&
                (!Object.hasOwn(previous, key) ||
                    !Object.is(shared, previous?.[key])))
                same = false;
        }
        return (same ? previous : Object.freeze(out));
    }
    return next;
}
/** Create a {@link FlowStore} holding `initial` (frozen). */
export function createStore(initial) {
    let snapshot = shareStructure(undefined, initial);
    const listeners = new Set();
    return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
            // Wrapped so the same function subscribed twice is two subscriptions.
            const entry = () => listener();
            listeners.add(entry);
            return () => {
                listeners.delete(entry);
            };
        },
        set(next) {
            const shared = shareStructure(snapshot, next);
            if (Object.is(shared, snapshot))
                return snapshot;
            snapshot = shared;
            for (const listener of [...listeners])
                listener();
            return snapshot;
        },
        hasSubscribers: () => listeners.size > 0,
        dispose() {
            listeners.clear();
        },
    };
}
