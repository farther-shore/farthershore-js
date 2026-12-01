import type { UnitBalances } from "../types.js";
/** Where `BillingSummary` puts its top-up buttons. */
export declare const ADD_FUNDS_ANCHOR = "fs-add-funds";
/**
 * Renders usage-unit balances you already have, with no data loading. A plan
 * that discloses pricing shows what is left to spend in each unit (money in
 * its currency, credits by their name) and what was used; an opaque plan
 * shows only the share used and left. A balance that is still updating says
 * so, and a spent balance links to `addFundsHref` when one is given. Renders
 * nothing when there is no balance.
 *
 * @param props - The balances to render, and where to add funds.
 * @category Billing
 * @example Render balances you fetched yourself
 * ```tsx
 * import type { UnitBalances } from "@farthershore/farthershore-js";
 * import { BalanceView } from "@farthershore/farthershore-js/components";
 *
 * declare const balances: UnitBalances;
 *
 * export function Balances() {
 *   return <BalanceView balances={balances} addFundsHref="/billing#top-up" />;
 * }
 * ```
 */
export declare function BalanceView({ balances, addFundsHref, }: {
    /** The balances to render, as returned by `fs.billing.getBalances()`. */
    balances: UnitBalances;
    /** Where a spent balance's "Add funds" link points. No link when null. */
    addFundsHref?: string | null;
}): import("react").JSX.Element;
export interface BalanceCardProps {
    /** Where a spent balance's "Add funds" link points. Defaults to the
     *  top-up buttons of a `BillingSummary` on the same page. */
    addFundsHref?: string;
}
declare function BalanceCardImpl({ addFundsHref, }?: BalanceCardProps): import("react").JSX.Element;
/**
 * Shows what the customer's account has left to spend, one row per usage
 * unit, read live. A balance still catching up with recent calls is labelled
 * "Updating"; a spent balance is marked "Used up" (or "Balance owed" when
 * usage ran past it) and, on a plan that sells top-ups, links to "Add funds".
 * An opaque plan shows only the share used and left. Renders nothing for an
 * account with no balance. See `BalanceView` for the presentation.
 *
 * @category Billing
 * @example Balance next to the billing summary
 * ```tsx
 * import {
 *   BalanceCard,
 *   BillingSummary,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function BillingPage() {
 *   return (
 *     <main>
 *       <BillingSummary />
 *       <BalanceCard />
 *     </main>
 *   );
 * }
 * ```
 */
export declare const BalanceCard: typeof BalanceCardImpl;
export {};
