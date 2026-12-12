# Product objects and counted resources

Canonical URL: https://docs.farthershore.com/frontend/hooks-resources

> Use declared resources and custom product routes without losing scope or state.

Lead your UI with the product object: a document, campaign, job or report. The resource hooks from `/react` support declared counted resources; richer backend-owned workflows can call `fs.route` through a custom scoped read.

| Hook                                                                    | Inputs and result                                                                                                                                                |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`useResourcesList<T>(name)`](https://docs.farthershore.com/sdks/farthershore-js/use-resources-list.md) | `ResourcesListResult<T>`: async `ResourceRecord<T>[]` plus `create(payload)`, `update(id,payload)`, `remove(id)`.                                                |
| [`useResource<T>(name,id)`](https://docs.farthershore.com/sdks/farthershore-js/use-resource.md)         | `AsyncResult<ResourceRecord<T> \| null>`; a typed 404 becomes null.                                                                                              |
| [`useResourceUsage(name)`](https://docs.farthershore.com/sdks/farthershore-js/use-resource-usage.md)    | `AsyncResult<ResourceUsage>`: authoritative `{ count, cap }`, including backend-managed resources. Signed-out/no-subscription returns `{ count: 0, cap: null }`. |
| [`useResourceCap(name)`](https://docs.farthershore.com/sdks/farthershore-js/use-resource-cap.md)        | `number \| null`; catalog-derived cap for a dimension, null when unknown/unlimited.                                                                              |

```tsx check
import { useResource } from "@farthershore/farthershore-js/react";

export function DocumentDetail({ id }: { id: string }) {
  const document = useResource<{ title: string }>("documents", id);
  if (document.isLoading) return <p aria-busy="true">Loading document…</p>;
  if (document.error) return <p role="alert">Document unavailable.</p>;
  if (document.data === null) return <p>Document not found.</p>;
  return <h1>{document.data.payload.title}</h1>;
}
```

`T` describes your declared payload; it is not runtime validation of arbitrary API data. Update replaces the payload. Use your actual schema, not an invented `{ name }` wrapper. `ResourcesPanel` is a managed alternative and requires `resourceName`; `makePayload` must satisfy that schema.

## Mutation and scope boundaries

List create/update apply the authoritative returned record to a local customization after success; delete hides its id after success. A failed mutation leaves the list unchanged. This is not a speculative success before the server answers. A later read reconciles customizations with server rows. Keep a visible mutation error and pending state separate from initial list loading.

Do not allow an in-flight mutation from organization A to populate a screen now showing B. Bind the mounted editor to a scope key, hold switching while a write is unresolved, and discard results when the initiating scope changed. The current local customization reset alone is not proof against a delayed mutation response. Verify that interleaving in your UI.

`useResourceCap` looks up the current billing plan key in the latest catalog, so it can differ from a grandfathered subscriber's pinned entitlement. Use `useResourceUsage` or `useResourceLimitUsage` for the authoritative current count/cap. A counted inventory cap is not a pricing rule.

For backend object reads, use [`useReadScope` and `useAsync`](./hooks-scope-cache.md) with all scope/argument dependencies. For third-party named integrations use `useFetch` with its documented scope limitations. Neither surface replaces backend tenancy filtering or authoritative permission checks.

## Complete headless and Tailwind variants

Prerequisites: a declared `documents` resource whose payload contains `title`, and an actual granted `documents:read` requirement in your product permission model. Substitute your real resource/requirement together. `ResourcesPanel resourceName="documents"` is the managed alternative. This list is read-only; retain the mutation and scope rules above when adding create/update/remove. Test missing permission, empty inventory, failed read and organization change.

The complete module exports two alternatives. Mount one: `HeadlessDocumentInventory` uses plain semantic HTML; `TailwindDocumentInventory` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useResourcesList } from "@farthershore/farthershore-js/react";
import { usePermissionGate } from "@farthershore/farthershore-js/components";

function DocumentRows() {
  const documents = useResourcesList<{ title: string }>("documents");
  if (documents.isLoading) return <p aria-busy="true">Loading documents…</p>;
  if (documents.error)
    return (
      <>
        <p role="alert">Documents unavailable.</p>
        <button onClick={() => void documents.refetch()}>
          Retry documents
        </button>
      </>
    );
  if (!documents.data) return <p>Documents unavailable.</p>;
  return documents.data.length ? (
    <ul>
      {documents.data.map((document) => (
        <li key={document.id}>{document.payload.title}</li>
      ))}
    </ul>
  ) : (
    <p>No documents returned.</p>
  );
}
function DocumentInventoryView({ className }: { className?: string }) {
  const gate = usePermissionGate("documents:read");
  return (
    <section className={className} aria-label="Documents">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <DocumentRows />
      ) : (
        <p>Ask your administrator for document access.</p>
      )}
    </section>
  );
}

export function HeadlessDocumentInventory() {
  return <DocumentInventoryView />;
}
export function TailwindDocumentInventory() {
  return (
    <DocumentInventoryView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
