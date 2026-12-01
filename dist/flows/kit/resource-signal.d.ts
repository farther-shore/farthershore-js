type Listener = () => void;
/** Listen for changes to `resource` on `client`. Returns the unsubscribe. */
export declare function onResourceChanged(client: object, resource: string, listener: Listener): () => void;
/** Tell every other reader of `resource` on `client` to refetch. `except` is
 *  the caller's own listener, which has already refreshed itself. One write
 *  that changes several resources names them all: a reader of more than one
 *  of them is told once. */
export declare function notifyResourceChanged(client: object, resource: string | readonly string[], except?: Listener): void;
export {};
