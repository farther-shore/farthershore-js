import { type MockTeamOptions } from "../mock/team-roles.js";
import type { FartherShoreClient } from "../client.js";
/** Recursively-optional mirror of `T`. Plain nested objects stay deep-partial;
 *  functions and other leaves (arrays, primitives, class instances) are only
 *  ever REPLACED wholesale — see {@link deepMergeClient}. */
export type DeepPartial<T> = T extends (...args: infer A) => infer R ? (...args: A) => R : T extends readonly unknown[] ? T : T extends object ? {
    [K in keyof T]?: DeepPartial<T[K]>;
} : T;
/**
 * Deep-merges `override` onto `base`, the same way
 * {@link createMockFartherShoreClient} applies its overrides. Use it to build
 * your own layered mocks.
 *
 * Nested plain objects merge key by key, so overriding one method
 * (`{ keys: { list } }`) keeps every sibling method from `base`. Functions,
 * arrays, and other non-plain values replace the base value wholesale.
 *
 * @param base - The starting object. It is not mutated.
 * @param override - A deep-partial set of values to apply on top of `base`.
 * @returns A new object with `override` merged onto `base`.
 * @category Testing
 */
export declare function deepMergeClient<T>(base: T, override: DeepPartial<T>): T;
export interface MockFartherShoreClientOptions {
    /** Seeds an in-memory team (caller, members, invitations, roles) so team,
     *  role, and invitation calls on the mock behave consistently. */
    team?: MockTeamOptions;
}
export type { MockTeamOptions } from "../mock/team-roles.js";
/**
 * Builds a fully typed {@link FartherShoreClient} test double. Every read
 * returns empty data by default, so a component tree renders under
 * `<FartherShoreTestProvider>` with no overrides at all.
 *
 * `overrides` deep-merges onto the defaults: a nested object (a resource)
 * merges key by key, so overriding one method keeps every sibling method's
 * default, and a function value always replaces wholesale. A write you have
 * not overridden throws, so an unexpected mutation fails your test loudly.
 *
 * @param overrides - The parts of the client to replace, e.g.
 *   `{ keys: { list } }`.
 * @param options - Extra mock state, such as a seeded team.
 * @returns A complete `FartherShoreClient` you can pass to
 *   `FartherShoreTestProvider`.
 * @category Testing
 * @example
 * ```ts
 * import { createMockFartherShoreClient } from "@farthershore/farthershore-js/test-utils";
 *
 * const client = createMockFartherShoreClient({
 *   keys: { list: async () => [] },
 * });
 *
 * const keys = await client.keys.list(); // [] from the override
 * const usage = await client.usage.summary(); // default empty read
 * // In a component test, wrap the tree in FartherShoreTestProvider
 * // and pass it this client.
 * ```
 */
export declare function createMockFartherShoreClient(overrides?: DeepPartial<FartherShoreClient>, options?: MockFartherShoreClientOptions): FartherShoreClient;
