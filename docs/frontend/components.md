# Root and data components

Canonical URL: https://docs.farthershore.com/frontend/components

> Embed managed account and billing components in your own application and supply the props each component requires.

The `/components` entrypoint supplies the managed root, account/access/commerce surfaces and presentation primitives. Use them inside your product's visual hierarchy: a document workspace can show a contextual allowance, a custom document editor and managed billing settings. The SDK ships no CSS entrypoint and no application router; the host owns layout, navigation, design tokens and styling of `.fs-*` and applicable `app-*` markup.

## Mount the managed root once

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
          <h1>Your documents</h1>
          <p>Your application owns this primary task area.</p>
          <UsageCard />
        </main>
        <aside aria-label="Account">
          <BillingSummary />
        </aside>
      </SignedIn>
    </FartherShoreRoot>
  );
}
```

The root requires `client` and `children`. It composes provider, bootstrap, managed auth, customer readiness, payment recovery, legal consent, crash handling and optional shell/environment badge. It does not render a sign-in form implicitly. Keep payment recovery reachable even for a suspended customer; do not rebuild readiness from catalog labels.

`FartherShoreProvider` from `/react` accepts client or config at runtime and children, and automatically mounts `OrganizationProvider`. A bare provider has no managed auth/readiness/recovery. `FsBootGate` needs a provider above it and children; it only resolves boot data. Use that lower layer only when deliberately supplying the missing capabilities.

Root options include `splash`, `renderError`/`renderCrash` renderers, `envBadge`, `skipAppShell`, `skipAuth`, `skipBootGate` and local sign-in configuration. On hosted portals, managed auth remains mandatory: `skipAuth` and local auth overrides do not replace it. `splash` controls the shared pre-app pending view. Bypassing bootstrap means children can mount before resolution; `useBoot` then needs an explicitly supplied `BootCtx`.

## Self-fetching surfaces

These can mount with no explicit data props under the proper managed context. Their applicability still depends on your business model and permissions.

| Journey                        | Components                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| Eligible choice and onboarding | `PlansTable`, `FsOnboardingPlanRail`, `FsChoosePlanPrompt` (requires `href`).                |
| Consumption and money          | `UsageCard`, `BillingSummary`, `BillPreviewCard`.                                            |
| Personal credentials           | `ApiKeysPanel`; pass `choosePlanHref` for no-plan recovery.                                  |
| Team and account settings      | `TeamPanel`, `FsAccessControl`, `FsNotificationPreferences`, `AuditLogTable`, `OrgSwitcher`. |
| Lifecycle                      | `FsSubscriberStatus`, `TrialBanner`, `CancelSubscription`.                                   |
| Documentation                  | `BusinessDocs`, `LegalIndex`, and `LegalDocument` (with its required `kind` prop).           |

Signed-in customers can enter without a plan. The root does not render a plan picker; it can auto-enroll the declared free plan when available. Mount a plan route intentionally and link `FsChoosePlanPrompt href` and key `choosePlanHref` to it. Paused customers need recovery, not an invented purchase action. A catalog or checkout response alone is not enrollment proof.

## Required-prop renderers and presenters

| Component              | Required inputs                              | Responsibility                                                 |
| ---------------------- | -------------------------------------------- | -------------------------------------------------------------- |
| `ResourcesPanel`       | `resourceName: string`                       | Resource CRUD; optional makePayload must match actual schema.  |
| `PricingPlanCard`      | `plan`, `featured`, `action`                 | Plan presenter; host supplies real action.                     |
| `FsUsageSummary`       | `plan: Plan \| null`, `meters`, `summary`    | Gated hook-fed summary; it does not fetch these values.        |
| `FsUsageEvents`        | `events: UsageEvent[] \| null`, `emptyState` | Gated hook-fed activity; host supplies pending/range state.    |
| `MeterUsageRows`       | `rows: MeterUsageRow[]`                      | Usage-row presentation.                                        |
| `BillPreviewView`      | `preview: BillPreview`                       | Pure presentation; caller must authorize its data.             |
| `BusinessApiReference` | `document`                                   | Renders the supplied OpenAPI document.                         |
| `RequestScopedFsAuth`  | `organizationId: string \| null`, `children` | Target-specific auth projection; pair matching data overrides. |

See [exact component signatures](https://docs.farthershore.com/generated/frontend-sdk/components.md) for callbacks and optional props. To change a managed surface's layout, arrange its parts instead of replacing it: `<Plans.Root>` with `<Plans.Grid>{(offer) => …}</Plans.Grid>` for custom plan cards, `<Usage.Rows>` with a function for custom usage rows, and the `Billing` parts for a custom billing summary. Parts keep the real actions, permissions and required notices, so a customized card has no dead buttons. See [defaults, parts and flow hooks](./parts-and-flows.md).

## Preserve policy and data meaning

Managed component policy ids self-gate where specified. Presentation primitives and several inline summaries deliberately do not provide a complete page authorization boundary. Resolve the matching policy on custom replacements and gate per-action writes: invoice payment, restore, plan change, create/rotate/revoke, member grants and usage-rule edits are distinct.

`UsageCard` is recent usage, not a settled invoice. A snapshot may be bounded and `exact: false`. Use server bill preview for money, format decimal-string nanos exactly, and preserve transparent/opaque disclosure. Never infer a charge by multiplying sampled usage or an allowance label.

For an actual denied request use `LimitNotice` or applicable `UpgradePrompt`; permission denial is access guidance. For a supported refill call `useBilling().addFunds`, follow `checkoutUrl` and reconcile the return. Do not expose funding on unsupported models.

## Initial prepaid purchase and later refill

Initial prepaid plan purchase is handled by `PlansTable` or `FsOnboardingPlanRail` through `fs.plans.subscribe()` / `fs.plans.startOnboarding()`. A later refill is a subscriber-owned refill control calling `fs.billing.addFunds({ amountCents })`; it is not a builder CLI purchase. Follow its `checkoutUrl`, then confirm funding after return. Render it only for the supported funding model and applicable payment permission. See [prepaid credits](https://docs.farthershore.com/cookbook/prepaid-credits.md#add-the-subscriber-refill-control).

## Next steps

[React hooks](./react-hooks.md) support fully custom sections; [testing](./testing.md) covers errors, permissions, scope changes and disclosure.
