# Access-aware product UI

Canonical URL: https://docs.farthershore.com/frontend/access-aware-ui

> Keep identity, permission, commercial access and observed limits distinct.

A customer can be blocked for several reasons. Preserve the difference so the product offers the right action, rather than a generic upgrade screen.

| Axis              | Question                                                                              | UI response                              | Security boundary                   |
| ----------------- | ------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------- |
| Authentication    | Is there a current subscriber session?                                                | sign in                                  | session validation                  |
| Member permission | May this member perform the action?                                                   | hide, disable, or request access         | gateway route permission            |
| Plan/subscription | Does the subscriber's pinned plan grant the route and is access active?               | choose/upgrade/repair subscription       | gateway plan and subscription check |
| Dynamic limit     | Is this request within quota, rate, capacity, concurrency, funds, or adaptive limits? | retry, reduce, queue, top up, or upgrade | gateway admission decision          |

## Mount only when the surface is allowed

```tsx check
import {
  PermissionGate,
  RequireAuth,
} from "@farthershore/farthershore-js/components";

export function ReportsRoute({
  children,
}: {
  children: import("react").ReactNode;
}) {
  return (
    <RequireAuth fallback={<p>Sign in to read reports.</p>}>
      <PermissionGate permission="reports:read" mode="denied">
        {children}
      </PermissionGate>
    </RequireAuth>
  );
}
```

The managed auth context has both loaded and authzLoaded; signed-in alone does not mean permissions settled. A component replacement should use its component policy, including subscriber customizations and server floors, not only a bare read permission. Gate mutation buttons separately and honor read-only context.

Only retry when the denial says the request is retry-safe, and cap the number
of attempts. Retrying does not fix a quota, funds, or capacity limit.

Catch typed errors from the SDK call. A `LimitExceededError` can drive `LimitNotice`; `useLimitState(error)` resolves its facet. `useUpgrade().resolve(error)` only recommends applicable quota/spend plans. A permission failure never becomes a paid upsell: offer [`RequestAccessButton`](./permission-gates.md) with the permission the error names. Keep pending/error text near the task and preserve any requested change/retry delay. Do not erase the draft on a failed save.

`useLimitStatus`, `useRouteRateLimit` and `useRequestPrecheck` are advisory snapshots. Unknown/stale is not zero capacity. A zero remaining budget can persist after reset, so a live bounded cooldown must release any disabled retry. `retryWhileThrottled` only repeats classified retry-safe failures and should have finite attempts/waits.

## Keep product and commercial journeys coherent

For metered products, show consumption/allowance beside the task and provide a discoverable detail page. Use bill preview for server-rated money, decimal-string exact formatting and transparent/opaque disclosure. Never replace read failure with $0 or expose hidden opaque amounts in exports.

Plan choice uses eligible offers and compiled ids. Checkout redirects are not enrollment/funding proof; reconcile return and show finished/settled/error/retry accurately. Keep payment recovery reachable while access is suspended. Do not require a literal generic billing panel when a bespoke UI preserves these capabilities.

Scope every read and result to the selected organization; `useReadScope` makes selection reactive. Clear prior private content on a target change, pair request-local data/auth overrides and guard late writes. Hidden controls are never a substitute for backend record tenancy and live authorization.

Follow the [six custom recipes](https://docs.farthershore.com/cookbook/custom-pricing-table.md) and [testing workflow](./testing.md) for concrete composition and proof boundaries.
