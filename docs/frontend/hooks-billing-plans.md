# Plans, billing and exact money

Canonical URL: https://docs.farthershore.com/frontend/hooks-billing-plans

> Present eligible offers, follow checkout results and reconcile enrollment.

Import these hooks from `/react`; use the [component policy](./hooks-permissions.md) matching the surface you replace. Plan choice, subscription cancellation, invoice payment, restoration and funding have different authority.

| Hook                                                                                        | Return and actions                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [`usePlans()`](https://docs.farthershore.com/sdks/farthershore-js/use-plans.md)                                             | `AsyncResult<Plan[]>` plus `subscribe(SubscribeInput)` and `startOnboarding(input?)`. Catalog is bootstrap-backed.                    |
| [`useMe({ organizationId? }?)`](https://docs.farthershore.com/sdks/farthershore-js/use-me.md)                               | `AsyncResult<SubscriberContext \| null>`: lifecycle, available plans, scheduled transition, pinned display. Null can mean onboarding. |
| [`usePinnedPlan()`](https://docs.farthershore.com/sdks/farthershore-js/use-pinned-plan.md)                                  | `{ plan: Plan \| null \| undefined }`; no loading/error flags. Read `useMe` alongside it when you need those states.                  |
| [`useBilling()`](https://docs.farthershore.com/sdks/farthershore-js/use-billing.md)                                         | `AsyncResult<Subscription \| null>` plus `openBillingPortal`, `cancel`, `addFunds`, `restore`, `changePlan`.                          |
| [`useBillPreview()`](https://docs.farthershore.com/sdks/farthershore-js/use-bill-preview.md)                                | `AsyncResult<BillPreview>`; server-rated current-window money and disclosure.                                                         |
| [`useBalances()`](https://docs.farthershore.com/sdks/farthershore-js/use-balances.md)                                       | `AsyncResult<UnitBalances>`; what is left per usage unit, exact or (opaque plans) as a share; `source: "estimate"` may lag.           |
| [`useReconcileAfterCheckout(options?)`](https://docs.farthershore.com/sdks/farthershore-js/use-reconcile-after-checkout.md) | `reconciling`, `settled`, `finished`, `subscriber`, `error`, `retry()`; bounded checkout-return reconciliation.                       |

## Choose an offer

Use `useMe().data.availablePlans` (from `/me`) for subscriber eligibility and `currentPlan`/pinned compiled identity for enrollment. `usePlans` is the catalog, not proof a customer can choose every plan. Send `compiledPlanId: plan.id`, never the display name or plan key. For explicit price consent, read `fs.plans.getPlanOffers()` and pass that offer's `offerFingerprint`. A stale price fails with `FartherShorePlanOfferChangedError`; refetch and re-present the new price rather than silently accepting it.

`subscribe()` returns `{ url?, subscriber?, checkoutAttemptId?, autoApiKey?, autoApiKeyError? }`: paid checkout uses `url`. `startOnboarding()` uses `checkoutUrl`; omitting its plan asks for the declared zero-price plan. Free inline activation can succeed while initial key creation fails; preserve that partial-success error. Keep any returned secret transient.

## Follow the actual billing result

`openBillingPortal({ returnUrl? })` returns `{ url }`. `addFunds({ amountCents, successUrl?, cancelUrl? })` returns `{ checkoutUrl }`; opening it does not mean funds arrived. `changePlan({ compiledPlanId })` may return `checkoutUrl` or `portalRedirect`; navigate when present, otherwise show returned inline/scheduled state. `cancel({ reason? })` distinguishes immediate free cancellation from scheduled paid cancellation. `restore()` reverses a supported cancellation.

Billing mutations generally initiate a refetch without waiting for its commitment. Add-funds does not refetch because checkout has not completed. Do not show enrollment or balance success simply because the browser returned from a redirect.

## Reconcile checkout return

Mount `useReconcileAfterCheckout({ enabled })` on the intended return route. It calls the public bounded reconciliation helper and adds `retry`. The hook owns its `AbortController` and stops its attempt on cleanup or disable; a caller-provided signal is overwritten, so do not rely on external-signal cancellation through this hook. Render `reconciling` while waiting; `finished` means the bounded attempt ended, while `settled` says the expected subscription reached settlement. A finished unsettled result is not active enrollment. Show error/retry and preserve the return context. The managed root also handles readiness; the hook is useful for explicit return-page presentation.

## Exact, permission-aware amounts

`BillPreview` is a discriminated union on `disclosure`. Transparent previews carry rated windows/totals and nanodollar allowance values; opaque previews carry permitted allowance shape only. Nanodollar fields are decimal strings. Use `format.formatNanos`, never `Number()`, floating-point arithmetic, or a derived client invoice. `BillPreviewCard` fetches; `BillPreviewView` requires `preview` and is a presenter, so its caller must authorize the data.

For a cohesive product, make current allowance visible next to the task; provide applicable plan, payment, funding and recovery paths in settings. Do not add funding to a model that does not support it, or turn permission denial into an upsell. See the [pricing](https://docs.farthershore.com/cookbook/custom-pricing-table.md) and [usage](https://docs.farthershore.com/cookbook/custom-usage-dashboard.md) recipes.

## Complete headless and Tailwind variants

Mount below the managed root and implement both linked settings routes. `BillingSummary` is the managed counterpart; this read-only summary never claims null enrollment is a successful plan selection. The [pricing recipe](https://docs.farthershore.com/cookbook/custom-pricing-table.md) supplies eligible offers, separate purchase authority, transition routing, redirects and reconciliation. Test no-plan, pinned historical version and failed enrollment reads.

The complete module exports two alternatives. Mount one: `HeadlessCurrentPlan` uses plain semantic HTML; `TailwindCurrentPlan` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useMe, usePinnedPlan } from "@farthershore/farthershore-js/react";
import { useComponentGate } from "@farthershore/farthershore-js/components";

function CurrentPlanRead() {
  const me = useMe();
  const { plan } = usePinnedPlan();
  if (me.isLoading) return <p aria-busy="true">Loading enrollment…</p>;
  if (me.error)
    return (
      <>
        <p role="alert">Enrollment unavailable.</p>
        <button onClick={() => void me.refetch()}>Retry enrollment</button>
      </>
    );
  return plan ? (
    <>
      <h2>{plan.name}</h2>
      <p>Your enrolled plan version.</p>
      <a href="/settings/billing">Manage billing</a>
    </>
  ) : (
    <>
      <p>No pinned plan is available.</p>
      <a href="/settings/plans">Review eligible plans</a>
    </>
  );
}
function CurrentPlanView({ className }: { className?: string }) {
  const gate = useComponentGate("billing_summary");
  return (
    <section className={className} aria-label="Current plan">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <CurrentPlanRead />
      ) : (
        <p>Plan details are unavailable for this role.</p>
      )}
    </section>
  );
}

export function HeadlessCurrentPlan() {
  return <CurrentPlanView />;
}
export function TailwindCurrentPlan() {
  return (
    <CurrentPlanView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
