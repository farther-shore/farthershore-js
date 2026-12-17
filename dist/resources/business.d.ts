import type { ReadOptions } from "../cache.js";
import type { Bootstrap, DeclaredResource, Business } from "../types.js";
export interface BusinessResource {
    /** The business this frontend is running for (resolved via bootstrap). */
    get(): Promise<Business>;
    /** The business's declared counted-resource catalog (W5.1) — name + label +
     *  scope + per-plan cap. The same list `bootstrap()` resolves. */
    resources(): Promise<DeclaredResource[]>;
}
export declare function createBusinessResource(ensureBootstrap: (options?: ReadOptions) => Promise<Bootstrap>): BusinessResource;
