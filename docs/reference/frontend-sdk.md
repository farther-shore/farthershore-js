# @farthershore/farthershore-js

Canonical URL: https://docs.farthershore.com/reference/frontend-sdk

> The browser client, public React hooks and managed component kit.

This guide covers the current `@farthershore/farthershore-js`. The Frontend SDK connects your product UI to managed subscriber state and product routes. It versions independently from Business, Backend and [Platform SDK](https://docs.farthershore.com/reference/platform-sdk.md). Pin it exactly or use a patch-only range while pre-1.0.

## Public entrypoints

| Import                          | Use                                                                                    | Exact exports                                                 |
| ------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `@farthershore/farthershore-js` | Browser client, resources, format/CSV, policy registration, error and retry utilities. | [Root](https://docs.farthershore.com/generated/frontend-sdk/root.md)                          |
| `/flows`                        | Framework-neutral flows for plans, billing, team management and other customer tasks.  | [Flows](https://docs.farthershore.com/generated/frontend-sdk/flows.md)                        |
| `/react`                        | Provider, mounted boot/auth contexts, scoped data/action hooks and cache adapters.     | [React](https://docs.farthershore.com/generated/frontend-sdk/react.md)                        |
| `/errors`                       | Typed failures, parsing, stable deny classifiers and public copy.                      | [Errors](https://docs.farthershore.com/generated/frontend-sdk/errors.md)                      |
| `/components`                   | Root/auth, managed journeys, presenters, legal/docs and companion hooks.               | [Components](https://docs.farthershore.com/generated/frontend-sdk/components.md)              |
| `/components/docs-chrome`       | Lightweight docs state, navigation, code tabs and reference helpers.                   | [Docs chrome](https://docs.farthershore.com/generated/frontend-sdk/components-docs-chrome.md) |
| `/test-utils`                   | Deep-partial mock client, provider wrapper and typed error fixtures.                   | [Test utilities](https://docs.farthershore.com/generated/frontend-sdk/test-utils.md)          |

The `/internal` entrypoint is platform-only. Do not deep-import implementation files or use infrastructure overrides as builder configuration.

## Browser client

```ts check
import { createFartherShoreClient } from "@farthershore/farthershore-js";

export const fs = createFartherShoreClient();
export async function loadReports() {
  await fs.bootstrap();
  return fs.route.get("/v1/reports");
}
```

Hosted HTML supplies environment-specific `window.__FS_CONFIG__`; configuration is read lazily, so module-scope construction is safe. Hosted code does not select a backend origin, platform URL or auth endpoint. Public application options include organization selection, local mock mode, retry/fetch and error callbacks. `apiKey` and `fs.setApiKey()` are for deliberate Gateway API-key clients, such as a headless integration exercising product routes. They are not persona browser sign-in APIs and never substitute for a managed customer or persona browser session. Hosted portal auth uses managed browser context; never store an API key or persona handoff in browser storage.

## Resource namespaces

| Surface                         | Capability                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `bootstrap`, `business`         | Resolved business/environment/catalog metadata and declared resources.                                               |
| `auth`, `me`                    | Safe session metadata and subscriber context; managed root owns hosted sign-in. Direct auth.signOut is persona-only. |
| `keys`                          | Personal-key list/create/rotate/revoke; service-account lifecycle and approvals under `keys.serviceAccounts`.        |
| `usage`                         | Summary/events/snapshot with exactness, basis and period metadata.                                                   |
| `usageLimits`                   | Subscriber actor usage-rule list/create/update/delete.                                                               |
| `billing`                       | Subscription, billing portal, cancellation/restoration, plan change, funding and bill preview.                       |
| `plans`                         | Catalog, live eligible offers, subscribe and onboarding.                                                             |
| `entitlements`                  | Pinned enforced entitlement maps and current resource-limit usage.                                                   |
| `resources(name)`               | Typed generic counted-resource list/get/create/update/delete/count.                                                  |
| `organizations`, `team`, `rbac` | Workspace contexts, members/invitations, team roles and product RBAC/policies.                                       |
| `notifications`, `auditLogs`    | Partial preference updates and paged history.                                                                        |
| `route`                         | Product-route get/post/put/patch/delete/fetch/json through managed gateway context.                                  |
| `integration(id)`               | Named compiled integration fetch; upstream/secret routing stays outside the browser.                                 |

Management reads go to the platform; product route calls go through enforced product routes. The SDK attaches verified context. Never concatenate private origins, copy managed browser credentials to a backend or fabricate identity headers.

## React and managed composition

```tsx check
import { createFartherShoreClient } from "@farthershore/farthershore-js";
import {
  FartherShoreRoot,
  FsSignIn,
  SignedIn,
  SignedOut,
  UsageCard,
  BillingSummary,
} from "@farthershore/farthershore-js/components";

const client = createFartherShoreClient();
export function App() {
  return (
    <FartherShoreRoot client={client}>
      <SignedOut>
        <FsSignIn />
      </SignedOut>
      <SignedIn>
        <main>
          <h1>Product workspace</h1>
          <UsageCard />
          <BillingSummary />
        </main>
      </SignedIn>
    </FartherShoreRoot>
  );
}
```

Root requires client and children. Bare `FartherShoreProvider` supplies client and one OrganizationProvider, not managed auth/readiness/legal/payment recovery. The host supplies CSS/router/navigation. Choose the product's primary task first; managed cards and bespoke [public hook](../frontend/react-hooks.md) regions can coexist.

`PlansTable`, `UsageCard`, `BillingSummary`, `TeamPanel`, `FsUsageLimits` and `BillPreviewCard` fetch under their proper context. `ResourcesPanel` requires resourceName. `PricingPlanCard`, `FsUsageSummary`, `FsUsageEvents`, `MeterUsageRows` and `BillPreviewView` have required props and do not replace caller authorization. See [component contracts](../frontend/components.md).

## Exact money and lifecycle

Usage is not a bill: a snapshot may be a bounded event sample. Read server-rated money through bill preview and preserve transparent/opaque disclosure. Use `format.formatNanos` for decimal-string nanos; never Number(). Null amount means unavailable, not zero.

Plan choice uses compiled ids and eligible offers, not catalog labels. subscribe returns url, onboarding returns checkoutUrl, and change-plan can redirect through checkoutUrl or portalRedirect. Reconcile return with the managed root or `useReconcileAfterCheckout`; finished and settled differ. Preserve partial key-creation failure after a successful activation.

## Format namespace and errors

`format` is a public namespace. Use `describePlanKind`, `presentPlanPrice`, `formatPlanPrice`, `catalogPricingLines`, `entitlementBullets`, `buildPinnedMeterUsageRows`, `subscriptionStatusChip`, `paymentHealth`, `formatDate`, `formatCents` and `formatNanos` for supported presentation. The exact root reference lists the full namespace/type surface; no `format.isFreePlan` is exported. Declared kind determines plan classification, and formatting is not client-side bill math.

CSV exports include `usageToCsv`, `rowsToCsv`, `escapeCsvCell` and `downloadCsv`. Preserve formula neutralization and export only data the member may see. Opaque monetary data must not appear in exports.

Six common root error classes are FartherShoreError, FartherShoreApiError, LimitExceededError, FartherShoreRateLimitedError, FartherShoreConfigError and FartherShorePortalAuthorityChangedError. Use the [errors entrypoint](https://docs.farthershore.com/generated/frontend-sdk/errors.md) for the complete typed taxonomy/classifiers. The actual request denial is authoritative; frontend gates are UX. `retryWhileThrottled` only repeats classified retry-safe failures, with finite attempts and capped waits.

## Test and upgrade

[Test utilities](../frontend/testing.md) support mock reads and explicit failing writes, plus separate auth fixtures. Mock success proves rendering, not hosted auth, pricing, enforcement or live settlement. Verify real signed-in preview journeys and organization switches before release.

A hosted publish requires managed sign-in and the SDK floor named by `FRONTEND_SDK_TOO_OLD`. SDK 0.40+ uses `EnvironmentInfo.billingMode` and `canManageBilling`; legal capability uses a nonempty immutable document index rather than `legalBaseUrl`. Docs data loads index/reference first and page source lazily. Review changes and pin current public APIs before upgrading; independent package versions are not interchangeable.

## Optional analytics consent

Managed sites do not add analytics or advertising storage by default. If you
add trackers to your own frontend, you are responsible for obtaining appropriate
consent and stopping tracking when consent changes. The optional `FsConsentBanner`
remembers only an accepted or declined choice, without an identifier. Global
Privacy Control is treated as declined. The preferences button reopens the choice.

```tsx
import { useEffect } from "react";
import {
  FsConsentBanner,
  useAnalyticsConsent,
} from "@farthershore/farthershore-js/components";

export function Analytics({
  startYourAnalytics,
}: {
  startYourAnalytics: () => () => void;
}) {
  const [choice] = useAnalyticsConsent();
  useEffect(() => {
    if (choice !== "accepted") return;
    // Start your analytics here, only after acceptance.
    const stop = startYourAnalytics();
    return () => stop(); // Remove scripts and stop collection on withdrawal.
  }, [choice]);
  return <FsConsentBanner />;
}
```

Supply your analytics integration's start and cleanup functions. Keep essential
sign-in storage independent of this optional choice. The banner uses ordinary
keyboard-accessible buttons with browser focus indicators and no animation.
