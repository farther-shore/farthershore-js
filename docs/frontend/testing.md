# Test a custom frontend

Canonical URL: https://docs.farthershore.com/frontend/testing

> Test loading, empty and error states, organization changes and restricted actions before running a preview.

Use `@farthershore/farthershore-js/test-utils` to test presentation without real credentials. It exports `createMockFartherShoreClient`, `deepMergeClient`, `FartherShoreTestProvider`, `mockApiError`, `mockRateLimited`, `mockLimitExceeded`, required-surface and dependency-graph assertion helpers (`expectRequiredSurfaces`, `getRequiredSurfaceReport`, `collectProvidedNodes`, `expectDependenciesSatisfied`, `getDependencyReport` — see [the development report](./parts-and-flows.md#the-development-report)), plus supporting public types.

## Supply the context your screen reads

```tsx check
import type { ReactNode } from "react";
import { useApiKeys } from "@farthershore/farthershore-js/react";
import {
  createMockFartherShoreClient,
  FartherShoreTestProvider,
  mockApiError,
} from "@farthershore/farthershore-js/test-utils";

const client = createMockFartherShoreClient({
  keys: {
    list: async () => {
      throw mockApiError(403, "permission_denied", "Not permitted");
    },
  },
});

export function Wrapper({ children }: { children: ReactNode }) {
  return (
    <FartherShoreTestProvider client={client}>
      {children}
    </FartherShoreTestProvider>
  );
}

export function KeyReadState() {
  const keys = useApiKeys();
  if (keys.isLoading) return <p aria-busy="true">Loading keys…</p>;
  if (keys.error) return <p role="alert">Key access unavailable.</p>;
  return <p>{keys.data?.length === 0 ? "No keys" : "Keys loaded"}</p>;
}
```

Render `KeyReadState` using Wrapper in your test runner and assert it shows an error rather than No keys. The mock factory deep-merges resource objects but replaces arrays/functions; unoverridden writes throw. `deepMergeClient` is also a public helper for composing fixtures. Explicitly override each action being tested instead of allowing a default mock write to stand in for behavior.

The test provider mounts client and organization context only. It does not mount auth, boot, customer readiness or legal consent. Auth-aware components need the real managed root/auth provider or an explicit `AuthCtx.Provider` with a complete `FsAuth` fixture. `BootCtx` supplies a known Bootstrap fixture where required. A fixed claim is a rendering fixture, not proof a server accepts that identity.

## Verify the meaningful variants

| Area             | Assertions                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reads            | Pending differs from success-empty, legitimate null, failed and stale scope. A failed read never produces a zero balance or empty-success copy.          |
| Writes           | Pending prevents duplicates; authoritative refusal is visible; partial success is preserved; no pretend success on a redirect.                           |
| Organization     | Delayed A read/write cannot paint in B; sign-out clears secrets/private data; external cache keys include scope.                                         |
| Permissions      | Auth/claim loading never flashes content; denied surface and denied action differ; component customizations/floors and read-only forms remain effective. |
| Money            | Transparent decimal strings format exactly, null is unavailable; opaque hidden rates/totals absent from DOM, attributes and CSV.                         |
| Checkout         | Free inline activation, paid redirect, finished-unsettled, settled, error/retry and scheduled transition have distinct UI.                               |
| Limit recovery   | Each denial class receives the right remedy; elapsed rate reset re-enables retry; no permission upsell; bounded retry exhausts visibly.                  |
| Credentials      | Create/rotate reveal once in transient state; denied mutation, clipboard failure, pending approval and scope-switch late result do not persist secrets.  |
| Audit/legal/docs | Audit pagination appends/reset correctly; consent pins version/hash and handles conflict; lazy docs unavailable/incomplete does not invent source.       |

`mockApiError(status,code,message)` creates a real SDK error. `mockRateLimited(overrides)` and `mockLimitExceeded(overrides)` create typed limit errors. The limit helper only copies limitCode/dimension/currentCapacity; it does not supply every structured reaction/disclosure field. For advanced throttle semantics, exercise the actual public error factory/response path rather than asserting a fixture proves retry safety.

## Repeat critical journeys in a real preview

Use the supported [persona browser session](./auth.md#local-live-preview-as-a-persona). Exercise the product task, paid/free lifecycle where applicable, a denied route, read/write personas, org switching and sign-out. Inspect the hosted artifact for managed sign-in and styles. Mock tests do not certify gateway permission enforcement, session revocation, provider payments, rating, secret injection or a production release. Report exactly which journeys ran and which remain unverified.
