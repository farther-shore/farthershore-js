# Defaults, parts and flow hooks

Canonical URL: https://docs.farthershore.com/frontend/parts-and-flows

> Use a managed surface as is, rearrange its parts, or build your own markup on its flow hook.

Every managed surface in `@farthershore/farthershore-js` comes at three levels. Pick the one that matches how much of the markup you want to own; all three run the same flow, so permissions, plan access, confirm steps and error handling stay identical.

1. **The default component.** `<ApiKeysPanel />`, `<PlansTable />`, `<CancelSubscription />` and the rest render the whole surface with no props.
2. **The parts.** A namespace such as `ApiKeys`, `Plans` or `Cancel` from `/components` gives you every piece of that surface as its own component. Arrange them, drop the ones you do not want, restyle them, or swap their elements. The default component is itself one such arrangement.
3. **The flow hook.** A hook such as `useApiKeysFlow()` from `/react` returns the surface's state and actions with no markup at all, for fully custom UI. The same flow is available without React from `/flows` (`createApiKeysFlow` and its siblings).

## Level 1: the default component

```tsx check
import { ApiKeysPanel } from "@farthershore/farthershore-js/components";

export function KeysPage() {
  return <ApiKeysPanel />;
}
```

A default component needs no props under `FartherShoreRoot`. It checks the member's access, shows a plan prompt to a customer without a plan, and contains its own render failures. See [Root and data components](./components.md) for the full list.

## Level 2: parts you arrange

Put the parts you want under the namespace's `Root`. A part shows itself only when it applies (`ApiKeys.Reveal` while a new secret is on screen, `ApiKeys.Empty` when there are no keys, `ApiKeys.RevokeConfirm` while a revoke waits for confirmation), so an arrangement lists them all and never branches.

```tsx check
import { ApiKeys } from "@farthershore/farthershore-js/components";

export function CompactKeys() {
  return (
    <ApiKeys.Root className="keys-card">
      <ApiKeys.Reveal />
      <ApiKeys.ActionError />
      <header className="keys-card__head">
        <h2>Your keys</h2>
        <ApiKeys.CreateButton className="button button--primary">
          Create a key
        </ApiKeys.CreateButton>
      </header>
      <ApiKeys.Loading />
      <ApiKeys.Error />
      <ApiKeys.List>
        {(key) => (
          <ApiKeys.Row keyId={key.id}>
            <ApiKeys.Prefix />
            <ApiKeys.Status />
            <ApiKeys.RevokeButton render={<button className="link-danger" />} />
            <ApiKeys.RevokeConfirm />
          </ApiKeys.Row>
        )}
      </ApiKeys.List>
      <ApiKeys.Empty>No keys yet.</ApiKeys.Empty>
    </ApiKeys.Root>
  );
}
```

What every part accepts:

- **`Root`** runs the flow and provides it to every part below. It keeps the default component's guards: a contained notice when a part throws, the component's access check, and the plan prompt. You can replace each one (`crashed`, `denied`, `noPlan`) but not remove it. Pass `flow` to share one flow with a `useApiKeysFlow()` call elsewhere on the page, and `copy` to replace any default string.
- **`className`** is appended to the part's stable `.fs-*` class (some surfaces use `app-*` or `site-*` class hooks). The SDK ships no CSS: you style those classes, or your own.
- **`render`** swaps the element. Pass an element to clone the part's props onto, or a function `(props, state) => node`. Either way the part keeps its attributes, handlers and ref.
- **`children`** replaces a part's default text; list parts such as `ApiKeys.List` take a function that renders one item.
- **DOM props and a ref** are forwarded to the element.

Every part carries `data-slot="<feature>-<part>"` (for example `data-slot="api-keys-revoke-button"`) and its state as `data-*` attributes. A `true` state is the bare attribute, a string state its value, and a `false` state is absent. Style state with attribute selectors instead of tracking it yourself:

```css
[data-slot="api-keys-root"][data-status="loading"] {
  opacity: 0.6;
}
[data-slot="api-keys-revoke-button"][data-disabled] {
  cursor: not-allowed;
}
[data-slot="api-keys-row"][data-confirming] {
  outline: 1px solid currentColor;
}
```

The parts, their `data-slot` names and their state attributes are a published contract (`parts-contract.json` in the package). A part used outside its `Root` throws a configuration error naming the root it needs. A control the member may not use is disabled, exactly as in the default component.

