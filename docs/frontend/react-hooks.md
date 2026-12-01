# React hooks

Canonical URL: https://docs.farthershore.com/frontend/react-hooks

> Build bespoke product screens with the public React bindings.

Use public hooks when your product needs its own presentation, interaction, or information architecture. A document product should lead with documents and processing results; a campaign product should lead with campaigns and sends. Compose managed usage, billing, account, and access controls where customers need them. A hook-driven region and a managed card can share the same page. To rebuild a managed surface (API keys, team, plans, cancel, usage and the rest) with your own markup, use its flow hook such as `useApiKeysFlow`; see [defaults, parts and flow hooks](./parts-and-flows.md).

## Install and mount

```bash
pnpm add @farthershore/farthershore-js react react-dom
```

Create one stable browser client and mount the managed root once:

```tsx check
import { createFartherShoreClient } from "@farthershore/farthershore-js";
import {
  FartherShoreRoot,
  FsSignIn,
  SignedIn,
  SignedOut,
} from "@farthershore/farthershore-js/components";
import { useUsageSummary } from "@farthershore/farthershore-js/react";

const client = createFartherShoreClient();

function Consumption() {
  const usage = useUsageSummary();
  if (usage.isLoading) return <p aria-busy="true">Loading consumption…</p>;
  if (usage.error)
    return (
      <button onClick={() => void usage.refetch()}>Retry consumption</button>
    );
  if (!usage.data) return <p>Consumption unavailable.</p>;
  return (
    <p>
      {usage.data.exact ? "Period total" : "Approximate total"}:{" "}
      {usage.data.summary.requests ?? 0}{" "}
      {usage.data.billingBasis === "requests" ? "requests" : "usage units"}
    </p>
  );
}

export function App() {
  return (
    <FartherShoreRoot client={client}>
      <SignedOut>
        <FsSignIn />
      </SignedOut>
      <SignedIn>
        <Consumption />
      </SignedIn>
    </FartherShoreRoot>
  );
}
```

The root supplies the client/provider, bootstrap, managed authentication, customer readiness, payment recovery, and legal gates. It does not choose your router, stylesheet, primary task, or navigation. Hosted portals must ship the managed root and a managed sign-in control. A bare `FartherShoreProvider` only supplies client and organization context: it is not a replacement for those lifecycle layers. Do not nest a second `OrganizationProvider` inside it.

## Choose a family

| Journey                                                                | Guide                                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------------- |
| Client, boot, identity, auth readiness                                 | [Client and auth](./hooks-client-auth.md)            |
| Custom reads, organization selection, external caches and secure fetch | [Scope and cache](./hooks-scope-cache.md)            |
| Personal API keys and governed service accounts                        | [Keys and service identities](./hooks-identities.md) |
| Consumption, pinned allowances, limits and live observations           | [Usage and limits](./hooks-usage-limits.md)          |
| Offers, enrollment, checkout return and exact money                    | [Billing and plans](./hooks-billing-plans.md)        |
| Product objects and counted resources                                  | [Resources](./hooks-resources.md)                    |
| Membership, preferences and audit history                              | [Team and audit](./hooks-team-audit.md)              |
| Actual denials, cooldown and upgrades                                  | [Denial recovery](./hooks-denial.md)                 |
| Component policies and separate write permissions                      | [Permission hooks](./hooks-permissions.md)           |
| Consent, documentation data and docs navigation                        | [Legal and docs](./hooks-legal-docs.md)              |

The public API has 65 unique hooks across `/react`, `/components`, and `/components/docs-chrome`. Use the import path in each guide. Exact signatures are in the [React exports](https://docs.farthershore.com/generated/frontend-sdk/react.md), [component exports](https://docs.farthershore.com/generated/frontend-sdk/components.md), and [docs chrome exports](https://docs.farthershore.com/generated/frontend-sdk/components-docs-chrome.md). Import from package entrypoints only.

## Preserve each result contract

Most data hooks use `AsyncResult<T>`: `data`, `error`, `isLoading`, `isError`, `isSuccess`, `refetch`, `queryKey`. `data` starts as null. `isSuccess` is false for legitimate null results too; render no subscription or a missing resource after checking loading and error. `refetch()` resolves after a newer read commits and does not reject; inspect the new error state.

Other hooks deliberately differ: `usePinnedPlan()` returns only `{ plan }`; pinned usage and paginated audit use `loading`; rate/limit hooks return observations; legal/docs hooks have their own contracts. Do not spread one assumed loading/error shape across every hook.

Hooks do not automatically reproduce a managed component's policy or its per-action restrictions. Resolve its component policy before rendering an equivalent, gate writes separately, and handle authoritative API denial after every action. [Test](./testing.md) empty, failed, denied, pending, scope-switch and disclosure variants before a real preview journey.
