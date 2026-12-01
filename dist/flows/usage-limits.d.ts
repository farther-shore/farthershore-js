import type { FartherShoreClient } from "../client.js";
import { type UsageLimit, type UsageLimitMode, type UsageLimitScope } from "../types.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the usage-limits flow offers. */
export declare const usageLimitsActions: Readonly<{
    readonly updateDraft: {
        readonly input: {
            readonly scope: {
                readonly type: "string";
                readonly description: "ORG, MEMBER or SERVICE_ACCOUNT. Fixed while editing.";
            };
            readonly subjectId: {
                readonly type: "string";
                readonly description: "The member or service account the limit is for.";
            };
            readonly quantity: {
                readonly type: "string";
                readonly description: "The meter key the limit counts, or \"spend\".";
            };
            readonly value: {
                readonly type: "string";
                readonly description: "The limit, as typed: units, or cents for spend.";
            };
            readonly mode: {
                readonly type: "string";
                readonly description: "BLOCK or NOTIFY.";
            };
            readonly notifyAtPct: {
                readonly type: "string";
                readonly description: "For NOTIFY: the percentage of the limit, 1 to 100.";
            };
        };
        readonly label: "Edit limit form";
    };
    readonly beginEdit: {
        readonly input: {
            readonly limitId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The limit's id.";
            };
        };
        readonly label: "Edit";
    };
    readonly cancelEdit: {
        readonly label: "Cancel edit";
    };
    readonly save: {
        readonly label: "Save limit";
    };
    readonly remove: {
        readonly input: {
            readonly limitId: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The limit's id.";
            };
        };
        readonly label: "Remove";
        readonly destructive: true;
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type UsageLimitsAction = ActionName<typeof usageLimitsActions>;
/** Every `UsageLimits.*` part and the state attributes it emits. */
export declare const usageLimitsParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly heading: readonly [];
    readonly loading: readonly [];
    readonly error: readonly ["code"];
    readonly list: readonly [];
    readonly empty: readonly [];
    readonly row: readonly ["scope", "mode", "editing", "pending"];
    readonly "row-scope": readonly [];
    readonly "row-usage": readonly [];
    readonly "row-mode": readonly [];
    readonly "row-actions": readonly [];
    readonly "edit-button": readonly ["disabled"];
    readonly "remove-button": readonly ["disabled", "pending", "destructive"];
    readonly form: readonly ["editing", "pending"];
    readonly "form-heading": readonly [];
    readonly "scope-label": readonly [];
    readonly "scope-select": readonly ["invalid", "disabled"];
    readonly "subject-label": readonly [];
    readonly "subject-input": readonly ["invalid", "disabled"];
    readonly "quantity-label": readonly [];
    readonly "quantity-input": readonly ["invalid", "disabled"];
    readonly "quantity-options": readonly [];
    readonly "quantity-hint": readonly [];
    readonly "value-label": readonly [];
    readonly "value-input": readonly ["invalid", "disabled"];
    readonly "mode-field": readonly ["invalid", "mode"];
    readonly "notify-label": readonly [];
    readonly "notify-input": readonly ["invalid", "disabled"];
    readonly "ceiling-note": readonly [];
    readonly "submit-button": readonly ["disabled", "pending"];
    readonly "cancel-edit-button": readonly ["disabled"];
    readonly status: readonly ["state"];
}>;
/** Stable codes for this flow's failures. */
export type UsageLimitsErrorCode = "load_failed" | "invalid_input" | "save_failed" | "remove_failed";
/** Every string the usage-limits surface shows. Override any of them through
 *  `copy` on `<UsageLimits.Root>` or `useUsageLimitsFlow({ copy })`. */