## Level 3: the flow hook

The flow hook returns the snapshot plus `actions`, the `flow` itself and the resolved `copy`. `can` says, per action, whether the member may run it (fail-closed); `pending` is the action in flight (one at a time); `confirming` is an action waiting for `actions.confirm()` or `actions.cancel()`; `errors.action` is the last failure in public words. Nothing is returned while the member has no access or no plan: check `access` first.

```tsx check
import { useApiKeysFlow } from "@farthershore/farthershore-js/react";

export function MyKeys() {
  const keys = useApiKeysFlow();
  if (keys.access === "noPlan") return <a href="/plans">Choose a plan</a>;
  if (keys.access === "denied") return null;
  if (keys.revealed) {
    return (
      <p>
        Copy it now: <code>{keys.revealed.secret}</code>
        <button type="button" onClick={() => keys.actions.dismissReveal()}>
          Done
        </button>
      </p>
    );
  }
  return (
    <ul>
      {keys.data.keys.map((key) => (
        <li key={key.id}>
          {key.displayLabel}
          {keys.confirming?.id === key.id ? (
            <>
              <button type="button" onClick={() => keys.actions.confirm()}>
                Revoke
              </button>
              <button type="button" onClick={() => keys.actions.cancel()}>
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!keys.can.revoke || keys.pending !== null}
              onClick={() => keys.actions.revoke({ keyId: key.id })}
            >
              Revoke
            </button>
          )}
        </li>
      ))}
      <li>
        <button
          type="button"
          disabled={!keys.can.create || keys.pending !== null}
          onClick={() => keys.actions.create()}
        >
          New key
        </button>
      </li>
      {keys.errors.action ? (
        <li role="alert">{keys.errors.action.message}</li>
      ) : null}
    </ul>
  );
}
```

Actions never reject: a refused or failed action resolves with its error, which also lands in `errors.action`. A custom surface built on the hook must still sit behind the same access policy as the default; see [permission gates](./permission-gates.md).

`useFlow`, `useFlowAccess` and `useScopedFlow` from `/react` connect any flow from `/flows` to React yourself: `useFlowAccess("<component id>")` builds the access a flow reads, `useScopedFlow` owns one flow per business and organization, and `useFlow` subscribes to its snapshot.

## Every surface

The Flow column lists the factory to import for a UI without React. For plans and checkout, use `import { createPlansFlow } from "@farthershore/farthershore-js/flows"`.

