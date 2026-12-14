# Permission gates

Canonical URL: https://docs.farthershore.com/frontend/permission-gates

> Decide when to show a component and when to let a customer make changes.

Permission presentation answers who may see or act on a surface. Plan eligibility, subscription health and dynamic limits are separate axes. Every gate is UX: the actual gateway/backend request remains authoritative.

Permission grammar is exact `subject:verb`, subject wildcard `subject:*`, or global `*`. There is no implicit verb widening. Grants are server-resolved; do not decode a token into a local role model.

## Resolve a component policy

```tsx check
import {
  PermissionGate,
  AuditLogTable,
} from "@farthershore/farthershore-js/components";

export function WorkspaceHistory() {
  return (
    <PermissionGate component="audit_log" mode="denied">
      <AuditLogTable />
    </PermissionGate>
  );
}
```

A `component` gate resolves eager builder registration, subscriber-org customization and managed/derived defaults. Unknown ids/invalid policies deny. Managed ids include `plan_picker`, `plans_table`, `usage_card`, `api_keys_panel`, `billing_summary`, `team_panel`, `audit_log`, `usage_limits`, `notification_preferences` and `subscriber_status`. Use the real policy id rather than a guessed snake-case component name.

| Deny mode  | Behavior                                                           |
| ---------- | ------------------------------------------------------------------ |
| `hide`     | Nothing rendered, except an explicitly supplied fallback.          |
| `denied`   | Fallback or AccessDenied naming the failed requirement.            |
| `disable`  | Children inside an inert disabled fieldset.                        |
| `readOnly` | Children receive read-only context; custom controls must honor it. |

Bare permission gates default to hide; component defaults vary. Sensitive key/team/audit surfaces normally hide. Auth and authorization loading renders a busy placeholder before protected content appears. Capability denial can force denied mode rather than revealing disabled content.

## Keep server floors

Sensitive managed surfaces keep their confidentiality permission in addition to an override. Data-floor surfaces such as usage_limits retain the permission their fetch requires. Server-projected capabilities such as planChoiceAllowed also remain mandatory. Passing an explicit permission does not remove these floors. Do not use an org customization as an authorization bypass.

## Gate writes separately

```tsx check
import {
  PermissionGate,
  usePermissionAction,
  usePermissionReadOnly,
} from "@farthershore/farthershore-js/components";

function ExportButton({ onExport }: { onExport: () => Promise<void> }) {
  const action = usePermissionAction("reports:export");
  const readOnly = usePermissionReadOnly();
  return (
    <button
      disabled={action.disabled || readOnly}
      onClick={() => void onExport()}
    >
      Export
    </button>
  );
}

export function ReportsActions({
  onExport,
}: {
  onExport: () => Promise<void>;
}) {
  return (
    <PermissionGate permission="reports:read" mode="readOnly">
      <ExportButton onExport={onExport} />
    </PermissionGate>
  );
}
```

The callback must handle its own pending/error and authoritative denial; permission presentation cannot guarantee that export succeeds. A readOnly context does not disable arbitrary controls unless they opt in. `usePermissionAction` already respects that context and accepts a literal action permission or component id to resolve its writePermission.

Panel visibility does not grant every mutation. Check `apikey:create/rotate/revoke`, `usage_limit:create/update/delete`, invoice payment versus restore, team remove versus role grants, and the actual plan-choice capability independently. Subscriber overrides do not own writePermission.

## Target-specific scope

For a local account/org override, wrap `RequestScopedFsAuth organizationId={target}` and pass the same supported override to its data reader. Null means account-default subscription, not selected workspace. The auth wrapper alone does not rewrite all requests. Failed/unknown target claims deny.

A bare provider can render some known nonsensitive surfaces without auth context; that convenience is not an authenticated grant. Use the managed root in hosted product UI. [Custom components](./custom-components.md), [permission hooks](./hooks-permissions.md) and [navigation recipe](https://docs.farthershore.com/cookbook/custom-permission-navigation.md) show supported equivalents.
