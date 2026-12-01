# Auth and sessions

Canonical URL: https://docs.farthershore.com/frontend/auth

> Use the environment-selected subscriber auth strategy and gate application routes without owning token plumbing.

The managed root selects the subscriber sign-in strategy from resolved environment data. Hosted sign-in, test-persona cookie sessions and local mock identity are different modes; none is a builder CLI credential or backend secret key.

A hosted portal always uses platform-managed sign-in. Local `skipAuth`, local sign-in overrides and mock mode do not replace it. Your root mounts auth context but does not render a sign-in form implicitly: render `FsSignIn` or `FsSignInButton` for signed-out visitors, and keep protected product content inside auth/permission gates.

Sign-in is the platform's, not your frontend's. On a portal the platform
serves, `<FartherShoreRoot>` always mounts this sign-in layer: `skipAuth`, a local
sign-in override and mock mode are ignored there, and the strategy
always comes from the environment. There is no bring-your-own auth on a hosted
portal: only sessions the platform issued are accepted, so a token your own
code supplies cannot sign anyone in.

These are subscriber sessions inside the hosted frontend. They are separate
from builder CLI login and backend secret keys.

`<FartherShoreRoot>` mounts the provider and auth context, but it does not render
a sign-in surface for signed-out visitors. A custom portal must render a managed
auth component explicitly and keep its application under the signed-in gate.

Wait for `useFsAuth().loaded` and `authzLoaded` before protected custom UI. A session identity alone does not prove its permission projection is ready. The public hook contracts, including useFsSignIn and route guards, are covered in [client/auth hooks](./hooks-client-auth.md); the lifecycle and build requirements below still apply to a hook-driven frontend.

## Mount auth once

```tsx
import { createFartherShoreClient } from "@farthershore/farthershore-js";
import {
  FartherShoreRoot,
  FsSignIn,
  SignedIn,
  SignedOut,
} from "@farthershore/farthershore-js/components";

const fs = createFartherShoreClient();

export function App() {
  return (
    <FartherShoreRoot client={fs}>
      <SignedOut>
        <FsSignIn />
      </SignedOut>
      <SignedIn>
        <main>Signed in</main>
      </SignedIn>
    </FartherShoreRoot>
  );
}
```

Hosted portals need no sign-in configuration: the platform injects it into
`window.__FS_CONFIG__`, and a hosted portal uses only that. For a local
`vite dev` without the injected config you can pass a public sign-in
connection to the root's `clerk` prop; it never applies to a hosted portal, and
it must never embed a secret key.

## Publishing requires managed sign-in

A frontend build is published only when its built output ships the managed
sign-in layer and a way for visitors to sign in. That
requires `@farthershore/farthershore-js` 0.37.0 or newer with
`<FartherShoreRoot>` in your app and at least one sign-in control:
`<FsSignIn />` or `<FsSignInButton />` (which takes your own label and
`className`). The check reads what your build
produced, so it works with any bundler or framework, as long as your portal's
code ships as `.js` files: code that is only inline in the HTML page isn't
read, so a single-file build is refused. It confirms the sign-in
layer and a sign-in control are in your build; mounting `<FartherShoreRoot>`
around your pages and rendering the control for signed-out visitors is what
makes them appear. Every `.js`, `.mjs`, and `.cjs` file is read in full, and
every scanned copy of `@farthershore/farthershore-js` in it counts: if any part of your
build — a route, a chunk, a dependency — carries an older copy, or a copy whose
version cannot be identified, the build is refused. HTML is outside this check: supported script-file code can pass even if
another page includes an older SDK inline. Ship all SDK code as script files
and use the managed layer and control on every page; passing this check does
not certify inline scripts or that a page renders its sign-in control.
When it fails, the build is
refused, nothing is published, and your current portal stays live. The reason
appears in `farthershore frontend status` (and `fs_frontend_status`), on the
commit's GitHub check, and in the failed-production-build email:

| Code                       | What to do                                                                                                                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FRONTEND_SIGN_IN_MISSING` | Wrap your app in `<FartherShoreRoot>` and render `<FsSignIn />` or `<FsSignInButton />` for signed-out visitors, then push again.                                                                  |
| `FRONTEND_SDK_TOO_OLD`     | Upgrade `@farthershore/farthershore-js` to the version named in the message, check `npm ls @farthershore/farthershore-js` for an older copy another package brings, commit the lockfile, and push. |

`farthershore frontend status --wait` exits with `BUILD_FAILED` and the code in
`details.reasonCode`.

This check exists to catch honest mistakes, so your visitors can always sign
in. It is not what keeps sign-in secure: the platform verifies every
subscriber session on its own side, independently of your frontend's code.

## Render auth-aware chrome

The component subpath renders each auth state declaratively, so nothing flashes
while the sign-in layer initializes:

```tsx
import {
  AuthLoading,
  FsSignInButton,
  FsSignOutButton,
  FsUserButton,
  SignedIn,
  SignedOut,
} from "@farthershore/farthershore-js/components";

function AccountControls() {
  return (
    <>
      <AuthLoading>
        <span aria-busy="true" />
      </AuthLoading>
      <SignedIn>
        <FsUserButton />
        <FsSignOutButton />
      </SignedIn>
      <SignedOut>
        <FsSignInButton />
      </SignedOut>
    </>
  );
}
```

| Component           | Renders                                                                  |
| ------------------- | ------------------------------------------------------------------------ |
| `<AuthLoading>`     | its children only while the sign-in layer initializes                    |
| `<SignedIn>`        | its children only when a subscriber session is present                   |
| `<SignedOut>`       | its children only once auth has loaded and no session is present         |
| `<FsUserButton>`    | the hosted account menu (manage account, sign out); nothing for personas |
| `<FsSignOutButton>` | a sign-out button that revokes the active server session                 |
| `<FsSignInButton>`  | a sign-in button that starts the platform's sign-in                      |

Every one of them must render under `<FartherShoreRoot>`.

## Your own sign-in buttons

Style your own "Log in" button with `<FsSignInButton>`: pass your label as
children and your classes as `className`. It starts the platform's sign-in, and
it is what tells publishing that your portal offers visitors a way in; a
hand-rolled button that navigates to a sign-in URL does not count:

```tsx
import {
  FsSignInButton,
  SignedOut,
} from "@farthershore/farthershore-js/components";