| Surface                    | Default component                                                        | Parts                      | Flow hook                         | Flow                            |
| -------------------------- | ------------------------------------------------------------------------ | -------------------------- | --------------------------------- | ------------------------------- |
| API keys                   | `ApiKeysPanel`                                                           | `ApiKeys`                  | `useApiKeysFlow`                  | `createApiKeysFlow`             |
| Team, invitations, accept  | `FsTeam`, `TeamPanel`, `FsInviteMembers`, `FsAcceptInvite`               | `Team`                     | `useTeamFlow`                     | `createTeamFlow`                |
| Plans and checkout         | `PlansTable`, `PricingPlanCard`, `UpgradePrompt`, `FsOnboardingPlanRail` | `Plans`                    | `usePlansFlow`                    | `createPlansFlow`               |
| Cancel subscription        | `CancelSubscription`                                                     | `Cancel`                   | `useCancelFlow`                   | `createCancelFlow`              |
| Usage                      | `UsageCard`, `FsUsageSummary`, `FsUsageEvents`, `MeterUsageRows`         | `Usage`                    | `useUsageFlow`                    | `createUsageFlow`               |
| Usage limits               | `FsUsageLimits`                                                          | `UsageLimits`              | `useUsageLimitsFlow`              | `createUsageLimitsFlow`         |
| Balance                    | `BalanceCard`, `BalanceView`                                             | `Balance`                  | `useBalanceFlow`                  | `createBalanceFlow`             |
| Bill preview               | `BillPreviewCard`, `BillPreviewView`                                     | `BillPreview`              | `useBillPreviewFlow`              | `createBillPreviewFlow`         |
| Billing summary            | `BillingSummary`                                                         | `Billing`                  | `useBillingSummaryFlow`           | `createBillingSummaryFlow`      |
| Roles                      | `FsAccessControl`, `FsRoleEditor`                                        | `AccessControl`            | `useAccessControlFlow`            | `createAccessControlFlow`       |
| Member roles               | `FsMemberRoles`                                                          | `MemberRoles`              | `useMemberRolesFlow`              | `createMemberRolesFlow`         |
| Request access             | `FsRequestAccess`                                                        | `RequestAccess`            | `useRequestAccessFlow`            | `createRequestAccessFlow`       |
| Access requests inbox      | `FsAccessRequestsInbox`                                                  | `AccessRequests`           | `useAccessRequestsInboxFlow`      | `createAccessRequestsInboxFlow` |
| Component access           | `FsComponentAccessPanel`                                                 | `ComponentAccess`          | `useComponentAccessFlow`          | `createComponentAccessFlow`     |
| Audit log                  | `AuditLogTable`                                                          | `AuditLog`                 | `useAuditLogFlow`                 | `createAuditLogFlow`            |
| Legal footer and documents | `FsFooter`, `LegalDocument`, `LegalIndex`, `DocsLegal`                   | `Legal`                    | `useLegalSite`                    | none                            |
| Legal consent              | `LegalConsentGate`                                                       | `LegalConsent`             | `useLegalConsentFlow`             | `createLegalConsentFlow`        |
| Data export                | `FsCustomerDataExport`                                                   | `Account.DataExport`       | `useDataExportFlow`               | `createDataExportFlow`          |
| Data erasure               | `FsCustomerDataErasure`                                                  | `Account.Erasure`          | `useDataErasureFlow`              | `createDataErasureFlow`         |
| Email preferences          | `FsNotificationPreferences`                                              | `Account.EmailPreferences` | `useEmailPreferencesFlow`         | `createEmailPreferencesFlow`    |
| Subscriber status          | `FsSubscriberStatus`                                                     | `SubscriberStatus`         | `useSubscriberStatusPresentation` | none                            |
| Profile                    | none (`<Profile.Root />`)                                                | `Profile`                  | none                              | none                            |
| Organization switcher      | `OrgSwitcher`                                                            | `OrgSwitch`                | none                              | none                            |
| Rate limit                 | `RateLimitDisplay`                                                       | `RateLimit`                | none                              | none                            |
| Resource limits            | `ResourceLimitUsageCard`                                                 | `ResourceLimits`           | none                              | none                            |
| Access denied              | `AccessDenied`                                                           | `AccessDenial`             | none                              | none                            |
| Trial                      | `TrialBanner`                                                            | `Trial`                    | none                              | none                            |
| Environment banner         | `FsEnvironmentBanner`                                                    | `EnvironmentBanner`        | none                              | none                            |

The organization switcher's class hooks are `fs-org-switch*` (renamed from `app-orgswitch*` in 0.47.0); update any styles that target the old names.

`useBillingSummaryFlow`, `useLegalSite`, `useLegalConsentFlow`, `useDataExportFlow`, `useDataErasureFlow`, `useEmailPreferencesFlow` and `useSubscriberStatusPresentation` are exported from `/components`; the other flow hooks from `/react`. Exact signatures are on each symbol's reference page.

## What your customer app must include

A customer app has to give your customers every piece your business needs. Five rules decide which pieces those are:

