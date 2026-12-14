# Variables

Canonical URL: https://docs.farthershore.com/frontend/variables

> Every variable is a write-only secret unless its name starts with FS_PUBLIC_.

Keep application presentation and private credentials separate. Variables are platform-owned, environment-resolved values outside the repository: **the name is the class.** A browser-readable configuration value uses `FS_PUBLIC_`; every other name is a write-only secret. Hosted frontends are static artifacts, so a private runtime action belongs in a declared integration or backend route.

| Name          | Class  | Browser readable?   | Where it goes                                                                                     | Rebuild after a change? |
| ------------- | ------ | ------------------- | ------------------------------------------------------------------------------------------------- | ----------------------- |
| `FS_PUBLIC_*` | public | Yes — every visitor | the frontend build environment, then the shipped bundle                                           | Yes                     |
| anything else | secret | No — write-only     | the frontend build environment (leak-scanned), and the platform when an integration references it | No                      |

A secret is never returned by the API, CLI, or dashboard after you set it; you
can rotate it, not read it back. A public value is returned by variable listing
because anyone can already read it from the shipped bundle.

> **Warning:** Farther Shore Variables do not set environment variables in your backend
> application process. Put `FS_SECRET_KEY`, database URLs, and other backend
> process secrets in that deployment provider's secret manager.

## Public: `FS_PUBLIC_` values ship to every visitor

Use the `FS_PUBLIC_` prefix only for values the provider explicitly documents
as safe for every visitor: a PostHog project key, a Stripe publishable key, a
Sentry DSN, a Supabase anonymous key.

```bash
printf '%s' "$POSTHOG_PROJECT_KEY" | \
  farthershore variables set my-business FS_PUBLIC_POSTHOG_KEY
```

The value enters the frontend build and is inlined into the bundle. Read it in
the managed frontend as `import.meta.env.FS_PUBLIC_POSTHOG_KEY`. It is
deliberately excluded from secret leak scanning, because appearing in the
bundle is its purpose.

The dashboard asks for one confirmation before creating a public variable.
Never put a secret key behind the prefix, regardless of what the value is
called elsewhere.

The retired bundler prefixes (`PUBLIC_`, `NEXT_PUBLIC_`, `VITE_PUBLIC_`) are
rejected as names, so a public-looking name can never be a secret by accident.

## Secret: everything else stays private

A variable without the prefix is a secret. It is available to the isolated
frontend build (the runner exposes it to the build command, removes the
temporary assignment, and fails the build if the value survives into the
output in any supported encoding), and the platform adds it to requests for any
compiled `frontendIntegration()` declaration that references it by name.

```bash
printf '%s' "$SENTRY_AUTH_TOKEN" | \
  farthershore variables set my-business SENTRY_AUTH_TOKEN

printf '%s' "$PROVIDER_SECRET" | \
  farthershore variables set my-business PROVIDER_SECRET
```

```ts
import type { FartherShoreClient } from "@farthershore/farthershore-js";

export async function sendMessage(fs: FartherShoreClient, message: string) {
  return fs.integration("provider").fetch("/v1/messages", {
    method: "POST",
    body: { kind: "json", value: { message } },
  });
}
```

You do not declare where a secret is used. When a compiled integration names
it in `secretRef`, the platform starts using it; when no active integration
references it any more, the platform stops using it. Browser code
never receives the secret or chooses the upstream URL. Referencing an
`FS_PUBLIC_` name from `secretRef` is a compile error.

A secret is not a runtime server environment. Hosted frontends are static
artifacts; if browser behavior needs a private credential at request time, use
a backend route or a compiled integration.

## Environment resolution

Variables are resolved by name for the selected business environment:

- business-wide variables are inherited by previews by reference;
- an environment value overrides the business-wide value with the same name;
- changing an environment value does not modify the business-wide value;
- revoking an environment override makes the name unavailable in that environment,
  and deleting that revoked override keeps it unavailable (rather than
  re-inheriting the business-wide value) until a new value is set for that
  environment;
- rotating or deleting the business-wide source affects previews without
  copying secret values into them.

Inherited secrets are available only after a repository push identifies a
verified pusher with write access. Fork previews, missing identity, and failed
permission verification cannot use inherited secrets. Public `FS_PUBLIC_*`
values remain inheritable. The frontend build and integrations apply the same
secret eligibility rules. Preview integration requests read the current source
value (at most 15 seconds old) without a preview copy. Rotating, revoking, or deleting a
business-wide secret withdraws preview trust until a new verified human push.
Removing repository write access blocks inherited secrets within 60 seconds,
even if the removal notification is delayed. Each of these changes, and a new
preview override, can take up to 15 more seconds to reach live requests.

