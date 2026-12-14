# Keys and service identities

Canonical URL: https://docs.farthershore.com/frontend/hooks-identities

> Display an API key secret once and check permissions separately for each service account action.

Both hooks are exported from `/react` and use the active read scope. Gate the surface and each write separately before mounting protected reads. The API checks authority again.

| Hook                                                                              | Read result                                                                                            | Actions                                                                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| [`useApiKeys()`](https://docs.farthershore.com/sdks/farthershore-js/use-api-keys.md)                              | `AsyncResult<ApiKey[]>` plus actions                                                                   | `create(input?)`, `rotate(keyId)`, `revoke(keyId)`                                                                  |
| [`useServiceAccounts({ enabled? }?)`](https://docs.farthershore.com/sdks/farthershore-js/use-service-accounts.md) | `AsyncResult<{ accounts: ServiceAccount[]; approvals: PendingServiceAccountApproval[] }>` plus actions | `create(input)`, `update(id, input)`, `rotate(id)`, `revoke(id)`, `approve(approvalId, input?)`, `deny(approvalId)` |

Personal-key creation accepts optional label, scopes, roleKeys, restrictedPermissions, `kind: "PERSONAL"`, and an admin-gated `memberId`. `memberId` is a membership id. A service account has its own governed lifecycle; do not emulate one with a generic key.

`useServiceAccounts` defaults enabled. Pass `enabled: false` until service-account permission resolution settles; disabled reads return empty accounts/approvals without requesting protected data. Treat that disabled empty result as pending/denied presentation, not proof no service accounts exist.

## One-time secrets

Create and rotate results can contain a one-time secret. Reveal it in transient component state, offer a deliberate copy control, then clear it on dismissal, navigation, org change and sign-out. Never put it in logs, analytics, a URL, persistent browser storage or an external query cache. Metadata lists cannot recover it later. The [custom key recipe](https://docs.farthershore.com/cookbook/custom-api-keys.md) implements that boundary.

Service-account operations can return pending approval rather than active provisioning. Inspect the response union; a successful proposal is not an issued credential. Show approval identity, status and any permitted follow-up separately from the active account list. Rotate/revoke/approve/deny have distinct permissions and can fail independently.

## Pagination and refresh limits

The current service-account hook fetches only the first account page and first approval page, returning their `data` arrays. It does not expose `hasMore`. For larger organizations, use the typed `fs.keys.serviceAccounts` and `.approvals` paginated resources in a custom scoped reader; do not label the hook result a complete directory.

These mutations initiate a refetch but do not await its commitment. Keep mutation pending/error state separate from list loading. Avoid changing organization while a secret-producing mutation is pending, and discard any late result whose initiating scope is no longer active. Managed `ApiKeysPanel` provides the personal-key alternative and accepts `choosePlanHref` for no-plan recovery; `useApiKeysFlow` and the `ApiKeys` parts give the same managed writes with your own markup (see [defaults, parts and flow hooks](./parts-and-flows.md)).

## Complete headless and Tailwind variants

Mount below the managed root. This is a read-only personal-key inventory; `ApiKeysPanel`, the `ApiKeys` parts and `useApiKeysFlow` add managed writes. The [complete key recipe](https://docs.farthershore.com/cookbook/custom-api-keys.md) adds separately gated create/rotate/revoke and a scoped one-time secret region. Service-account approvals remain a distinct workflow. Test denied access, failed read and an empty personal subset of a nonempty key list.

The complete module exports two alternatives. Mount one: `HeadlessPersonalKeyInventory` uses plain semantic HTML; `TailwindPersonalKeyInventory` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useApiKeys } from "@farthershore/farthershore-js/react";
import { useComponentGate } from "@farthershore/farthershore-js/components";

function PersonalKeyRows() {
  const keys = useApiKeys();
  if (keys.isLoading) return <p aria-busy="true">Loading key metadata…</p>;
  if (keys.error)
    return (
      <>
        <p role="alert">Keys unavailable.</p>
        <button onClick={() => void keys.refetch()}>Retry keys</button>
      </>
    );
  if (!keys.data) return <p>Key metadata unavailable.</p>;
  const personal = keys.data.filter((key) => key.kind === "PERSONAL");
  return personal.length ? (
    <ul>
      {personal.map((key) => (
        <li key={key.id}>
          {key.label ?? "Personal key"} — {key.keyPrefix} — {key.status}
        </li>
      ))}
    </ul>
  ) : (
    <p>No personal keys returned.</p>
  );
}
function PersonalKeyInventoryView({ className }: { className?: string }) {
  const gate = useComponentGate("api_keys_panel");
  return (
    <section className={className} aria-label="Personal API keys">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <PersonalKeyRows />
      ) : (
        <p>Key access is unavailable for this role.</p>
      )}
    </section>
  );
}

export function HeadlessPersonalKeyInventory() {
  return <PersonalKeyInventoryView />;
}
export function TailwindPersonalKeyInventory() {
  return (
    <PersonalKeyInventoryView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