- **What you sell decides what must be reachable.** A product that meters usage shows the customer's usage. A paid plan shows the plan the customer is on, a way to reach invoices and the payment method, and a way to cancel. A product customers call with API keys shows their keys. Because customers sign in, the app also lets them download their data, delete it, and choose which emails they get.
- **Anything a customer can create, they can see and remove.** A control that creates an API key comes with the key list, and a key list comes with revoke. The same holds for service accounts, team invitations, team members, roles and usage limits.
- **A button that asks first comes with its confirm step.** `<ApiKeys.RevokeButton />` does not revoke when clicked: it opens a confirm step that `<ApiKeys.RevokeConfirm />` shows. If you place such a button yourself, place its confirm part beside it, or your customer is left on a step nothing shows. This covers revoking an API key, `<ApiKeys.RotateButton confirm />`, revoking a service account or an invitation, removing a member, deleting a role, and `<Cancel.Trigger />` (with `<Cancel.ConfirmButton />`). A part written without children already includes both.
- **A button that makes a new secret comes with the place that shows it.** A new API key's secret is shown once, by `<ApiKeys.Reveal />`; the key list shows only its prefix. If your keys page can create or rotate a key, or create or rotate a service account, place `<ApiKeys.Reveal />` inside the same `<ApiKeys.Root>`, or your customer gets a key they can never copy. This holds whether you place the button yourself (`<ApiKeys.CreateButton />`, `<ApiKeys.RotateButton />`, `<ApiKeys.ServiceAccountCreateButton />`, `<ApiKeys.ServiceAccountRotateButton />`) or leave a part without children that includes it (`<ApiKeys.List />` and `<ApiKeys.Row />` include rotate, `<ApiKeys.ServiceAccountForm />` includes create, `<ApiKeys.ServiceAccountsList />`, `<ApiKeys.ServiceAccount />` and `<ApiKeys.ServiceAccountActions />` include rotate). `<ApiKeysPanel />` already has it. If you show the secret in your own element, mark it `data-fs-satisfies="key-reveal"` and its copy button `data-fs-satisfies="key-reveal-copy"`.
- **Approving a request comes with the list of service accounts.** Approving a request can activate a service account, so your customers need to see and revoke their service accounts. If your page can approve requests, with `<ApiKeys.ApproveButton />` or with `<ApiKeys.Approvals />`, `<ApiKeys.ApprovalsList />` or `<ApiKeys.Approval />` written without children, place `<ApiKeys.ServiceAccountsList />` in your app too. Approving a request for a new service account also shows its secret once, so a page that approves new accounts needs `<ApiKeys.Reveal />`. The check asks for it when the account list has a rotate button (the default list does), and not on a page whose list you lay out yourself without one, since that page may only approve permission changes: add `<ApiKeys.Reveal />` there yourself if new accounts are approved on it.

A piece is provided by the part that renders it (`<ApiKeys.RevokeButton />`), by a default component or a part written without children that includes it (`<ApiKeysPanel />`, `<ApiKeys.Row />`), or by your own element marked with the piece's name:

```tsx
export function UsagePage({
  rows,
}: {
  rows: { name: string; used: number }[];
}) {
  return (
    <section data-fs-satisfies="usage-view">
      {rows.map((row) => (
        <p key={row.name}>
          {row.name}: {row.used}
        </p>
      ))}
    </section>
  );
}
```

`data-fs-satisfies` is your statement that your own code does the job, and it is taken at your word. It counts as an attribute of an element in your code, not as text inside a string or a comment. A part written without children stops counting for what it includes once you replace its content, with a `children` prop or a `render` that plainly leaves the content out (`render={() => null}`). The piece names, the parts that provide each one and the rules between them are the `dependencies` section of the SDK's `parts-contract.json`.

### What the check is for

The check exists to catch an honest omission before your customers find it: a button that creates an API key with no way to revoke one, a metered product with no usage view. It is not an audit of your code, and it is not proof against leaving a piece out on purpose: since `data-fs-satisfies` is taken at your word, you can always tell it your own code does the job.

So it reads your source and, where it cannot tell what a piece of code means, it does not get in your way:

- **What it reads.** Parts and components imported from `@farthershore/farthershore-js` (by name, renamed, or as a namespace) and used as a tag or passed as a value; a simple rename in the same file (`const K = ApiKeys`, `const { List } = ApiKeys`, with or without a type); the same names passed on by your own files through a relative import (`export { ApiKeys } from …`, `export *`, a default export); and `data-fs-satisfies`.
- **What it ignores.** TypeScript types (`React.ComponentProps<typeof ApiKeys.Row>`, `import type`), strings, comments, and anything imported through a path alias such as `@/components/ui`, a package, `require` or a dynamic `import()`. These provide nothing and require nothing. A part you reach only that way is not seen: import it by a relative path, or mark your element.
- **What it never does.** It never refuses code because it could not follow it. A build is refused for a piece that is missing, or for source that could not be read at all: a file over 5 MB, more than 10,000 source files, or a file that nests elements more than 512 deep. Each refusal names the file or the limit and what to do.

If the check reports a piece you do provide, mark the element that provides it with `data-fs-satisfies="<piece>"` and push again.

