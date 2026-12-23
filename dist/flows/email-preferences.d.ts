import type { NotificationPreferences, NotificationPreferencesPatch } from "../types.js";
import { type InputFlow } from "./input-flow.js";
import { type ActionName, type FlowSnapshot } from "./kit/index.js";
/** Every action the email preferences flow offers. */
export declare const emailPreferencesActions: Readonly<{
    readonly setAllEmail: {
        readonly input: {
            readonly enabled: {
                readonly type: "boolean";
                readonly required: true;
                readonly description: "Whether these emails are sent.";
            };
        };
        readonly label: "Email notifications";
    };
    readonly setCategory: {
        readonly input: {
            readonly category: {
                readonly type: "string";
                readonly required: true;
                readonly description: "The notification category, such as `usage`.";
            };
            readonly enabled: {
                readonly type: "boolean";
                readonly required: true;
                readonly description: "Whether these emails are sent.";
            };
        };
        readonly label: "Category emails";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type EmailPreferencesAction = ActionName<typeof emailPreferencesActions>;
/** Every `Account.EmailPreferences.*` part and the state attributes it emits. */
export declare const emailPreferencesParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly error: readonly ["code"];
    readonly master: readonly ["enabled"];
    readonly categories: readonly [];
    readonly category: readonly ["category", "enabled"];
    readonly toggle: readonly ["category", "checked", "disabled"];
}>;
/** Stable codes for this flow's failures. */
export type EmailPreferencesErrorCode = "load_failed" | "save_failed";
/** Every string the email preferences surface shows. */
export interface EmailPreferencesCopy {
    allHeading: string;
    allLabel: string;
    allDescription: string;
    /** The accessible name of the switch for all email. */
    allToggle: string;
    categoriesHeading: string;
    /** Shown before the reason on a category that cannot be turned off. */
    alwaysSent: string;
    /** Replace a category's label or description. */
    categories: Partial<Record<string, {
        label?: string;
        description?: string;
    }>>;
    /** Text for a failure code. */
    errors: Partial<Record<EmailPreferencesErrorCode, string>>;
}
export declare const emailPreferencesCopy: EmailPreferencesCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveEmailPreferencesCopy(overrides?: Partial<EmailPreferencesCopy>): EmailPreferencesCopy;
/** One notification category. */
export interface EmailPreferenceCategory {
    readonly key: string;
    readonly label: string;
    readonly description: string;
    /** Email for this category is sent: it is required, or it is not muted. */
    readonly enabled: boolean;
    /** Why this email cannot be turned off; absent when the customer may mute it. */
    readonly required?: string;
}
export interface EmailPreferencesData {
    /** Optional email is on. Off means only required categories send email. */
    readonly allEmail: boolean;
    readonly categories: readonly EmailPreferenceCategory[];
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (disposed), `loading`, `failed` (the read failed), `saving`, `idle`.
 */
export type EmailPreferencesStatus = "closed" | "loading" | "failed" | "saving" | "idle";
export type EmailPreferencesSnapshot = FlowSnapshot<EmailPreferencesStatus, EmailPreferencesData, EmailPreferencesAction>;
/** What the host tells the flow. */
export interface EmailPreferencesInput {
    /** The stored preferences (`true` = opted out), or `null` before they load. */
    preferences: NotificationPreferences | null;
    loading: boolean;
    /** The read's failure, if it failed. */
    error: unknown;
    /** The customer may change their own preferences. */
    canUpdate: boolean;
}
export type EmailPreferencesFlow = InputFlow<EmailPreferencesSnapshot, EmailPreferencesInput, typeof emailPreferencesActions>;
export interface CreateEmailPreferencesFlowOptions {
    /** Save a partial change. Rejects when saving fails. */
    update: (patch: NotificationPreferencesPatch) => Promise<unknown>;
    /** The starting input. Push later changes with `setInput()`. */
    input?: Partial<EmailPreferencesInput>;
    /** What the flow currently acts on, e.g. `() => clientScope(fs)`. Under
     *  another value the flow starts over and a late answer is dropped, so
     *  nothing chosen for one organization is sent or shown for the next. */
    scope?: () => unknown;
}
/**
 * Create the email preferences flow.
 *
 * ```ts
 * const flow = createEmailPreferencesFlow({
 *   update: (patch) => fs.notifications.updatePreferences(patch),
 *   input: { preferences, loading: false, canUpdate: true },
 * });
 * await flow.actions.setCategory({ category: "marketing", enabled: false });
 * ```
 *
 * In React use `useEmailPreferencesFlow()`.
 */
export declare function createEmailPreferencesFlow(options: CreateEmailPreferencesFlowOptions): EmailPreferencesFlow;
