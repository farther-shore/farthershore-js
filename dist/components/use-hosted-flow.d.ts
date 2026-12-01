interface HostedFlow<S, I> {
    getSnapshot(): S;
    subscribe(listener: () => void): () => void;
    hasSubscribers(): boolean;
    setInput(input: Partial<I>): void;
    dispose(): void;
}
/**
 * The flow a hook works with, and its snapshot: `external` when the caller
 * passed one (the caller keeps it in step), otherwise one owned here —
 * created with `input` for the current `scope`, given each new `input`, and
 * replaced (the old one disposed) when `scope` changes.
 */
export declare function useHostedFlow<F extends HostedFlow<unknown, I>, I>(external: F | undefined, create: (input: I) => F, input: I, scope: readonly unknown[]): {
    flow: F;
    snapshot: ReturnType<F["getSnapshot"]>;
};
export {};
