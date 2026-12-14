# Scope, cache and custom reads

Canonical URL: https://docs.farthershore.com/frontend/hooks-scope-cache

> Refresh reads and isolate cached data when a customer switches organizations.

Every organization-scoped custom read must use `useReadScope()` from `/react`. It returns `{ fs, businessId, organizationId }`; the organization id is reactive. A stable client reference alone cannot trigger a read when the customer switches workspace.

| Hook                                                                                         | Contract                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`useOrganization()`](https://docs.farthershore.com/sdks/farthershore-js/use-organization.md)                                | Organization context: contexts, selected organization, loading/error and `setOrganization(id: string \| null): void` selection. The provider mounts it automatically. See exact member names in the [reference](https://docs.farthershore.com/generated/frontend-sdk/react.md). |
| [`useSubscriptionContexts(strict = false)`](https://docs.farthershore.com/sdks/farthershore-js/use-subscription-contexts.md) | `AsyncResult<SubscriptionContextsResult>`; reads the available subscription/workspace contexts. `strict: true` preserves a failed read as an error; default false returns an empty context result on failure.                                   |
| [`useReadScope()`](https://docs.farthershore.com/sdks/farthershore-js/use-read-scope.md)                                     | `{ fs, businessId, organizationId }`; business id can be null before resolution.                                                                                                                                                                |
| [`useAsync<T>(fn, deps, queryKey)`](https://docs.farthershore.com/sdks/farthershore-js/use-async.md)                         | `fn: (signal: AbortSignal) => Promise<T>`; explicit reactive dependencies and public query identity. Returns `AsyncResult<T>`.                                                                                                                  |
| [`useFetch<T>(integrationId, path, opts, select?)`](https://docs.farthershore.com/sdks/farthershore-js/use-fetch.md)         | Named-integration fetch parsed as JSON by default; `opts` is required and excludes signal; optional `select(Response)` parses another format. Returns `AsyncResult<T>`.                                                                         |

```tsx check
import { useAsync, useReadScope } from "@farthershore/farthershore-js/react";

export function useDocument(id: string) {
  const { fs, businessId, organizationId } = useReadScope();
  return useAsync(
    (signal) =>
      fs.resources<{ title: string }>("documents").get(id, { signal }),
    [fs, businessId, organizationId, id],
    ["document", businessId, organizationId, id],
  );
}
```

Include every meaningful filter, range, id and scope in dependencies and query keys. `useAsync` masks data synchronously when dependencies change and ignores stale read completions. It aborts its caller signal on cleanup/refetch, but shared cached reads deliberately own their own network lifecycle. Do not promise every request will be network-aborted.

## Cache lifetime and invalidation

The browser client has a per-client 15-second read cache keyed by request identity and organization; concurrent reads can join one in-flight request. Failures are evicted. Ordinary mutations clear relevant cache and refresh their initiating hook, but do not wake every unrelated mounted reader. Auth and entitlement changes notify subscribers. Most mutation promises resolve before their hook's new read commits; usage-limit writes and legal acceptance await their refetch, while resource-list mutations apply returned records locally.

Organization selection persists, including an explicit null selection. `useMe({ organizationId })` and audit filters support request-local overrides: `undefined` follows the selected organization; `null` omits the organization header for the account-default subscription. Pair such a data override with `RequestScopedFsAuth organizationId={...}`. That auth wrapper does not rewrite all descendant data requests.

## External cache integration

`fsQueryOptions(fs)` returns structural `{ queryKey, queryFn }` builders for keys, usage snapshot, billing subscription, plans, me, business, resource list and resource item. It installs no TanStack/SWR dependency, polling, stale time or invalidation subscription. Rebuild options when the reactive read scope changes and explicitly bridge `fs.onCacheInvalidated` to your cache. Cancel or discard obsolete in-flight work and clear protected rows on sign-out or scope change. The SDK adapter alone is not a cross-organization race guarantee.

`createFsFetcher(fs)` returns `(integrationId, path, opts?) => Promise<Response>`, not a direct-URL JSON fetcher. For SWR, supply a scoped key and a wrapper which unpacks it and parses the response. Do not copy the response into a global unscoped cache.

## Named integrations

```tsx check
import { useFetch } from "@farthershore/farthershore-js/react";

export function Forecast() {
  const forecast = useFetch<{ summary: string }>("weather", "/v1/forecast", {
    method: "GET",
  });
  if (forecast.isLoading) return <p aria-busy="true">Loading forecast…</p>;
  if (forecast.error) return <p role="alert">Forecast unavailable.</p>;
  return <p>{forecast.data?.summary}</p>;
}
```

`useFetch` calls `fs.integration(id).fetch`, never an arbitrary upstream URL. The integration must be declared and its secret configured outside browser code. It reacts to integration/path/method and serialized headers/query/body; its current key omits organization and some options, and its dependencies do not subscribe to organization selection. For organization-sensitive integration data, use an explicit `useReadScope` + `useAsync` wrapper with the full identity and appropriate request-scoped behavior, or remount under a scope key. Do not use a mounting read hook to replay an unsafe-to-repeat write.

React effects do not run during SSR. Bootstrap configuration is read lazily, but each server request still needs an isolated client and cache; never share subscriber credentials across requests. Start interactive managed auth in the browser and keep initial pending output consistent.

`useSubscriptionContexts()` defaults to nonstrict failure handling: a failed workspace read becomes `{ contexts: [], defaultOrganizationId: "", selectedOrganizationId: null }`, so its successful empty shape does not prove absence of memberships. Use `useSubscriptionContexts(true)` when custom navigation or onboarding must distinguish failure from no workspaces. Strictness changes local error propagation, not the HTTP request body or server permissions. A null successful response still maps to that empty shape. This hook reads contexts on client/strict changes; it does not subscribe to selected-organization changes. The managed organization provider already uses the strict path.

## Build a custom workspace selector

`useOrganization()` returns `organizationId`, `organizationSelection`, `organizations`, `loading`, `error`, `setOrganization`, and `refetchOrganizations(): Promise<void>`. `organizations` contains this product's subscription contexts, not a general directory of every organization the identity can administer. Wait for loading and distinguish a failed membership read from a legitimate empty list.

`organizationSelection === undefined` means automatic selection; `null` explicitly selects the account-default subscription, while a string requests one workspace. Both automatic unresolved state and explicit default can have `organizationId === null`, so do not infer the customer's selection intent from that id alone. Selection persists across reloads; an unavailable saved workspace is reconciled against current contexts. `setOrganization` returns void, not a completed read or authorization result. Mount the selector below the managed root, and keep private content pending until its new data and permission projection settle.

Outside an organization provider, the hook returns an empty nonloading fallback and selection is a no-op. That fallback does not prove a signed-in customer has no workspaces. The normal client provider already supplies this context; avoid nesting another organization provider.

## Await a custom read without inventing mutation success

`useAsync` can run without a client provider for an independent read; provider-backed cache invalidation is then unavailable. Its query key is returned for external tools, not used as an internal cache or automatic dependency list. Changing only a key does not refetch: include actual request inputs in `deps`.

On a same-scope refetch, prior data can remain while `isLoading` is true; a failed completed read clears data and sets `error`. On a dependency change, prior-scope data is masked immediately. `refetch()` resolves after a later read commits either data or error, and never rejects; it returns no new payload. Existing local variables captured by an async event handler still belong to that render, so render the hook's new state instead of interpreting an old `result.error` immediately after `await result.refetch()`. Final unmount also releases pending refetch promises, and calling refetch after unmount is a resolved no-op. Resolution alone is not proof a still-mounted screen received successful authoritative data.

## Complete headless and Tailwind variants

Mount below the managed root; `OrgSwitcher` is the managed counterpart. Only selectable values from the returned contexts are offered, with an explicit default option. This selector has no write-pending context: the host must withhold it while a workspace write is unresolved. Test a membership-read failure, a saved workspace no longer available and explicit default selection.

The complete module exports two alternatives. Mount one: `HeadlessWorkspaceSelector` uses plain semantic HTML; `TailwindWorkspaceSelector` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useOrganization } from "@farthershore/farthershore-js/react";

function WorkspaceSelectorView({ className }: { className?: string }) {
  const scope = useOrganization();
  return (
    <section className={className} aria-label="Workspace selection">
      {scope.loading ? (
        <p aria-busy="true">Loading workspaces…</p>
      ) : scope.error ? (
        <>
          <p role="alert">Workspaces unavailable.</p>
          <button onClick={() => void scope.refetchOrganizations()}>
            Retry workspaces
          </button>
        </>
      ) : (
        <label>
          Workspace{" "}
          <select
            value={scope.organizationId ?? ""}
            onChange={(event) =>
              scope.setOrganization(event.target.value || null)
            }
          >
            <option value="">Default subscription</option>
            {scope.organizations.map((organization) => (
              <option
                key={organization.organizationId}
                value={organization.organizationId}
              >
                {organization.name ?? "Unnamed workspace"}
              </option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}

export function HeadlessWorkspaceSelector() {
  return <WorkspaceSelectorView />;
}
export function TailwindWorkspaceSelector() {
  return (
    <WorkspaceSelectorView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
