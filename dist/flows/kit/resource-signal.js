// "This resource changed" — a narrow notification between the readers of ONE
// resource on ONE client, so a mutation made through a flow refreshes the other
// flows and read hooks showing the same resource.
//
// Deliberately not `fs.invalidate()` / a read-cache wake. Waking every mounted
// reader on a resource write re-runs unrelated reads, and one of those can
// remount the subtree — which destroys state a customer still needs, such as a
// one-time secret on screen (see `bustReadCacheAndWake` in ../../cache.ts). The
// client's own mutation already clears the read cache, so a reader woken here
// refetches fresh data.
const channels = new WeakMap();
/** Listen for changes to `resource` on `client`. Returns the unsubscribe. */
export function onResourceChanged(client, resource, listener) {
    let byResource = channels.get(client);
    if (!byResource)
        channels.set(client, (byResource = new Map()));
    let listeners = byResource.get(resource);
    if (!listeners)
        byResource.set(resource, (listeners = new Set()));
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/** Tell every other reader of `resource` on `client` to refetch. `except` is
 *  the caller's own listener, which has already refreshed itself. One write
 *  that changes several resources names them all: a reader of more than one
 *  of them is told once. */
export function notifyResourceChanged(client, resource, except) {
    const byResource = channels.get(client);
    if (!byResource)
        return;
    const told = new Set();
    for (const name of typeof resource === "string" ? [resource] : resource)
        for (const listener of byResource.get(name) ?? [])
            told.add(listener);
    for (const listener of told) {
        if (listener !== except)
            listener();
    }
}
