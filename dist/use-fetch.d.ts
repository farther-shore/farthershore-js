import type { FsFetchOptions } from "./fetch.js";
import { type AsyncResult } from "./react/use-async.js";
/** The resolved secure-fetch hook state — the ecosystem resource-hook shape. */
export type UseFetchResult<T> = AsyncResult<T>;
/**
 * Fetch through a named integration, reactively. Re-runs when the
 * integration id, path, or meaningful options change. The common case is one
 * line:
 *
 *   const { data, isLoading } = useFetch("weather", "/v1/forecast", {});
 *
 * `select` maps the raw `Response` to `T` (default: `res.json()`). Pass a custom
 * `select` for non-JSON upstreams (`(res) => res.text()`).
 */
export declare function useFetch<T = unknown>(integrationId: string, path: string, opts: Omit<FsFetchOptions, "signal">, select?: (res: Response) => Promise<T>): UseFetchResult<T>;