function AuthButtons() {
  return (
    <SignedOut>
      <FsSignInButton className="btn btn-primary">Log in</FsSignInButton>
    </SignedOut>
  );
}
```

## Preview persona browser sessions

Create a persona, then start its browser session from the authenticated CLI:

```bash
farthershore personas bootstrap my-business \
  --env preview \
  --plan starter

farthershore personas login my-business <personaId> --env preview
```

`personas login` opens the platform-owned `/persona-sign-in` page on the hosted
portal origin. Its single-use handoff secret is carried only in the URL fragment,
which the page clears before making a same-origin exchange. The platform then sets a
server-owned HttpOnly cookie and the page returns to the requested portal route.
The custom frontend bundle never receives the handoff secret, a bearer, or an
access key.

The bootstrap key is returned once for CLI and gateway testing only. Do not paste
it into a web form, add it to frontend configuration, or persist it in browser
storage. A persona key belongs to its selected preview environment and is not a
production credential.

A persona session renders no hosted account menu: `<FsUserButton>` renders
nothing in persona mode. Pair `<FsSignOutButton>` with your own persona label;
the dev-portal template's header shows the persona's first name next to its
sign-out control.

## Local live preview as a persona

While building the frontend, run the checkout itself against the real
environment, already signed in, with hot reload (CLI 0.33.6+):

```bash
farthershore frontend dev --live --business my-business --env preview \
  --persona <personaId-or-name> --port 5173 --format json
```

The CLI resolves the business, environment and persona, starts your local frontend, and opens a managed sign-in page on localhost. The browser receives a server-owned HttpOnly session cookie; no handoff secret, builder credential or browser bearer belongs in frontend configuration. Your product and integration calls use the selected preview environment, while hot reload remains available.

The JSON envelope is emitted only once the preview is signed in and includes `localUrl`, `signInUrl` and `vitePort`. Keep the CLI process running for the session lifetime. Stopping it ends the local session; a renewal failure or frontend process exit is reported on stderr. `frontend preview` serves the production bundle through the same supported flow. `--persona` cannot be combined with `--mock` or with a custom platform address. Use this command rather than manually invoking its supporting sign-in operations.

The session's `authSession` carries only verified, non-secret metadata. It is not a
token source. On a hosted sign-in portal, sign out with `<FsSignOutButton>`;
it ends the session through the hosted sign-in layer. In a test-persona
environment, `<FsSignOutButton>` and `fs.auth.signOut()` both ask Farther Shore
to revoke the persona cookie before the SDK clears its local read caches. If
revocation fails, retain the authenticated UI and surface the failure rather
than pretending the browser is signed out.

`fs.auth.signOut()` revokes **persona** sessions only: it is refused in every
environment that uses hosted sign-in, so never use it as a production logout.
`<FsSignOutButton>` has no error output, so to show a failed persona sign-out,
build the control yourself. In a test-persona environment, `fs.auth.signOut()`
resolves once the cookie is revoked and the local session cleared, and rejects
when revocation fails, leaving the session in place:

```tsx
// Test-persona environments only. Hosted sign-in portals use <FsSignOutButton>.
import { useFartherShore } from "@farthershore/farthershore-js/react";

export function PersonaSignOutControl({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const fs = useFartherShore();
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await fs.auth.signOut();
        } catch {
          // Still signed in: keep the authenticated UI and say so.
          onError("We couldn't sign you out. Try again.");
        }
      }}
    >
      Sign out
    </button>
  );
}
```

## Gate an application route

The SDK is router-agnostic. `<RequireAuth>` renders only after auth is allowed;
your router performs navigation through `onRedirect`:

```tsx
import { RequireAuth } from "@farthershore/farthershore-js/components";

// `navigate` is your router's navigation function.
function JobsPage({ navigate }: { navigate: (to: string) => void }) {
  return (
    <RequireAuth
      fallback={<p>Signing in…</p>}
      redirectTo="/"
      onRedirect={(target) => navigate(target)}
    >
      <h1>Jobs</h1>
    </RequireAuth>
  );
}
```

Before a redirect, `<RequireAuth>` stores the current path in `sessionStorage`
under `fs-return-to` so your sign-in return can restore the deep link; this is
a return-location hint, never a credential.

`<RequireAuth requirePermission="…">` can also require one permission; a
signed-in member without it sees the `fallback` and is not redirected. That
check only controls presentation. The gateway remains the security boundary for
the route call, and the backend must still scope application records to the
verified organization.

## Session failure behavior

The SDK uses the active provider for every request instead of asking application
code to cache credentials. When the platform no longer accepts the persona cookie, the
managed provider returns the UI to its signed-out flow. Application code should
handle the typed 401/permission/limit errors from the requested operation and
must never copy a bearer or access key into browser storage.

## Prove a complete auth journey

Verify initial pending, signed-out managed sign-in, signed-in/claim-loading, denied claim, valid deep-link return, organization switching and failed sign-out. `FartherShoreTestProvider` supplies client/organization context only; auth-aware tests need mounted auth or an explicit AuthCtx fixture. Mock rendering does not prove hosted sign-in or persona-cookie revocation. See [testing](./testing.md).
