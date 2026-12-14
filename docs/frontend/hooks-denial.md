# Denial recovery hooks

Canonical URL: https://docs.farthershore.com/frontend/hooks-denial

> Use typed errors to explain why a request failed, show the customer a next step and decide when to retry.

Read actual typed failures rather than predicting a successful request from UI state. Most hooks below import from `/react`; `useLimitHandler` imports from `/components`.

| Hook                                                                                         | Contract                                                                                                                             |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [`useLimitState(error)`](https://docs.farthershore.com/sdks/farthershore-js/use-limit-state.md)                              | `LimitFacet \| null`; memoized classification of a caught usage-limit denial, including reaction, retry safety and possible upgrade. |
| [`useCooldown({ retryAfterSeconds?, resetAt?, now? }?)`](https://docs.farthershore.com/sdks/farthershore-js/use-cooldown.md) | `{ secondsRemaining, active }`; relative retry-after wins over absolute Date/epoch-ms reset. Ticks after mount.                      |
| [`useRequestPrecheck()`](https://docs.farthershore.com/sdks/farthershore-js/use-request-precheck.md)                         | `{ blocked, remaining, resetAt }`; observed rate budget, unknown does not block.                                                     |
| [`useLimitStatus({ staleAfterMs? }?)`](https://docs.farthershore.com/sdks/farthershore-js/use-limit-status.md)               | `LimitStatus`: `advisory: true`, freshness, rate, lastDeny, concurrencySaturated, providerThrottled, cooldownUntil.                  |
| [`useUpgrade()`](https://docs.farthershore.com/sdks/farthershore-js/use-upgrade.md)                                          | `UseUpgradeResult`: `loading` and `resolve(error)` for a suitable plan target.                                                       |
| [`useLimitHandler()`](https://docs.farthershore.com/sdks/farthershore-js/use-limit-handler.md)                               | `{ report(error: LimitExceededError): void }`; no-op without an ancestor `FsLimitBoundary`.                                          |

`useUpgrade().resolve` only offers applicable quota/spend plan remedies. Permission denial is an administrator/access issue. Rate/concurrency/adaptive limits usually need bounded wait, reduced work or queueing; capacity can require releasing an object. A plan upgrade is not a universal fix. Managed `LimitNotice`, `UpgradePrompt` and `FsLimitBoundary` provide presentation alternatives.

## Observations expire

Rate budgets update after gateway responses, not continuously. A reset in the past does not necessarily clear `blocked` or `rate.saturated`. `useLimitStatus` freshness can also require a render/store event to update. Do not disable the only retry indefinitely based on those flags. Use a live bounded cooldown, label observations as advisory, then allow a fresh request to obtain the real decision. Unknown/stale observations are not zero allowance.

## Bounded retries

`retryWhileThrottled` is exported from the package root (`@farthershore/farthershore-js`) for safe reactive retry. Supply explicit finite `maxAttempts` and `maxDelayMs` appropriate to the action; it honors typed retry semantics. This helper exposes no signal/deadline option; cancellation must be enforced by the operation itself and does not interrupt its internal sleep. Never retry arbitrary writes or permission/quota failures merely because a request failed. Preserve a final visible failure after the bounded attempt, and offer a manual action only when repeating is safe. The [near-limit recipe](https://docs.farthershore.com/cookbook/custom-limit-banner.md) combines advisory state with an actual caught denial.

## Complete headless and Tailwind variants

Mount below the managed root and implement the usage route. This advisory banner deliberately does not disable product actions or offer an upgrade from a stale budget. `LimitNotice` and `FsLimitBoundary` address actual caught denials; the [near-limit recipe](https://docs.farthershore.com/cookbook/custom-limit-banner.md) combines observations with authoritative failures. Test unknown budget, elapsed reset and stale last denial; the countdown alone does not authorize another request.

The complete module exports two alternatives. Mount one: `HeadlessRateObservation` uses plain semantic HTML; `TailwindRateObservation` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import {
  useRequestPrecheck,
  useCooldown,
  useLimitStatus,
} from "@farthershore/farthershore-js/react";

function RateObservationView({ className }: { className?: string }) {
  const observation = useLimitStatus();
  const precheck = useRequestPrecheck();
  const cooldown = useCooldown({ resetAt: precheck.resetAt });
  return (
    <aside
      className={className}
      aria-label="Recent request allowance"
      aria-live="polite"
    >
      <p>Advisory request allowance: {precheck.remaining ?? "unknown"}.</p>
      <p>Observation: {observation.freshness}.</p>
      {precheck.blocked && cooldown.active ? (
        <p>Observed window resets in {cooldown.secondsRemaining} seconds.</p>
      ) : (
        <p>A new request will receive the current access decision.</p>
      )}
      <a href="/settings/usage">View consumption</a>
    </aside>
  );
}

export function HeadlessRateObservation() {
  return <RateObservationView />;
}
export function TailwindRateObservation() {
  return (
    <RateObservationView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```
