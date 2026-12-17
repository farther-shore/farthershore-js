import { type ReadSignal } from "../flows/kit/resource-signal.js";
export interface AsyncState<T> {
    data: T | null;
    loading: boolean;
    error: Error | null;
}
/** The React-ecosystem-familiar result shape every data hook returns (the
 *  same vocabulary TanStack Query / SWR consumers already know). `isError`/
 *  `isSuccess` are DERIVED, never independently settable:
 *    - `isError`   = `error != null`
 *    - `isSuccess` = `!isLoading && error == null && data != null`
 *  `queryKey` is a stable per-hook identity array (resource name + the
 *  meaningful scope/args) — not consumed internally today, but a caller-facing
 *  handle for external cache/devtools integration. */
export interface AsyncResult<T> {
    data: T | null;
    error: Error | null;
    /** True while the read is in flight (initial load or a refetch). */
    isLoading: boolean;
    /** `error != null`. */
    isError: boolean;
    /** `!isLoading && error == null && data != null`. */
    isSuccess: boolean;
    /** Re-run the async function. AWAITABLE (W4): the returned promise resolves
     *  when a run STARTED AFTER this call has COMMITTED its result (fresh data
     *  or error visible on `.data`/`.error`) — the primitive mutation helpers
     *  use to hold "reconciling" state until the authoritative refetch lands.
     *  Generation-bound: a superseded/stale run's settlement can never release
     *  it; only the commit of a newer run does (settled from a commit-phase
     *  effect, so the awaited continuation always observes the new snapshot).
     *  It never rejects (a failed read surfaces on `.error`, not the waiter).
     *  Called after unmount it resolves immediately (documented no-op — there
     *  is no read to wait for). Fire-and-forget callers can ignore it. */
    refetch: () => Promise<void>;
    /** Stable identity for this read: `[resource, ...scope/args]`. */
    queryKey: readonly unknown[];
}
/** @internal Test seam for proving generations remain distinct beyond the
 * largest exactly representable number. BigInt avoids rollover entirely, so
 * live waiter generations never need to be reset or remapped. */
export declare function _nextAsyncGenerationForTest(current: bigint): bigint;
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
export declare function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[], queryKey: readonly unknown[]): AsyncResult<T>;
export declare function useResourceRead<T>(fn: (options: {
    signal: AbortSignal;
    fresh: boolean;
}) => Promise<T>, deps: readonly unknown[], queryKey: readonly unknown[], resource?: ReadSignal): {
    data: T | null;
    error: Error | null;
    isLoading: boolean;
    isError: boolean;
    isSuccess: boolean;
    refetch: (options?: {
        fresh: boolean;
    }) => Promise<void>;
    queryKey: readonly unknown[];
};
