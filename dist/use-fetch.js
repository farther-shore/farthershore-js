"use client";
import { useFartherShore } from "./react/provider.js";
import { useAsync } from "./react/use-async.js";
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
export function useFetch(integrationId, path, opts, select = (res) => res.json()) {
    const fs = useFartherShore();
    return useAsync((signal) => fs
        .integration(integrationId)
        .fetch(path, { ...opts, signal })
        .then((res) => select(res)), 
    // The dep array keys the reactive re-run on the meaningful request identity —
    // url + the envelope inputs. `select` is intentionally omitted (a fresh
    // closure each render must not force a refetch); the resource hooks omit
    // their mutations for the same reason.
    [
        fs,
        integrationId,
        path,
        opts.method,
        serializeBody(opts.headers),
        serializeBody(opts.query),
        serializeBody(opts.body),
    ], [
        "fsFetch",
        fs.context.businessId,
        integrationId,
        path,
        opts.method ?? null,
    ]);
}
/** Stable dep key for the optional body — JSON when serializable, else a marker
 *  (so a non-serializable body still keys deterministically without throwing). */
function serializeBody(body) {
    if (body === undefined)
        return undefined;
    try {
        return JSON.stringify(body);
    }
    catch {
        return "[unserializable]";
    }
}
