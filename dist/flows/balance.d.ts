import type { FartherShoreClient } from "../client.js";
import type { UnitBalances, UnitBalanceSource } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the balance flow offers. */
export declare const balanceActions: Readonly<{
    readonly refresh: {
        readonly label: "Refresh";
    };
}>;
export type BalanceAction = ActionName<typeof balanceActions>;
/** Every `Balance.*` part and the state attributes it emits. */
export declare const balanceParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "disclosure"];
    readonly head: readonly [];
    readonly title: readonly [];
    readonly "unavailable-badge": readonly [];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly list: readonly [];
    readonly row: readonly ["unit", "exhausted", "source"];
    readonly label: readonly [];
    readonly "state-badge": readonly ["state"];
    readonly amount: readonly [];
    readonly "share-bar": readonly ["tone"];
    readonly used: readonly [];
    readonly "updating-note": readonly [];
    readonly "add-funds-link": readonly [];
}>;
/** Stable codes for this flow's failures. */
export type BalanceErrorCode = "load_failed";
/** Every string the balance surface shows. */
export interface BalanceCopy {
    title: string;
    unavailable: string;
    loadFailed: string;
    loading: string;
    owed: (amount: string) => string;
    used: (amount: string) => string;
    remaining: (share: string) => string;
    balanceOwed: string;
    usedUp: string;
    updating: string;
    updatingHint: string;
    addFunds: string;
    /** Text for a failure code. Replaces the default message. */
    errors: Partial<Record<BalanceErrorCode, string>>;
}
export declare const balanceCopy: BalanceCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveBalanceCopy(overrides?: Partial<BalanceCopy>): BalanceCopy;
interface BalanceEntryBase {
    /** The unit's key, e.g. `money:usd`. Unique within the list. */
    readonly key: string;
    readonly displayName: string;
    /** Nothing is left to spend in this unit. */
    readonly exhausted: boolean;
    /** `estimate`: recent usage may not be counted yet. */
    readonly source: UnitBalanceSource;
}
/** A balance on a plan that discloses pricing: exact amounts. */
export interface AmountBalanceEntry extends BalanceEntryBase {
    readonly kind: "amount";
    /** Usage ran past the balance: `available` is the amount owed. */
    readonly owed: boolean;
    /** What is left (or owed), formatted in the unit. Never negative. */
    readonly available: string;
    /** What was used, formatted in the unit. */
    readonly consumed: string;
}
/** A balance on an opaque plan: shares only, no amount. */
export interface ShareBalanceEntry extends BalanceEntryBase {
    readonly kind: "share";
    /** The share left, e.g. `"62%"`. */
    readonly remaining: string;
    /** The share used. */
    readonly consumed: string;
    /** Width of the usage bar, 0–100. */
    readonly barPct: number;
    readonly tone: "ok" | "warn" | "err";
}
export type BalanceEntry = AmountBalanceEntry | ShareBalanceEntry;
export interface BalanceData {
    /** `null` until a balance has been read. */
    readonly disclosure: "transparent" | "opaque" | null;
    readonly balances: readonly BalanceEntry[];
    /** A spent balance may link to where funds are added: the plan sells
     *  top-ups and the member may pay. */
    readonly addFunds: boolean;
}
/**
 * Where the flow is. The first that applies wins: `closed` (no access),
 * `loading` (first read in flight), `error` (the read failed), `empty` (no
 * balance to show), `ready`.
 */
export type BalanceStatus = "closed" | "loading" | "error" | "empty" | "ready";
export type BalanceSnapshot = FlowSnapshot<BalanceStatus, BalanceData, BalanceAction>;
export type BalanceFlow = Flow<BalanceSnapshot, typeof balanceActions>;
export interface CreateBalanceFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * Turn balances as the platform returns them into what the parts show.
 * Pure: the flow and the props-fed `<Balance.View>` both use it.
 *
 * @param balances - From `fs.billing.getBalances()`, or `null` before a read.
 * @param addFunds - Whether a spent balance may link to where funds are added.
 */
export declare function balanceDataFrom(balances: UnitBalances | null, addFunds: boolean): BalanceData;
/**
 * Create the balance flow for one client and scope.
 *
 * ```ts
 * const flow = createBalanceFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * flow.getSnapshot().data.balances; // one entry per usage unit
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useBalanceFlow()`.
 */
export declare function createBalanceFlow(options: CreateBalanceFlowOptions): BalanceFlow;
export {};
