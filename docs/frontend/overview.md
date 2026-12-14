# Frontend SDK and hosting

Canonical URL: https://docs.farthershore.com/frontend/overview

> Build a managed subscriber portal, understand runtime configuration, and follow the Git-triggered release flow.

Customers use your frontend to join a workspace, choose a plan and do the work they paid for. Choose how much of that experience you want to own.

| Starting point           | First change                                             | Verification                                                                                              |
| ------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Standard customer portal | Keep the managed frontend and configure your product     | Sign in as a test customer and find the plan, billing and credentials screens that apply to your product. |
| Branded portal           | [Combine managed and custom UI](https://docs.farthershore.com/cookbook/hybrid-portal.md) | Switch organizations. Check that customer data and available actions change together.                     |
| Custom application       | Connect `@farthershore/farthershore-js` to your screens  | Test loading, missing access, failed requests and recovery alongside the successful path.                 |

Send application requests through the gateway. Keep backend secrets and private origin configuration on the server. When you change what a customer can buy or do, update the business contract as well as the controls that explain it.

## Design the product journey

Start with the customer's primary object and task: documents and processing results, campaigns and sends, or reports and decisions. Design that navigation, layout and visual hierarchy first. Then derive the supporting journeys from the actual business model:

| Model capability            | Customer journey                                                   | Supported composition                                                                              |
| --------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Subscription or paid access | Eligible plan choice, checkout, current enrollment and recovery    | `PlansTable` / `FsOnboardingPlanRail`, `BillingSummary`, or plan/billing hooks.                    |
| Metered consumption         | Contextual allowance and recent activity, truthful cost disclosure | `UsageCard`, hook-fed usage renderers, or custom usage hooks plus bill preview.                    |
| Funding                     | Add funds and return confirmation, only where supported            | `useBilling().addFunds` with managed readiness/recovery.                                           |
| Counted inventory           | Current count and granted cap next to create                       | Resource usage hooks or managed resource controls. Inventory is not automatically a pricing model. |
| Team access                 | Invitation, roles, workspace switching and denied-action recovery  | Managed team controls or scoped hooks preserving per-action authority.                             |
| API/integration access      | Personal or service credentials                                    | Key components or identity hooks, only when the product needs them.                                |

A custom app does not need every row. A free internal tool may have no checkout; an opaque funded product still needs allowance/funding recovery without revealing hidden usage money. Choose managed cards, hook-fed renderers and bespoke hook-driven sections together. The SDK remains the data/auth/commerce authority while your frontend supplies the product experience.

## Start with the managed frontend

Every managed repository starts with `frontend/`: an editable copy of the
exact standard customer app your business serves (a React + Vite app on
`@farthershore/farthershore-js`). Until you change it, the platform keeps
`frontend/` updated to the latest standard customer app and your business keeps
serving the standard customer app.

Your first commit to `frontend/` makes it yours: the platform stops updating
it, and hosting switches to your build of `frontend/`. Commits the platform
makes to keep it updated never count as your edit.

Run it locally:

```bash
pnpm --dir frontend install
farthershore frontend dev
```

`frontend dev` starts Vite with hot reload. With no live configuration it uses
deterministic mock data and bypassed auth for local page work. To serve a
production build locally:

```bash
farthershore frontend preview
```

Opt into real platform data with `--live`. The CLI injects a temporary `window.__FS_CONFIG__` shim; it
does not edit your Vite config or frontend source.

## Zero-config client

Hosted HTML receives an environment-specific `window.__FS_CONFIG__` from the
platform. The SDK reads it lazily, so client creation is safe at module scope:

```tsx
import { createFartherShoreClient } from "@farthershore/farthershore-js";
import { FartherShoreRoot } from "@farthershore/farthershore-js/components";

const fs = createFartherShoreClient();

export function App() {
  return (
    <FartherShoreRoot client={fs}>
      <main>Customer portal</main>
    </FartherShoreRoot>
  );
}
```

The public client factory accepts application concerns such as organization
selection, mock mode (local development only — a hosted portal ignores it),
retry behavior, injected `fetch`, and error callbacks.
Platform routing and authentication are intentionally not part of custom hosted
frontend configuration; the platform supplies them.

`FartherShoreRoot` mounts the client provider, bootstrap gate, managed auth,
customer-readiness and legal gates, error boundary, and environment badge.

Signed-in customers can browse the portal without a plan. The root no longer
renders a plan picker. On first entry, Farther Shore starts the customer on the
declared free plan when one is available. Hosts mount `FsOnboardingPlanRail` on
their own billing or plan route and pass that route's href to
`FsChoosePlanPrompt` (`href`) and the key surface `ApiKeysPanel`
(`choosePlanHref`). Permission gates still apply, and
subscription-scoped actions require an active plan. Loading, retries, checkout
reconciliation, and active-plan access confirmation remain managed by the root.

The root also includes the managed legal Markdown renderer and its GFM runtime
dependencies. A frontend using the root must not install `react-markdown` or
`remark-gfm` separately. The SDK ships no CSS; the frontend repository owns
presentation.

## Request boundaries

| SDK surface                                             | Destination                              | Credential                         |
| ------------------------------------------------------- | ---------------------------------------- | ---------------------------------- |
| `fs.bootstrap()` and public business resolution         | Farther Shore platform                   | none                               |
| keys, usage, billing, plans, account and team resources | Farther Shore platform                   | subscriber session                 |
| `fs.route.get/post/…`                                   | business gateway route                   | SDK-managed signed browser context |
| `fs.integration(id)`                                    | compiled same-origin integration gateway | signed-in subscriber session       |

The platform injects environment routing and the SDK attaches its managed
browser context. Your code does not concatenate an environment hostname, select
a backend origin, receive a bearer, or supply an access key. A route call is
still enforced against the subscriber's current plan, permission, subject type,
subscription state, and limits at request time.

```ts
import type { FartherShoreClient } from "@farthershore/farthershore-js";

export async function loadJobs(fs: FartherShoreClient) {
  return fs.route.get("/v1/jobs");
}
```

Use typed errors and stable denial codes for UI remediation; never treat a hidden
button as authorization.

## Git-triggered hosting

Hosted frontend releases follow repository events. There is no separate manual
deployment trigger.

| Scope               | Build trigger                                        | Activation                                                                           |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Production          | Publish a GitHub Release from the managed repository | Successful release build becomes the production frontend according to release policy |
| Preview environment | Push to that environment branch                      | Successful build becomes the frontend for that environment                           |
| Local               | `farthershore frontend dev` or `frontend preview`    | Local Vite process only                                                              |

After a push or GitHub Release, inspect the latest known build for that exact
source revision:

```bash
farthershore frontend status my-business \
  --ref "$(git rev-parse HEAD)" \
  --wait
```

For a preview environment:

```bash
farthershore frontend status my-business \
  --env '<environment-name-or-id>' \
  --ref "$(git rev-parse HEAD)" \
  --wait \
  --timeout 900
```

`status` reports the current release plus recent builds and failure reasons.
`--ref` limits the observation to the latest known build for that immutable
source revision; it does not identify a particular webhook delivery. Exact
attempt proof requires the build id returned by an enqueue response when one is
available. `--wait` exits nonzero if the observed build fails or the timeout
elapses.

A change to an `FS_PUBLIC_` Variable also enqueues a frontend rebuild because
its value is baked into the bundle. A write-only secret does not rebuild the
frontend — it never enters the bundle; the platform uses it only for a named
integration that references it.

## Roll back

Find a previously successful release id in `frontend status`, then reactivate
it:

```bash
farthershore frontend rollback my-business --release-id '<release-id>' --yes
```

For production, omitting `--env` changes the active hosted artifact and pins the
production target. A later Release can build the repository fix, but the
successful build does not autoactivate while the pin remains. After proving the
new release id is healthy, explicitly reactivate it with the same `frontend
rollback` command and read status back. There is no separate unpin command.

For a preview environment, add `--env <environment-id>`. Preview rollback
changes the active artifact but **does not pin it**: the next successful build
for that environment autoactivates. Treat preview rollback as temporary
containment, stop or fix the source that is producing bad builds, and verify the
active release again after every preview build.

## Compose custom presentation

Mount `FartherShoreRoot` once with a stable `client` and `children`. It supplies the client/provider, bootstrap, managed authentication, readiness, payment recovery, legal consent and crash handling. Render a managed sign-in control for signed-out visitors. A bare `FartherShoreProvider` supplies client and organization context only: it does not replace those managed lifecycle layers.

Use [managed components](./components.md) for complete standard journeys, and [public React hooks](./react-hooks.md) for your own presentation. `ResourcesPanel` requires `resourceName`; hook-fed usage renderers and pricing presenters have required data props. Imports alone do not supply CSS. Your application owns router, navigation, layout, spacing, typography and shared styles.

Keep consumption next to the task and money/access controls discoverable in settings. Preserve component policy, action permissions, loading/error/empty states, exactness and opaque disclosure when replacing a managed surface. A failed usage read is never a zero bill; checkout return is never immediate activation proof. See [access-aware UI](./access-aware-ui.md) and [testing](./testing.md).

The six [custom UI recipes](https://docs.farthershore.com/cookbook/custom-pricing-table.md) cover pricing, usage, team, keys, limit feedback and navigation with public imports. See [Defaults, parts and flow hooks](./parts-and-flows.md) for composing managed parts, [Style your customer app](./styling.md) for CSS theme tokens, and [Auth](./auth.md) and [Variables](./variables.md) for session and secret boundaries.