export interface UsageLimitsCopy {
    title: string;
    empty: string;
    loading: string;
    scope: (scope: UsageLimitScope) => string;
    /** A limit's value with its unit, e.g. "100 requests" or "2,500 cents". */
    value: (quantity: string, quantityLabel: string, value: number) => string;
    usedOf: (used: number, value: string) => string;
    cap: (value: string) => string;
    edit: string;
    editLimit: (quantityLabel: string) => string;
    remove: string;
    removing: string;
    removeLimit: (quantityLabel: string) => string;
    /** Announced once a limit is removed. */
    limitRemoved: (quantityLabel: string) => string;
    createHeading: string;
    editHeading: string;
    scopeField: string;
    subjectField: (scope: UsageLimitScope) => string;
    quantityField: string;
    quantityHint: (quantities: string) => string;
    valueField: (spend: boolean) => string;
    modeField: string;
    modeBlock: string;
    modeNotify: string;
    notifyField: string;
    ceiling: (value: number | string) => string;
    create: string;
    save: string;
    saving: string;
    cancelEdit: string;
    errorPrefix: string;
    saved: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<UsageLimitsErrorCode, string>>;
}
export declare const usageLimitsCopy: UsageLimitsCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveUsageLimitsCopy(overrides?: Partial<UsageLimitsCopy>): UsageLimitsCopy;
/** The form's fields, as typed. */
export interface UsageLimitDraft {
    readonly scope: UsageLimitScope;
    readonly subjectId: string;
    readonly quantity: string;
    readonly value: string;
    readonly mode: UsageLimitMode;
    readonly notifyAtPct: string;
}
/** The names of the form's fields: the keys of `errors.fields`. */
export type UsageLimitField = keyof UsageLimitDraft;
/** One limit, with its value and the organization's usage against it. */
export type UsageLimitEntry = UsageLimit & {
    /** The limit's value: cents for a spend limit, units otherwise. */
    readonly cap: number;
    /** Usage this period, for an organization-wide meter limit. `null` when
     *  the usage read does not report it. */
    readonly used: number | null;
};
export interface UsageLimitsData {
    readonly limits: readonly UsageLimitEntry[];
    /** Quantities the form suggests. A suggestion list, not a closed set: the
     *  platform decides what is limitable. */
    readonly quantities: ReadonlyArray<{
        /** The meter key (what is stored and sent). */
        readonly quantity: string;
        /** Its current name. */
        readonly label: string;
        /** The name with the key in brackets when the meter was renamed. */
        readonly hint: string;
    }>;
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), an action in flight (`saving` / `removing`),
 * `editing`, `loading`, `idle`.
 */
export type UsageLimitsStatus = "closed" | "saving" | "removing" | "editing" | "loading" | "idle";
export interface UsageLimitsSnapshot extends FlowSnapshot<UsageLimitsStatus, UsageLimitsData, UsageLimitsAction> {
    /** The create / edit form. */
    readonly form: {
        /** The limit being edited, or `null` when the form creates one. */
        readonly editingId: string | null;
        readonly draft: UsageLimitDraft;
        /** The quantity key the draft names: what a save sends. The draft keeps
         *  what the customer entered, which may be the quantity's name. */
        readonly quantity: string;
        /** The most the plan allows for the form's quantity, when known. */
        readonly ceiling: {
            readonly limitUnits?: number;
            readonly limitCents?: number;
        };
        /** The last save succeeded and nothing was edited since. */
        readonly saved: boolean;
    };
    /** The member is shown this surface but may not read usage limits: nothing
     *  is read, and the surface should say so. */
    readonly readDenied: boolean;
}
export type UsageLimitsFlow = Flow<UsageLimitsSnapshot, typeof usageLimitsActions>;
export interface CreateUsageLimitsFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/** The resource name readers of the limit list share (kit/resource-signal). */
export declare const USAGE_LIMITS_RESOURCE = "usageLimits";
/** What the form offers for a quantity: its name when that name is its own,
 *  else its key (no name, or a name two quantities share).
 *  @internal */
export declare function quantityChoice(quantities: UsageLimitsData["quantities"], entry: UsageLimitsData["quantities"][number]): string;
/**
 * Create the usage-limits flow for one client and scope.
 *
 * ```ts
 * const flow = createUsageLimitsFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.updateDraft({ quantity: "requests", value: "1000" });
 * const result = await flow.actions.save();
 * if (!result.ok) flow.getSnapshot().errors.fields; // which field, and why
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useUsageLimitsFlow()`.
 */
export declare function createUsageLimitsFlow(options: CreateUsageLimitsFlowOptions): UsageLimitsFlow;