Bot pushes, including platform bot pushes to `env/*` branches, withdraw preview
secret inheritance. No bots are currently allowlisted. A subsequent push by a
verified human with write access can restore inheritance. Removing a repository
collaborator, team membership, or organization member withdraws stored trust for
previews linked to that GitHub installation until a new verified human push.

Use `--production-only` when creating a business-wide secret that previews
must never use:

```bash
printf '%s' "$PROVIDER_SECRET" | \
  farthershore variables set my-business PROVIDER_SECRET --production-only
```

Production-only secrets remain available in Main. The flag cannot be used for
`FS_PUBLIC_*` values or environment overrides. Rotation preserves the flag; to
change it, revoke, delete, and recreate the binding.

Use `--env` with a preview environment name or id to create an override:

```bash
printf '%s' "$STAGING_KEY" | \
  farthershore variables set my-business FS_PUBLIC_POSTHOG_KEY --env staging

farthershore variables list my-business --env staging --format json
```

`variables list` reports each effective variable's `scope` (`business-wide`,
`environment`, `production-only`, or `inherited`) and source `environmentId`
(null for business-wide sources). JSON also includes `productionOnly`,
`inheritedFrom` (`main` for inherited values, otherwise null), and an
`unavailableReason` when a preview cannot use an inherited secret. Unavailable
inherited entries remain visible as metadata so you can diagnose access.
Secret plaintext is always null in listings and is never returned by any
builder read.

The first build or integration request that uses an inherited secret records an
audit entry with the environment, branch, pusher, and secret name. The value is
never logged. Repeated use of the same value version in that environment does
not create another entry; rotation starts a new audit version.

The frontend build and requests through your integrations use the same environment.
Environment routing is platform-owned; frontend code should not switch values
by hostname itself.

## Rebuild behavior

A public value is part of the bundle, so creating, rotating, revoking, or
deleting one enqueues a rebuild for that environment once the new version is
effective.

A secret does not rebuild the frontend. It never enters the bundle; requests
use the new version as soon as it is published, and the next build picks
it up on its own.

Monitor the mutation and any resulting build:

```bash
farthershore variables status my-business '<operation-id>' --format json
farthershore frontend status my-business --wait
```

Because a variable mutation has no Git commit identity, this unpinned wait is
advisory only. Add `--env <environment-id>` to `frontend status` for a preview
build. For a Git-triggered build, use `--ref "$(git rev-parse HEAD)" --wait`
instead.

## Rotate, revoke, and delete

Values are read from stdin, never from a CLI argument:

```bash
printf '%s' "$NEW_VALUE" | \
  farthershore variables rotate my-business PROVIDER_SECRET

farthershore variables revoke my-business PROVIDER_SECRET --yes
farthershore variables rm my-business PROVIDER_SECRET --yes
```

Names are immutable. Because the name is the class, turning a secret into a
public value (or back) means revoking, deleting, and creating it under the new
name — a value can never silently cross that boundary.

`revoke` removes a value from future builds and, for a secret an integration
references, from live requests within 15 seconds of the platform acknowledging
it. Rotation and deletion take effect in the same window: for up to 15 seconds
a request may still use the previous value. `rm` permanently
destroys ciphertext and requires the variable to be revoked first. Use
`variables status` when a mutation reports publication pending.

`variables status` needs the operation id from the mutation's response. If a
create, rotate, or revoke ends without a response, run
`farthershore variables list my-business` first: it shows the variable's current
state and whether it is active or revoked, so you can tell whether the change
landed before sending it again.

## Choosing the name

- If every browser user may inspect the value, start the name with
  `FS_PUBLIC_`.
- Otherwise it is a secret — the build can use it, a compiled integration can
  inject it, and no one can read it back.
- If your own server process needs it, use the server host's secret manager,
  not a frontend Variable.

## Use the value from a custom React screen

A public variable can change a label, analytics project or documented public connection value; it cannot authenticate a user or authorize a request. A private integration call uses `fs.integration(id).fetch` or [useFetch](./hooks-scope-cache.md#named-integrations), never a secret passed through React props. The compiled integration chooses the upstream and injects its referenced secret. Keep failed integration reads visible; do not fall back to a secret-bearing browser request.

Match the variable's environment with the hosted release you are observing. A public-value rebuild and an integration-secret publication are different completion paths; report their returned operation/build evidence separately.
