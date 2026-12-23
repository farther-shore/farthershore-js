# Team, preferences and audit hooks

Canonical URL: https://docs.farthershore.com/frontend/hooks-team-audit

> List team members, edit preferences and show audit history for the selected organization.

All hooks below import from `/react`. A roster row's `id` is a membership id; it is not the external identity-provider user id. Keep account/org roles distinct from product permission roles.

| Hook                                                                                 | Result and mutation                                                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`useTeam()`](https://docs.farthershore.com/sdks/farthershore-js/use-team.md)                                        | `AsyncResult<TeamListResult>` plus `remove(membershipId)` and set-replacement `assignRoles(membershipId, roles)`; `[]` clears product roles.           |
| [`useNotificationPreferences()`](https://docs.farthershore.com/sdks/farthershore-js/use-notification-preferences.md) | `AsyncResult<NotificationPreferences>` plus `update(partialPatch)`; send only changed fields.                                                          |
| [`useAuditLogs(filters?)`](https://docs.farthershore.com/sdks/farthershore-js/use-audit-logs.md)                     | `AsyncResult<AuditLogPage>`; cursor changes replace the current page.                                                                                  |
| [`usePaginatedAuditLogs(filters?)`](https://docs.farthershore.com/sdks/farthershore-js/use-paginated-audit-logs.md)  | `{ items, loading, error, loadingMore, hasMore, loadMore, reset }`; accumulates and deduplicates by id. Filters omit cursor; the hook owns pagination. |

Audit filters are `action`, `actorUserId`, `decision: "ALLOW" | "DENY"`, `from`, `to`, `cursor`, `limit`, and request-local `organizationId`. A new non-cursor filter or target resets the accumulator. `loadMore()` and `reset()` return void; render their state instead of awaiting a page result. `hasMore` is not proof a first page has already succeeded.

## Authority belongs to each action

A visible roster does not grant removal, role assignment or invitation. Preserve caller grant authority, protected/self/last-owner restrictions and seat constraints from server results. `TeamPanel`, `FsAccessControl`, `FsRoleEditor`, `FsMemberRoles`, `FsInviteMembers` and `FsAcceptInvite` cover managed composition. There is no public `useTeamRoles` hook: use the typed `fs.team.roles` resource through `useFartherShore` or use managed role components. Invitation creation/acceptance is separate from direct membership manipulation.

## A request-local account page

```tsx check
import {
  RequestScopedFsAuth,
  AuditLogTable,
} from "@farthershore/farthershore-js/components";

export function DefaultAccountAudit() {
  return (
    <RequestScopedFsAuth organizationId={null}>
      <AuditLogTable organizationId={null} />
    </RequestScopedFsAuth>
  );
}
```

`null` selects account-default subscription scope without changing global workspace selection. The wrapper scopes auth, and the table's prop scopes data. Pair both; wrapping an arbitrary data hook does not automatically override its request. Unknown or failed target authorization must deny.

Audit accumulation currently clears previous pages in an effect; it does not provide the same synchronous scope masking as `useAsync`. Key the private page by business, target organization and filters so a target change remounts it before prior rows can paint. Do not retain protected audit pages in an unscoped host cache. Preferences and team writes initiate refetch without awaiting commitment; display read and write errors independently.

See the [team recipe](https://docs.farthershore.com/cookbook/custom-team-page.md) and [member sharing](https://docs.farthershore.com/cookbook/share-with-a-member.md) for primary-product composition.

## Complete headless and Tailwind variants

Mount below the managed root. This partial-patch editor leaves unrelated categories unchanged; true means opt out. `FsNotificationPreferences` is the managed counterpart. The explicit refetch holds pending through a committed read; read failures still render separately because refetch does not reject. The [team recipe](https://docs.farthershore.com/cookbook/custom-team-page.md) adds roster authority and scoped audit pagination. Withhold workspace switching while the update is pending; test failed write, failed reconciliation and read-only access.

The complete module exports two alternatives. Mount one: `HeadlessEmailPreferences` uses plain semantic HTML; `TailwindEmailPreferences` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useState } from "react";
import {
  useNotificationPreferences,
  useReadScope,
} from "@farthershore/farthershore-js/react";
import {
  useComponentGate,
  usePermissionAction,
} from "@farthershore/farthershore-js/components";

function PreferenceEditor() {
  const preferences = useNotificationPreferences();
  const action = usePermissionAction("notification_preferences");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function update(master: boolean) {
    if (busy || action.disabled) return;
    setBusy(true);
    setError(null);
    try {
      await preferences.update({ master });
      await preferences.refetch();
    } catch {
      setError("The preference could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  if (preferences.isLoading)
    return <p aria-busy="true">Loading preferences…</p>;
  if (preferences.error || !preferences.data)
    return (
      <>
        <p role="alert">Preferences unavailable.</p>
        <button onClick={() => void preferences.refetch()}>
          Retry preferences
        </button>
      </>
    );
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={preferences.data.master}
          disabled={busy || action.disabled}
          onChange={(event) => void update(event.target.checked)}
        />{" "}
        Mute all optional email
      </label>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function EmailPreferencesView({ className }: { className?: string }) {
  const gate = useComponentGate("notification_preferences");
  const { businessId, organizationId } = useReadScope();
  return (
    <section className={className} aria-label="Email preferences">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <PreferenceEditor key={`${businessId}:${organizationId}`} />
      ) : (
        <p>Preferences are unavailable for this role.</p>
      )}
    </section>
  );
}

export function HeadlessEmailPreferences() {
  return <EmailPreferencesView />;
}
export function TailwindEmailPreferences() {
  return (
    <EmailPreferencesView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