`farthershore validate` checks this on your machine and names each missing piece with its fix. The build checks again when you push a customer app you have edited: it reads the source files under `frontend/src` as your build leaves them, so files your build generates there count (not tests or installed packages; if your build removes the folder, the files are read as they are in the commit you pushed) and, when a required piece is missing, refuses the build with `FRONTEND_DEPENDENCY_MISSING`. Nothing is published and what is live stays live. The reason and one entry per missing piece appear in `farthershore frontend status` (and `fs_frontend_status`), on the commit's GitHub check, and in the failed-production-build email. Add the piece, or mark your own element, then push again.

## Required notices

Some text must be shown whenever its action is offered: a plan's purchase terms beside the button that buys it, and what cancelling does beside the button that cancels. The parts make that the default, so a rearrangement cannot drop it by accident.

- **Purchase notices travel with the purchase button.** `Plans.CheckoutButton`, `Plans.ChangeButton` and `Plans.StartButton` render the plan's purchase notice just before themselves unless a `Plans.PurchaseNotice` for that plan is placed under the same root. Place `Plans.PurchaseNotice` yourself to choose where it goes.
- **The cancellation consequence travels with cancel.** `Cancel.ConfirmButton` renders `Cancel.Consequence` just before itself unless one is placed in the dialog.
- **Opting out is explicit.** Only `purchaseNotice="shown-elsewhere"` on a purchase button, or `consequence="shown-elsewhere"` on `Cancel.ConfirmButton`, drops the notice. Use it only when you present the same terms your own way, for example on a checkout page you laid out yourself:

```tsx check
import { Plans } from "@farthershore/farthershore-js/components";

export function PlanCards() {
  return (
    <Plans.Root>
      <Plans.Grid>
        {(offer) => (
          <Plans.Card planId={offer.id}>
            <Plans.Name />
            <Plans.Price />
            <Plans.Features />
            {/* Placed here, so the button does not add a second copy. */}
            <Plans.PurchaseNotice />
            <Plans.CheckoutButton />
          </Plans.Card>
        )}
      </Plans.Grid>
    </Plans.Root>
  );
}
```

Other surfaces a site must show register themselves while rendered: the legal footer (`seller-details`, `legal-links`, `cookie-notice-link`, `accessibility-link`), the account entries for a signed-in customer (`data-export-entry`, `data-erasure-entry`, `email-preferences-entry`), the cancel entry while the customer has a subscription (`cancel-entry`, registered by `Cancel.Trigger`), and the team invite form's collection notice. A surface you present your own way can be declared with `<RequiredSurfaceOptOut surfaces={["cookie-notice-link"]} />` from `/react`; it is then reported as opted out instead of missing.

### The development report

A development build logs each page's missing required surfaces once with `console.warn`. A gap is reported, never enforced: nothing is blocked in production. To show the report in your own development tooling, `useRequiredSurfaceReport()` returns `{ page, site }`, each with `missing` and `optedOut` lists; `useRequiredSurfaces()` returns every surface registered right now. Parts register through `useRequiredSurface` and report what applies to the viewer through `useRequiredSurfaceFacts`; a custom surface that stands in for a required one can call `useRequiredSurface("<surface id>")` itself.

Call `testAccountPage(AccountPage)` from your test file with the component your customers use. The test renders it with the SDK’s test provider and checks its required surfaces.

```tsx
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  createMockFartherShoreClient,
  expectRequiredSurfaces,
  FartherShoreTestProvider,
  getRequiredSurfaceReport,
} from "@farthershore/farthershore-js/test-utils";
import type { ComponentType } from "react";

export function testAccountPage(AccountPage: ComponentType) {
  it("the account page shows every required surface", () => {
    render(
      <FartherShoreTestProvider client={createMockFartherShoreClient()}>
        <AccountPage />
      </FartherShoreTestProvider>,
    );
    expect(
      getRequiredSurfaceReport({ signedIn: true, scope: "page" }).missing,
    ).toEqual([]);
    expectRequiredSurfaces({
      signedIn: true,
      scope: "page",
      allowOptOut: false,
    });
  });
}
```

`expectRequiredSurfaces` throws a configuration error listing what is missing (and, with `allowOptOut: false`, what is opted out). The default `scope: "site"` checks everything rendered since the provider mounted against the whole set; `scope: "page"` checks one page, where a group (the legal footer, the account entries) applies once one of its surfaces is on the page. Pass `expected: ["purchase-notice"]` on a checkout page to require the purchase notice too. `evaluateRequiredSurfaces` in `/flows` is the same check as a pure function over a snapshot.
