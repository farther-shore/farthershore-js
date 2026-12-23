# Permission hooks

Canonical URL: https://docs.farthershore.com/frontend/hooks-permissions

> Check who can view a screen and who can make changes before showing controls in a custom interface.

Import these four hooks from `/components`. The underlying auth projection is supplied by the managed root, and must settle before private content appears.

| Hook                                                                                          | Exact result                                                       | Use                                                                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [`usePermissionGate(permission)`](https://docs.farthershore.com/sdks/farthershore-js/use-permission-gate.md)                  | `{ status: "loading" \| "granted" \| "denied", granted: boolean }` | A literal valid permission requirement.                                                |
| [`useComponentGate(componentId)`](https://docs.farthershore.com/sdks/farthershore-js/use-component-gate.md)                   | Same status/granted plus resolved `policy`                         | Managed or registered custom surface including subscriber organization customizations. |
| [`usePermissionAction(componentIdOrPermission)`](https://docs.farthershore.com/sdks/farthershore-js/use-permission-action.md) | `{ allowed: boolean, disabled: boolean }`                          | Write policy or a specific action permission; respects read-only context.              |
| [`usePermissionReadOnly()`](https://docs.farthershore.com/sdks/farthershore-js/use-permission-read-only.md)                   | `boolean`                                                          | Whether an ancestor readOnly gate requires non-editable presentation.                  |

To let a member ask for a permission they lack, use [`usePermissionRequest(permission)`](https://docs.farthershore.com/sdks/farthershore-js/use-permission-request.md) from `/react`. It returns whether they can ask, whether a request is already open or was denied, and the function that sends one.

A permission check alone does not resolve a component override. When replacing a managed usage surface, use `usage_card`; when replacing a managed key/team/usage-limit surface, resolve that component's real policy. Server capability projections, sensitive-data floors and data-fetch permission floors remain required even if an organization changes a render permission. Unknown ids and invalid policies deny.

```tsx check
import {
  useComponentGate,
  usePermissionAction,
} from "@farthershore/farthershore-js/components";

export function KeySettingsLink() {
  const surface = useComponentGate("api_keys_panel");
  const create = usePermissionAction("apikey:create");
  if (surface.status === "loading") return <span aria-busy="true" />;
  if (!surface.granted) return null;
  return (
    <a href="/settings/keys">
      {create.allowed ? "Manage API keys" : "View API keys"}
    </a>
  );
}
```

Verify ids against [component policies](./permission-gates.md) rather than deriving them from a React name. Keep separately required permissions for create, rotate, revoke, invoice payment, restore, usage-rule edits and member grants. A panel-level grant cannot authorize every button it contains.

## Custom policies and read-only behavior

Register `custom:<slug>` once at module scope in an eagerly imported module. Registration is module-global and nonreactive, so lazy registration after a page paints can leave an unresolved policy. Then use `PermissionGate component="custom:…"`, `withGate`, or `useComponentGate`. A custom form inside `mode="readOnly"` must consult `usePermissionReadOnly` or `usePermissionAction`; a context flag does not automatically disable arbitrary HTML controls.

Outside mounted auth, some nonsensitive known policies deliberately grant presentation for bare-provider use. That convenience is not proof of an authenticated user. Sensitive/capability-owned policies still deny. Production custom UI should mount managed auth and wait for `loaded` and `authzLoaded`.

[Permission-aware navigation](https://docs.farthershore.com/cookbook/custom-permission-navigation.md) demonstrates safe mounting. Always catch authoritative backend/gateway denial even after presentation allowed the action.

## Complete headless and Tailwind variants

Mount below managed auth and implement the destination with the same component policy and independent write gates; a navigation grant does not authorize the destination or its mutations. `PermissionGate` and `withGate` are the managed presentation alternatives. This hook-only example also respects a read-only ancestor in its link label. Test loading, denied, permitted read-only and create authority; see [custom navigation](https://docs.farthershore.com/cookbook/custom-permission-navigation.md).

The complete module exports two alternatives. Mount one: `HeadlessKeySettingsNavigation` uses plain semantic HTML; `TailwindKeySettingsNavigation` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import {
  useComponentGate,
  usePermissionAction,
} from "@farthershore/farthershore-js/components";

function KeySettingsNavigationView({ className }: { className?: string }) {
  const surface = useComponentGate("api_keys_panel");
  const create = usePermissionAction("apikey:create");
  return (
    <nav className={className} aria-label="Credential settings">
      {surface.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : surface.granted ? (
        <a href="/settings/keys">
          {create.disabled ? "View API keys" : "Manage API keys"}
        </a>
      ) : (
        <p>Key settings are unavailable for this role.</p>
      )}
    </nav>
  );
}

export function HeadlessKeySettingsNavigation() {
  return <KeySettingsNavigationView />;
}
export function TailwindKeySettingsNavigation() {
  return (
    <KeySettingsNavigationView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
