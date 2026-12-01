# Client, boot and auth hooks

Canonical URL: https://docs.farthershore.com/frontend/hooks-client-auth

> Resolve the client and authentication state before showing protected product UI.

Use `/react` for the data bindings below. Mount `FartherShoreRoot` for managed boot and auth; a provider alone does not publish mounted boot/auth contexts.

| Hook                                                                     | Input and return                  | Contract                                                                                                  |
| ------------------------------------------------------------------------ | --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [`useFartherShore()`](https://docs.farthershore.com/sdks/farthershore-js/use-farther-shore.md)           | `FartherShoreClient`              | Requires a client provider; keep the supplied client stable.                                              |
| [`useBoot()`](https://docs.farthershore.com/sdks/farthershore-js/use-boot.md)                            | `Bootstrap`                       | Requires loaded `BootCtx`, normally supplied by the root; throws outside it. No loading result.           |
| [`useBootstrap()`](https://docs.farthershore.com/sdks/farthershore-js/use-bootstrap.md)                  | `AsyncResult<Bootstrap>`          | Fetches memoized bootstrap; suitable below a bare provider.                                               |
| [`useBusiness()`](https://docs.farthershore.com/sdks/farthershore-js/use-business.md)                    | `AsyncResult<Business>`           | Bootstrap-backed product metadata.                                                                        |
| [`useDeclaredResources()`](https://docs.farthershore.com/sdks/farthershore-js/use-declared-resources.md) | `AsyncResult<DeclaredResource[]>` | Declared counted-resource catalog, not a live usage read.                                                 |
| [`useSession()`](https://docs.farthershore.com/sdks/farthershore-js/use-session.md)                      | `SessionResult`                   | Async session metadata plus `signOut(): Promise<void>`; its client sign-out is for test personas.         |
| [`useFsAuth()`](https://docs.farthershore.com/sdks/farthershore-js/use-fs-auth.md)                       | `FsAuth`                          | Requires managed auth; `loaded`, `authzLoaded`, `signedIn`, user, roles, permissions and managed actions. |
| [`useOptionalFsAuth()`](https://docs.farthershore.com/sdks/farthershore-js/use-optional-fs-auth.md)      | `FsAuth \| null`                  | Null means no mounted auth context, not a verified anonymous session.                                     |

Two additional hooks come from `/components`: [`useFsSignIn()`](https://docs.farthershore.com/sdks/farthershore-js/use-fs-sign-in.md) returns `{ signIn, signUp }`; [`useAuthGuard(options)`](https://docs.farthershore.com/sdks/farthershore-js/use-auth-guard.md) implements the route guard used by `RequireAuth`. Consult their [component signatures](https://docs.farthershore.com/generated/frontend-sdk/components.md) for its required `requireAuth` option, optional redirect/permission/returnToKey options, and `{ status, redirectTo? }` decision. Router navigation remains host-owned.

```tsx check
import { useFsAuth } from "@farthershore/farthershore-js/react";
import { FsSignInButton } from "@farthershore/farthershore-js/components";

export function ProtectedHeading() {
  const auth = useFsAuth();
  if (!auth.loaded || !auth.authzLoaded)
    return <p aria-busy="true">Loading access…</p>;
  if (!auth.signedIn) return <FsSignInButton>Sign in</FsSignInButton>;
  if (!auth.hasPermission("reports:read"))
    return <p>Ask your administrator for report access.</p>;
  return <h1>Reports</h1>;
}
```

A signed-in identity is not a settled permission projection. Wait for both readiness flags to avoid exposing protected content during claim resolution. `auth.hasPermission()` uses server-resolved grants; never decode a browser token into a parallel permission model. A failed claim read settles to deny defaults.

## Managed and persona sign-out

Use `FsSignOutButton` or the managed `FsAuth.signOut` action for hosted sign-in. Direct `fs.auth.signOut()` and `useSession().signOut()` revoke test-persona cookie sessions only; they are refused for hosted sign-in. A failed revocation must leave the UI authenticated and show a failure. Browser code never needs a persona handoff secret, bearer, or secret key.

`BootCtx` and `AuthCtx` are public advanced escape hatches for tests or an explicitly constructed custom root. A fixed `AuthCtx` fixture proves rendering only; it cannot authenticate a request. `useOptionalFartherShore`, `useReactiveOrganizationId`, and `usePendingView` are not public hooks. Use the root's `splash` for the managed pending view.

See [auth](./auth.md) for publish requirements and local persona sessions; [testing](./testing.md) for fixtures.

## Complete headless and Tailwind variants

Mount below the managed root; keep the managed sign-in control required by publishing elsewhere in the signed-out journey. These custom buttons use the mounted auth actions, including hosted sign-out; they do not replace the managed layer. Managed counterparts are `FsSignInButton`, `FsSignOutButton` and `AuthLoading`. Test claim-loading and a failed sign-out before styling.

The complete module exports two alternatives. Mount one: `HeadlessSessionControls` uses plain semantic HTML; `TailwindSessionControls` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useState } from "react";
import { useFsAuth } from "@farthershore/farthershore-js/react";

function SessionControlsView({ className }: { className?: string }) {
  const auth = useFsAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await auth.signOut();
    } catch {
      setError("Sign-out failed. Your session may still be active.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={className} aria-label="Session">
      {!auth.loaded || !auth.authzLoaded ? (
        <p aria-busy="true">Loading access…</p>
      ) : auth.signedIn ? (
        <button disabled={busy} onClick={() => void signOut()}>
          Sign out
        </button>
      ) : (
        <>
          <button onClick={auth.signIn}>Sign in</button>
          <button onClick={auth.signUp}>Create account</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function HeadlessSessionControls() {
  return <SessionControlsView />;
}
export function TailwindSessionControls() {
  return (
    <SessionControlsView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
