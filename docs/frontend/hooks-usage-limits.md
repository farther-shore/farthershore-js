# Usage, allowances and limits

Canonical URL: https://docs.farthershore.com/frontend/hooks-usage-limits

> Separate consumption snapshots, granted limits, stored preferences and observations.

Import these hooks from `/react`. The active organization determines the subscriber reads. Render counters beside the primary product task and link to deeper activity/settings only where the business model needs them.

| Hook                                                                        | Exact result family and meaning                                                                                                     |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [`useUsage(range?)`](https://docs.farthershore.com/sdks/farthershore-js/use-usage.md)                       | `AsyncResult<UsageData>`: summary, meterLabels, events, billingBasis, exact, sampledEvents, periodStart/end, usagePolicy.           |
| [`useUsageSummary(range?)`](https://docs.farthershore.com/sdks/farthershore-js/use-usage-summary.md)        | Same result type, requests the snapshot without events; counter can load independently of activity.                                 |
| [`useUsagePolicy(range?)`](https://docs.farthershore.com/sdks/farthershore-js/use-usage-policy.md)          | Alias over `useUsage`; advisory `usagePolicy` can be null.                                                                          |
| [`usePinnedUsageRows(range?)`](https://docs.farthershore.com/sdks/farthershore-js/use-pinned-usage-rows.md) | `{ rows: MeterUsageRow[], loading: boolean, error: Error \| null }`; combines usage, subscriber pinned display and business labels. |
| [`useUsageLimits()`](https://docs.farthershore.com/sdks/farthershore-js/use-usage-limits.md)                | `AsyncResult<UsageLimit[]>` plus `create(input)`, `update(limitId,input)`, `remove(limitId)`; walks all returned pages.             |
| [`useEntitlements()`](https://docs.farthershore.com/sdks/farthershore-js/use-entitlements.md)               | `AsyncResult<EntitlementSnapshot>` from pinned subscriber plan; signed-out maps can be empty.                                       |
| [`useResourceLimitUsage()`](https://docs.farthershore.com/sdks/farthershore-js/use-resource-limit-usage.md) | `AsyncResult<ResourceLimitUsageMap>`: per-resource limit and current live count. No subscription yields an empty map.               |
| [`useRouteRateLimit()`](https://docs.farthershore.com/sdks/farthershore-js/use-route-rate-limit.md)         | `RateLimitSnapshot \| null`: observed remaining/resetAt from recent product-route responses; SSR snapshot is null.                  |

`range` is `{ from?: string; to?: string }`. Changes refetch. Summary keys are meter identities; use returned `meterLabels`, not a hard-coded reinterpretation of meter ids. Label `billingBasis === "requests"` as requests and a weighted basis as usage units. Show returned period bounds and whether totals are exact or bounded/approximate. An empty event sample and a failed sample are different states.

## Quantity is not money

A usage snapshot is not a settled bill. Do not sum events or multiply labels into a customer charge. Read money through `useBillPreview()` and preserve its disclosure union. Opaque plans must never reveal usage rates, monetary usage totals or hidden amounts in DOM, CSV, tooltips or analytics. [Custom usage dashboard](https://docs.farthershore.com/cookbook/custom-usage-dashboard.md) keeps counters, activity and money failures independent.

`usePinnedUsageRows` follows the subscriber's pinned plan, rather than a newer catalog's allowances. It uses `loading`, not `isLoading`. Render its error before an empty row list. `FsUsageSummary` and `FsUsageEvents` are hook-fed gated renderers with required props; `UsageCard` fetches its own data.

## Different limit concepts

Subscriber usage-limit rules constrain supported actor quantities/windows. Gate create, update and delete with their respective `usage_limit:*` permissions as well as the `usage_limits` component policy. Successful mutations await authoritative list refetch commitment; the refetch result can still contain an error.

Plan entitlements, inventory counts, funded balances and account blocks are distinct controls. Inventory such as seats does not imply seat-based billing.

Observed budgets are stale-prone and can be unknown. A zero remaining value with an elapsed reset can remain in the store; never disable the only retry indefinitely from that observation. The actual route response is authoritative. See [denial recovery](./hooks-denial.md).

## Complete headless and Tailwind variants

Mount below the managed root; `UsageCard` is the managed counterpart. This counter never converts consumption into money or treats a missing read as zero. Use the [full usage recipe](https://docs.farthershore.com/cookbook/custom-usage-dashboard.md) for independent activity, pinned allowances and disclosure-aware bill preview. Test exact/approximate totals, failed read, denied access and a range change.

The complete module exports two alternatives. Mount one: `HeadlessConsumptionCounter` uses plain semantic HTML; `TailwindConsumptionCounter` shares the same hook behavior and adds utility classes. The host must already compile Tailwind utilities (including arbitrary descendant variants); the SDK supplies no Tailwind setup or stylesheet. Neither variant mounts a managed data component.

```tsx check
import { useUsageSummary } from "@farthershore/farthershore-js/react";
import { useComponentGate } from "@farthershore/farthershore-js/components";

function ConsumptionRead() {
  const usage = useUsageSummary();
  if (usage.isLoading) return <p aria-busy="true">Loading consumption…</p>;
  if (usage.error)
    return (
      <>
        <p role="alert">Consumption unavailable.</p>
        <button onClick={() => void usage.refetch()}>Retry consumption</button>
      </>
    );
  if (!usage.data) return <p>Consumption unavailable.</p>;
  return (
    <>
      <p>
        {usage.data.exact ? "Exact period total" : "Approximate period total"}
      </p>
      <p>
        {usage.data.periodStart ?? "Start unavailable"} —{" "}
        {usage.data.periodEnd ?? "End unavailable"}
      </p>
      <ul>
        {Object.entries(usage.data.summary).map(([meter, value]) => (
          <li key={meter}>
            {usage.data!.meterLabels[meter]?.label ?? "Usage"}: {value}
          </li>
        ))}
      </ul>
    </>
  );
}
function ConsumptionCounterView({ className }: { className?: string }) {
  const gate = useComponentGate("usage_card");
  return (
    <section className={className} aria-label="Consumption">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <ConsumptionRead />
      ) : (
        <p>Consumption access is unavailable for this role.</p>
      )}
    </section>
  );
}

export function HeadlessConsumptionCounter() {
  return <ConsumptionCounterView />;
}
export function TailwindConsumptionCounter() {
  return (
    <ConsumptionCounterView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button]:font-medium [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```

## Create, update and remove an organization meter rule

This complete editor supports a deliberately narrow real flow: an organization-scoped `BLOCK` rule measured in units for one supported meter. Supply its stable `quantity` and customer-facing `label` from your actual product configuration; do not substitute the label for the meter identity or use `spend` with the units lane. The backend decides whether that meter is limitable and applies the builder ceiling. A failed or unsupported write remains visible. Existing member/service-account, cents, `NOTIFY`, or other-meter rules are outside this editor and remain untouched.

Mount one exported variant below the managed root. The `usage_limits` component policy gates the read, while create/update/delete have distinct action permissions and honor a read-only ancestor. `FsUsageLimits` is the managed full editor covering the other scopes/modes. Numeric values are nonnegative safe integers; a served ceiling is respected. Scope/subject/quantity are never sent in update bodies, and `effectiveWindow` remains read-only. Hold workspace switching while a write is pending; the keyed editor discards its previous UI state on a target change but cannot undo an already sent write.

```tsx check
import { useState } from "react";
import {
  useReadScope,
  useUsageLimits,
} from "@farthershore/farthershore-js/react";
import {
  useComponentGate,
  usePermissionAction,
} from "@farthershore/farthershore-js/components";

type MeterRuleProps = { quantity: string; label: string };
function MeterRuleEditor({ quantity, label }: MeterRuleProps) {
  const limits = useUsageLimits();
  const create = usePermissionAction("usage_limit:create");
  const update = usePermissionAction("usage_limit:update");
  const remove = usePermissionAction("usage_limit:delete");
  const [value, setValue] = useState("100");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matching =
    limits.data?.filter(
      (rule) =>
        rule.scope === "ORG" &&
        rule.quantity === quantity &&
        rule.mode === "BLOCK" &&
        rule.limitUnits !== undefined,
    ) ?? [];
  const units = Number(value.trim());
  const ceiling = matching.find((rule) => rule.ceiling.limitUnits !== undefined)
    ?.ceiling.limitUnits;
  const valid =
    value.trim() !== "" &&
    Number.isSafeInteger(units) &&
    units >= 0 &&
    quantity !== "spend" &&
    quantity !== "" &&
    (ceiling === undefined || units <= ceiling);
  async function run(operation: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await operation();
    } catch {
      setError(
        "The rule was refused or could not be confirmed. Refresh before repeating.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (limits.isLoading) return <p aria-busy="true">Loading usage rules…</p>;
  if (limits.error || !limits.data)
    return (
      <>
        <p role="alert">Usage rules unavailable.</p>
        <button onClick={() => void limits.refetch()}>Retry rules</button>
      </>
    );
  return (
    <>
      <h2>{label} organization rule</h2>
      <label>
        Unit threshold{" "}
        <input
          type="number"
          min="0"
          step="1"
          value={value}
          disabled={busy}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      {!valid && (
        <p role="alert">
          Enter a supported whole unit threshold within the served ceiling.
        </p>
      )}
      {ceiling !== undefined && (
        <p>Maximum available threshold: {ceiling} units.</p>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        disabled={busy || create.disabled || !valid || matching.length > 0}
        onClick={() => {
          if (!create.disabled && valid)
            void run(() =>
              limits.create({
                scope: "ORG",
                quantity,
                mode: "BLOCK",
                limitUnits: units,
              }),
            );
        }}
      >
        Create organization block rule
      </button>
      {matching.length === 0 && (
        <p>No matching organization block rule returned.</p>
      )}
      <ul>
        {matching.map((rule) => (
          <li key={rule.id}>
            Blocks at {rule.limitUnits} {label} within the accounting window.
            {rule.effectiveWindow && (
              <p>
                Accounting window:{" "}
                {rule.effectiveWindow.strategy === "sliding_window"
                  ? "Rolling"
                  : "Fixed"}
                , {rule.effectiveWindow.periodSeconds} seconds.
              </p>
            )}
            <button
              disabled={busy || update.disabled || !valid}
              onClick={() => {
                if (!update.disabled && valid)
                  void run(() => limits.update(rule.id, { limitUnits: units }));
              }}
            >
              Apply entered threshold
            </button>
            <button
              disabled={busy || remove.disabled}
              onClick={() => {
                if (
                  !remove.disabled &&
                  window.confirm("Remove this organization usage rule?")
                )
                  void run(() => limits.remove(rule.id));
              }}
            >
              Remove rule
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
function MeterRuleView({
  quantity,
  label,
  className,
}: MeterRuleProps & { className?: string }) {
  const gate = useComponentGate("usage_limits");
  const { businessId, organizationId } = useReadScope();
  return (
    <section className={className} aria-label="Organization usage rule">
      {gate.status === "loading" ? (
        <p aria-busy="true">Checking access…</p>
      ) : gate.granted ? (
        <MeterRuleEditor
          key={`${businessId}:${organizationId}:${quantity}`}
          quantity={quantity}
          label={label}
        />
      ) : (
        <p>Usage rules are unavailable for this role.</p>
      )}
    </section>
  );
}
export function HeadlessOrganizationMeterRule(props: MeterRuleProps) {
  return <MeterRuleView {...props} />;
}
export function TailwindOrganizationMeterRule(props: MeterRuleProps) {
  return (
    <MeterRuleView
      {...props}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 text-slate-900 [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_input]:rounded-md [&_input]:border [&_input]:p-2 [&_li]:space-y-2"
    />
  );
}
```

Successful hook mutations await a committed authoritative refetch, but that read may fail: keep the read-error branch instead of a “saved” toast based only on promise resolution. Verify separate denied create/update/delete permissions, a builder-ceiling rejection, zero units, cancellation of remove confirmation, failed reconciliation and a delayed response during workspace navigation. For `NOTIFY`, the API expects `notifyAtPct` as a fraction from 0.01 to 1, not a 1–100 UI percentage. Changing an existing rule to `BLOCK` must clear an old threshold with `notifyAtPct: null`; use the [exact update contract](https://docs.farthershore.com/sdks/farthershore-js/use-usage-limits.md) for those broader forms.
