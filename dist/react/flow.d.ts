import type { FartherShoreClient } from "../client.js";
import type { FlowAccess } from "../flows/kit/index.js";
/** The part of a flow React binds to. */
interface Subscribable<S> {
    getSnapshot(): S;
    subscribe(listener: () => void): () => void;
}
/**
 * Subscribe to a flow and return its current snapshot. The component
 * re-renders when the snapshot changes.
 *
 * @param flow - Any flow (or store) with `getSnapshot` and `subscribe`.
 * @category Flows
 */
export declare function useFlow<S>(flow: Subscribable<S>): S;
/**
 * Build a flow's access input for the signed-in member: their permissions,
 * the surrounding read-only gate, the feature's own render gate and whether
 * the customer is on a plan. Fail-closed: nothing is granted while any of
 * that is still loading.
 *
 * @param componentId - The managed component id whose access policy governs
 *   the feature, e.g. `"api_keys_panel"`.
 * @category Flows
 */
export declare function useFlowAccess(componentId: string): FlowAccess;
/** What a flow factory is given by {@link useScopedFlow}. */
export interface ScopedFlowOptions {
    fs: FartherShoreClient;
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
interface OwnedFlow {
    setAccess(access: FlowAccess): void;
    hasSubscribers(): boolean;
    dispose(): void;
}
/**
 * The flow a hook works with: `external` when the caller passed one, otherwise
 * a flow this hook owns — created for the current business and organization,
 * kept in step with `access`, and replaced (the old one disposed) when the
 * scope changes. A flow passed in is the caller's to keep in step and dispose.
 *
 * @param external - A flow supplied by the caller, or `undefined`.
 * @param create - The flow factory, e.g. `createApiKeysFlow`.
 * @param access - From {@link useFlowAccess}.
 * @category Flows
 */
export declare function useScopedFlow<F extends OwnedFlow>(external: F | undefined, create: (options: ScopedFlowOptions) => F, access: FlowAccess): F;
/** A flow that also takes host options. */
interface OptionedFlow<O> extends OwnedFlow {
    setOptions(options: O): void;
}
/**
 * {@link useScopedFlow} for a flow that also takes host options (`canManage`,
 * callbacks, an organization to read). The flow is created with the options of the render that made
 * it — so it never shows, even for a frame, more than the host allows — and
 * later options are pushed before paint. Callbacks are passed through a
 * stable wrapper, so a new function each render is not a change.
 */
export declare function useOptionedFlow<O extends object, F extends OptionedFlow<O>>(external: F | undefined, create: (options: ScopedFlowOptions & O) => F, access: FlowAccess, options: O): F;
export {};
