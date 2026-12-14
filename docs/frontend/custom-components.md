# Custom component policies

Canonical URL: https://docs.farthershore.com/frontend/custom-components

> Register your own components before rendering so the same visibility rules apply to custom and managed screens.

A custom report/document surface can participate in the same component-policy system as managed cards. The registration controls presentation; the business program still declares permission vocabulary and route enforcement, and the subscriber organization grants real roles.

## Declare the server permission vocabulary

Declare the actual route/group subject and needed verbs in `business/`; see [Team RBAC](https://docs.farthershore.com/define/team-rbac.md). A frontend registration does not create permissions or grant them. Product roles and account/team roles are separate. A role holds the exact permission strings selected by its subscribing organization; there is no automatic role seeding or verb widening.

## Register before rendering

```tsx check
import { registerComponent } from "@farthershore/farthershore-js";
import {
  PermissionGate,
  usePermissionAction,
} from "@farthershore/farthershore-js/components";

// Eagerly import this module from the app entrypoint.
registerComponent({ id: "custom:reports", writePermission: "reports:write" });

function ReportActions() {
  const write = usePermissionAction("custom:reports");
  return (
    <a
      href="/reports/new"
      aria-disabled={write.disabled}
      onClick={(event) => {
        if (write.disabled) event.preventDefault();
      }}
    >
      New report
    </a>
  );
}

export function ReportsPage() {
  return (
    <PermissionGate component="custom:reports">
      <h1>Reports</h1>
      <ReportActions />
    </PermissionGate>
  );
}
```

`custom:<slug>` requires a lowercase leading letter, then 1–31 lowercase letters/digits/hyphens/underscores. The registry is module-global and nonreactive. Register once in an eagerly imported bootstrap module, before sidebar/route gates resolve; lazy page registration cannot update an already rendered gate by itself.

Omitted permission derives `reports:read` from custom:reports; omitted gateMode defaults to denied. Precedence is registration → subscriber override → defaults. Setting permission or gateMode explicitly pins that field above subscriber policy. Omit fields intentionally when the organization should configure them. Unknown ids and invalid policies deny; valid derived custom defaults are not a server grant.

## Compose a matching custom equivalent

`PermissionGate component`, `withGate`, and `useComponentGate` share the same policy check. A custom replacement of managed usage/billing/key/team UI must use the appropriate managed policy, not only a convenient bare permission. Sensitive/data/capability floors remain required. Then gate writes with `usePermissionAction` and honor `usePermissionReadOnly` inside read-only presentation.

Subscriber customizations arrive on `/me`. They do not override a managed writePermission, remove sensitive-data floors or grant a server capability. The platform's live decision can change before an open page refreshes; catch refusal after every action.

## Organization configuration

Registration lives in the frontend bundle, not the server catalog. A custom key first becomes visible to org configuration when a corresponding override row is written through the supported `fs.rbac.componentPolicies` resource. `FsAccessControl` manages supported access configuration. Preserve governed revision/audit requirements and caller grant ceilings rather than inventing a client-only role editor.

Data and authorization must target the same workspace. For request-local scope use `RequestScopedFsAuth` plus the matching reader override; for normal product pages use reactive read scope. Test loaded/claim-pending, denied read, granted read/denied write, read-only, invalid id, org override, late mutation and actual API denial. See [permission-aware navigation](https://docs.farthershore.com/cookbook/custom-permission-navigation.md).
