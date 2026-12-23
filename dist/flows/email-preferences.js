// The email preferences flow: which emails a customer receives, with no
// markup. One switch for all email and one per notification category.
//
// The platform stores an OPT-OUT (`true` = no email); the flow presents the
// inverse (`enabled`). Turning all email off disables every optional category.
// Required email (billing, security) is always sent and has no working switch.
// A change applies at once and is reverted if saving fails; only the changed
// field is sent.
//
// Fed by its host (`setInput`): the preferences themselves come from the
// notification-preferences read the React layer already makes.
import { toPublicMessage } from "../errors/index.js";
import { NOTIFICATION_CATEGORY_META, notificationCategoriesForPlane, } from "../notification-categories.js";
import { createInputFlow } from "./input-flow.js";
import { defineActions, defineParts, failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const enabled = {
    type: "boolean",
    required: true,
    description: "Whether these emails are sent.",
};
/** Every action the email preferences flow offers. */
export const emailPreferencesActions = defineActions({
    setAllEmail: { input: { enabled }, label: "Email notifications" },
    setCategory: {
        input: {
            category: {
                type: "string",
                required: true,
                description: "The notification category, such as `usage`.",
            },
            enabled,
        },
        label: "Category emails",
    },
    dismissError: { label: "Dismiss" },
});
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Account.EmailPreferences.*` part and the state attributes it emits. */
export const emailPreferencesParts = defineParts("email-preferences", {
    root: ["status", "access"],
    error: ["code"],
    master: ["enabled"],
    categories: [],
    category: ["category", "enabled"],
    toggle: ["category", "checked", "disabled"],
});
export const emailPreferencesCopy = Object.freeze({
    allHeading: "All notifications",
    allLabel: "Email notifications",
    allDescription: "Turn off to stop all optional email. Billing and security email is always sent.",
    allToggle: "Email — all notifications",
    categoriesHeading: "By category",
    alwaysSent: "Always sent.",
    categories: Object.freeze({
        marketing: Object.freeze({
            label: "News and offers",
            description: "News, promotions and offers from this site. Turn these off here or from the unsubscribe link in any such email.",
        }),
    }),
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    load_failed: "Couldn't load your notification preferences. Please try again.",
    save_failed: "Couldn't save that change. Please try again.",
};
/** Merge copy overrides onto the defaults. */
export function resolveEmailPreferencesCopy(overrides) {
    if (!overrides)
        return emailPreferencesCopy;
    return {
        ...emailPreferencesCopy,
        ...overrides,
        categories: { ...emailPreferencesCopy.categories, ...overrides.categories },
        errors: { ...emailPreferencesCopy.errors, ...overrides.errors },
    };
}
/* ── Implementation ────────────────────────────────────────────── */
const PORTAL_CATEGORIES = notificationCategoriesForPlane("portal");
function derive(state, input, disposed) {
    const shown = disposed ? null : state.shown;
    const waiting = !shown && (input.loading || input.preferences !== null);
    const failedRead = !shown && !waiting;
    const allEmail = shown ? shown.master !== true : false;
    const open = shown !== null;
    const mayChange = open && input.canUpdate && state.saving === null;
    return {
        status: disposed
            ? "closed"
            : waiting
                ? "loading"
                : failedRead
                    ? "failed"
                    : state.saving
                        ? "saving"
                        : "idle",
        data: {
            allEmail,
            categories: shown
                ? PORTAL_CATEGORIES.map((key) => {
                    const { label, description, required } = NOTIFICATION_CATEGORY_META[key];
                    return {
                        key,
                        label,
                        description,
                        enabled: required !== undefined ||
                            (allEmail && shown.categories[key] !== true),
                        ...(required ? { required } : {}),
                    };
                })
                : [],
        },
        loading: !disposed && waiting,
        error: failedRead && !disposed
            ? {
                code: "load_failed",
                message: toPublicMessage(input.error, ERROR_FALLBACK.load_failed),
            }
            : null,
        pending: state.saving
            ? {
                action: state.saving,
                ...(state.savingId ? { id: state.savingId } : {}),
            }
            : null,
        confirming: null,
        errors: { action: open ? state.saveError : null, fields: {} },
        can: {
            setAllEmail: mayChange,
            // A category cannot be changed while all email is off.
            setCategory: mayChange && allEmail,
            dismissError: open,
        },
        access: disposed
            ? "denied"
            : input.canUpdate || !open
                ? "granted"
                : "readOnly",
    };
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
export function createEmailPreferencesFlow(options) {
    const input = {
        preferences: null,
        loading: true,
        error: null,
        canUpdate: false,
        ...options.input,
    };
    // What the host last supplied: a flow that starts over (its scope moved)
    // shows that again, not an unsaved change made before.
    let supplied = input.preferences;
    const core = createInputFlow({
        initial: () => ({
            shown: supplied,
            saving: null,
            savingId: null,
            saveError: null,
        }),
        input,
        derive,
        // A fresh read replaces what is on screen.
        onInput: (_state, next, previous) => {
            supplied = next.preferences;
            return next.preferences && next.preferences !== previous.preferences
                ? { shown: next.preferences }
                : undefined;
        },
        scope: () => options.scope?.(),
    });
    async function save(action, id, next, patch) {
        const previous = core.state().shown;
        // A save that answers after the customer switched organization must not
        // touch (or put back) what the next one shows. Nor does one go on after
        // the host said the customer may no longer change their preferences.
        const op = core.operation({ requires: (input) => input.canUpdate });
        const release = { saving: null, savingId: null };
        core.update({ shown: next, saving: action, savingId: id, saveError: null });
        try {
            await options.update(patch);
            if (!op.live())
                return op.drop(release);
            core.update({ saving: null, savingId: null });
            return succeeded;
        }
        catch (error) {
            if (!op.live())
                return op.drop(release);
            const saveError = {
                code: "save_failed",
                message: toPublicMessage(error, ERROR_FALLBACK.save_failed),
            };
            // Put back what was there before the change.
            core.update({
                shown: previous,
                saving: null,
                savingId: null,
                saveError,
            });
            return failed(saveError);
        }
    }
    /** The checks every change starts with. */
    function refuse(action) {
        if (core.disposed())
            return failed(FLOW_ERRORS.disposed);
        const state = core.state();
        if (!state.shown)
            return failed(FLOW_ERRORS.notApplicable);
        if (!core.input().canUpdate)
            return failed(FLOW_ERRORS.notAllowed);
        if (state.saving)
            return failed(FLOW_ERRORS.busy);
        if (!core.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notApplicable);
        return null;
    }
    const actions = {
        async setAllEmail(change) {
            const refused = refuse("setAllEmail");
            if (refused)
                return refused;
            const shown = core.state().shown;
            const optOut = !change.enabled;
            return save("setAllEmail", null, { ...shown, master: optOut }, { master: optOut });
        },
        async setCategory(change) {
            const refused = refuse("setCategory");
            if (refused)
                return refused;
            const { categories } = core.getSnapshot().data;
            if (categories.find(({ key }) => key === change.category)?.required)
                return failed(FLOW_ERRORS.notApplicable);
            const shown = core.state().shown;
            const optOut = !change.enabled;
            return save("setCategory", change.category, {
                ...shown,
                categories: { ...shown.categories, [change.category]: optOut },
            }, { categories: { [change.category]: optOut } });
        },
        async dismissError() {
            core.update({ saveError: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: core.getSnapshot,
        subscribe: core.subscribe,
        hasSubscribers: core.hasSubscribers,
        setInput: core.setInput,
        dispose: core.dispose,
        actions,
    };
}
