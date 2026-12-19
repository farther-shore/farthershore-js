// The usage-limits flow: everything the usage-limits surface does, with no
// markup. Lists the organization's own limits, and creates, edits and removes
// them through one form whose validation mirrors what the platform accepts.
import { toPublicMessage } from "../errors/index.js";
import { humanizeMeasureKey } from "../format/usage-labels.js";
import { USAGE_LIMIT_SCOPES, } from "../types.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, holds, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const limitId = {
    limitId: { type: "string", required: true, description: "The limit's id." },
};
/** Every action the usage-limits flow offers. */
export const usageLimitsActions = defineActions({
    updateDraft: {
        input: {
            scope: {
                type: "string",
                description: "ORG, MEMBER or SERVICE_ACCOUNT. Fixed while editing.",
            },
            subjectId: {
                type: "string",
                description: "The member or service account the limit is for.",
            },
            quantity: {
                type: "string",
                description: 'The meter key the limit counts, or "spend".',
            },
            value: {
                type: "string",
                description: "The limit, as typed: units, or cents for spend.",
            },
            mode: { type: "string", description: "BLOCK or NOTIFY." },
            notifyAtPct: {
                type: "string",
                description: "For NOTIFY: the percentage of the limit, 1 to 100.",
            },
        },
        label: "Edit limit form",
    },
    beginEdit: { input: limitId, label: "Edit" },
    cancelEdit: { label: "Cancel edit" },
    save: { label: "Save limit" },
    remove: { input: limitId, label: "Remove", destructive: true },
    dismissError: { label: "Dismiss" },
});
const READ_PERMISSION = "usage_limit:read";
const CREATE_PERMISSION = "usage_limit:create";
const UPDATE_PERMISSION = "usage_limit:update";
/** The permission each action needs. `save` creates or updates, so its
 *  permission follows the form (see `derive`). */
const ACTION_PERMISSIONS = {
    updateDraft: "always",
    beginEdit: UPDATE_PERMISSION,
    cancelEdit: "always",
    save: CREATE_PERMISSION,
    remove: "usage_limit:delete",
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `UsageLimits.*` part and the state attributes it emits. */
export const usageLimitsParts = defineParts("usage-limits", {
    root: ["status", "access"],
    heading: [],
    loading: [],
    error: ["code"],
    list: [],
    empty: [],
    row: ["scope", "mode", "editing", "pending"],
    "row-scope": [],
    "row-usage": [],
    "row-mode": [],
    "row-actions": [],
    "edit-button": ["disabled"],
    "remove-button": ["disabled", "pending", "destructive"],
    form: ["editing", "pending"],
    "form-heading": [],
    "scope-label": [],
    "scope-select": ["invalid", "disabled"],
    "subject-label": [],
    "subject-input": ["invalid", "disabled"],
    "quantity-label": [],
    "quantity-input": ["invalid", "disabled"],
    "quantity-options": [],
    "quantity-hint": [],
    "value-label": [],
    "value-input": ["invalid", "disabled"],
    "mode-field": ["invalid", "mode"],
    "notify-label": [],
    "notify-input": ["invalid", "disabled"],
    "ceiling-note": [],
    "submit-button": ["disabled", "pending"],
    "cancel-edit-button": ["disabled"],
    status: ["state"],
});
function scopeLabel(scope) {
    if (scope === "ORG")
        return "Organization";
    if (scope === "MEMBER")
        return "Member";
    return "Service account";
}
/** `quantity` is the meter IDENTITY (the stable key the limit is stored
 *  under); `label` is how it reads now — its current name after a rename. */
function valueLabel(quantity, label, value) {
    return quantity === "spend"
        ? `${value.toLocaleString()} cents`
        : `${value.toLocaleString()} ${label.toLowerCase()}`;
}
export const usageLimitsCopy = Object.freeze({
    title: "Usage limits",
    empty: "No usage limits configured.",
    loading: "Loading",
    scope: scopeLabel,
    value: valueLabel,
    usedOf: (used, value) => `${used.toLocaleString()} of ${value}`,
    cap: (value) => `Cap ${value}`,
    edit: "Edit",
    editLimit: (label) => `Edit ${label} limit`,
    remove: "Remove",
    removing: "Removing…",
    removeLimit: (label) => `Remove ${label} limit`,
    limitRemoved: (label) => `${label} limit removed`,
    createHeading: "Create usage limit",
    editHeading: "Edit usage limit",
    scopeField: "Scope",
    subjectField: (scope) => `${scopeLabel(scope)} ID`,
    quantityField: "Quantity",
    quantityHint: (quantities) => `Limitable quantities on your plan: ${quantities}.`,
    valueField: (spend) => (spend ? "Limit (in cents)" : "Limit"),
    modeField: "Behavior",
    modeBlock: "Stop at the limit",
    modeNotify: "Notify only",
    notifyField: "Notify at (% of limit)",
    ceiling: (value) => `Your plan allows up to ${value}`,
    create: "Create limit",
    save: "Save limit",
    saving: "Saving…",
    cancelEdit: "Cancel edit",
    errorPrefix: "Error: ",
    saved: "Usage limit saved.",
    errors: Object.freeze({}),
});
/** The default messages behind each platform failure code. */
const ERROR_FALLBACK = {
    load_failed: "Could not load usage limits. Please try again.",
    save_failed: "Could not save the usage limit. Please try again.",
    remove_failed: "Could not remove the usage limit. Please try again.",
};
/** Merge copy overrides onto the defaults. */
export function resolveUsageLimitsCopy(overrides) {
    if (!overrides)
        return usageLimitsCopy;
    return {
        ...usageLimitsCopy,
        ...overrides,
        errors: { ...usageLimitsCopy.errors, ...overrides.errors },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
const EMPTY_DRAFT = Object.freeze({
    scope: "ORG",
    subjectId: "",
    quantity: "",
    value: "",
    mode: "BLOCK",
    notifyAtPct: "80",
});
/* ── Implementation ────────────────────────────────────────────── */
/** The resource name readers of the limit list share (kit/resource-signal). */
export const USAGE_LIMITS_RESOURCE = "usageLimits";
const initial = () => ({
    limits: null,
    limitsLoading: true,
    limitsError: null,
    usageSummary: null,
    meterLabels: {},
    displayDims: [],
    pending: null,
    editingId: null,
    draft: EMPTY_DRAFT,
    actionError: null,
    invalidField: null,
    saved: false,
});
function limitValue(limit) {
    return limit.limitCents ?? limit.limitUnits;
}
function nonnegativeInteger(value) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}
function positiveNumber(value) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function draftFor(limit) {
    return {
        scope: limit.scope,
        subjectId: limit.subjectId ?? "",
        quantity: limit.quantity,
        value: String(limitValue(limit)),
        mode: limit.mode,
        notifyAtPct: limit.notifyAtPct === undefined ? "80" : String(limit.notifyAtPct * 100),
    };
}
const editingOf = (state) => (state.limits ?? []).find((limit) => limit.id === state.editingId) ?? null;
// Belt-and-braces with the `ceiling` normalizer in
// `src/resources/usage-limits.ts` (expectUsageLimitPage): that fills a
// missing/non-object ceiling with `{}` on the way in, these `?? {}` guards
// hold the line for any row that did not come through it. Deliberately
// redundant — keep both, or neither.
function ceilingOf(state) {
    const editing = editingOf(state);
    if (editing)
        return editing.ceiling ?? {};
    const served = (state.limits ?? []).find((limit) => limit.quantity === resolveQuantity(state, state.draft.quantity));
    return served?.ceiling ?? {};
}
// D7 — the quantities this surface can name. The AUTHORITATIVE limitable set
// is derived server-side from the subscriber's compiled-plan entitlement and
// no portal endpoint exposes it, so this is a SUGGESTION list, not a closed
// set: the pinned plan's display dimensions, the dimensions the usage summary
// actually reports, and the quantities of rows already configured.
function quantitiesOf(state) {
    const rows = state.limits ?? [];
    const keys = new Set();
    for (const dim of state.displayDims) {
        if (typeof dim === "string" && dim !== "")
            keys.add(dim);
    }
    for (const key of Object.keys(state.usageSummary ?? {}))
        keys.add(key);
    for (const limit of rows)
        keys.add(limit.quantity);
    // P-FAR-58 — quantities are meter IDENTITIES (what the server stores and
    // accepts); a renamed meter reads by its current name. Served rows carry
    // their own label, the usage read carries the business's label map.
    const names = new Map();
    for (const [identity, entry] of Object.entries(state.meterLabels)) {
        names.set(identity, {
            label: entry.label,
            renamed: entry.displayKey !== identity,
        });
    }
    for (const limit of rows) {
        names.set(limit.quantity, {
            label: limit.quantityLabel,
            renamed: limit.quantityDisplayKey !== limit.quantity,
        });
    }
    return [...keys].sort().map((quantity) => {
        const name = names.get(quantity);
        return {
            quantity,
            // A measure the plan meters but does not name reads as English, the
            // same fallback the usage rows use.
            label: name?.label ?? humanizeMeasureKey(quantity),
            hint: name?.renamed ? `${name.label} (${quantity})` : quantity,
        };
    });
}
/** Quantities the platform always accepts, whether or not the plan's usage
 *  names them: `spend` is the monetary cap. A meter's name never stands in
 *  for one of these keys. */
const BUILT_IN_QUANTITIES = ["spend"];
function quantityKeys(quantities) {
    return new Set([
        ...quantities.map(({ quantity }) => quantity),
        ...BUILT_IN_QUANTITIES,
    ]);
}
/** The key a typed quantity names: the key itself, or a quantity whose name
 *  matches it, ignoring case and surrounding space. Anything else is left as
 *  typed for validation to answer. */
function resolveQuantity(state, typed) {
    const trimmed = typed.trim();
    const wanted = trimmed.toLowerCase();
    const known = quantitiesOf(state);
    const keys = quantityKeys(known);
    if (wanted === "" || keys.has(trimmed))
        return trimmed;
    // A name shared by two quantities, or equal to another quantity's key,
    // names neither: the customer is asked to pick, never given a guess.
    const named = known.filter(({ label }) => label.trim().toLowerCase() === wanted);
    if (named.length !== 1)
        return typed;
    const match = named[0].quantity;
    const collides = [...keys].some((key) => key !== match && key.toLowerCase() === wanted);
    return collides ? typed : match;
}
/** What the form offers for a quantity: its name when that name is its own,
 *  else its key (no name, or a name two quantities share).
 *  @internal */
export function quantityChoice(quantities, entry) {
    const name = entry.label.trim().toLowerCase();
    const shared = quantities.filter(({ label }) => label.trim().toLowerCase() === name).length;
    // A name equal to another quantity's key, built-in ones included, would
    // save as that quantity.
    const collides = [...quantityKeys(quantities)].some((key) => key !== entry.quantity && key.toLowerCase() === name);
    return name !== "" && shared === 1 && !collides
        ? entry.label
        : entry.quantity;
}
function validateDraft(state) {
    const { draft } = state;
    const invalid = (field, message) => ({
        field,
        message,
    });
    if (!/^[a-z0-9_]{1,64}$/.test(draft.quantity)) {
        return invalid("quantity", "Choose one of the quantities your plan can limit.");
    }
    if (draft.scope !== "ORG" && draft.subjectId.trim() === "") {
        return invalid("subjectId", `A ${scopeLabel(draft.scope).toLowerCase()} ID is required.`);
    }
    if (draft.quantity === "spend" && draft.mode !== "BLOCK") {
        return invalid("mode", "A spend limit must stop at the limit.");
    }
    const value = nonnegativeInteger(draft.value);
    if (value === null)
        return invalid("value", "The limit must be a whole number, zero or more.");
    if (draft.mode === "NOTIFY" && value === 0) {
        return invalid("value", "A limit of zero must stop at the limit.");
    }
    const ceiling = ceilingOf(state);
    const valueCeiling = draft.quantity === "spend" ? ceiling.limitCents : ceiling.limitUnits;
    if (valueCeiling !== undefined && value > valueCeiling) {
        return invalid("value", `The limit can be at most ${valueCeiling} on your plan.`);
    }
    let notifyAtPct;
    if (draft.mode === "NOTIFY") {
        const percent = positiveNumber(draft.notifyAtPct);
        // The server accepts a fraction in [0.01, 1] — i.e. 1%..100%. Anything
        // below 1% round-trips to a 422, so reject it here with the same bound.
        if (percent === null || percent < 1 || percent > 100) {
            return invalid("notifyAtPct", "Notify at must be a percentage from 1 to 100.");
        }
        notifyAtPct = percent / 100;
    }
    return { value, notifyAtPct };
}
const PENDING_STATUS = {
    save: "saving",
    remove: "removing",
};
const readDeniedIn = (view) => view.open && !holds(view.access, READ_PERMISSION);
function derive(state, view) {
    const readDenied = readDeniedIn(view);
    const open = view.open && !readDenied;
    const unsettled = view.access.settled === false && !view.disposed;
    const editing = open ? editingOf(state) : null;
    const status = !open
        ? "closed"
        : state.pending
            ? (PENDING_STATUS[state.pending.action] ?? "idle")
            : editing
                ? "editing"
                : state.limitsLoading
                    ? "loading"
                    : "idle";
    const can = resolveCan(view.access, {
        ...ACTION_PERMISSIONS,
        save: editing ? UPDATE_PERMISSION : CREATE_PERMISSION,
    });
    if (readDenied) {
        for (const action of Object.keys(can))
            can[action] = false;
    }
    return {
        status,
        data: {
            limits: open
                ? (state.limits ?? []).map((limit) => {
                    // The summary adds readings up, so it says nothing about the newest.
                    const used = limit.scope === "ORG" &&
                        limit.quantity !== "spend" &&
                        limit.aggregation !== "LATEST"
                        ? state.usageSummary?.[limit.quantity]
                        : undefined;
                    return {
                        ...limit,
                        cap: limitValue(limit),
                        used: typeof used === "number" ? used : null,
                    };
                })
                : [],
            quantities: open ? quantitiesOf(state) : [],
        },
        loading: open ? state.limitsLoading : unsettled,
        error: open ? state.limitsError : null,
        pending: open ? state.pending : null,
        confirming: null,
        errors: {
            action: open ? state.actionError : null,
            fields: open && state.invalidField && state.actionError
                ? { [state.invalidField]: state.actionError }
                : {},
        },
        can,
        access: view.level,
        form: {
            editingId: editing ? editing.id : null,
            draft: open ? state.draft : EMPTY_DRAFT,
            quantity: open ? resolveQuantity(state, state.draft.quantity) : "",
            ceiling: open ? { ...ceilingOf(state) } : {},
            saved: open && state.saved,
        },
        readDenied,
    };
}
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
export function createUsageLimitsFlow(options) {
    const { fs } = options;
    const loadLimits = (rt) => {
        rt.update({ limitsLoading: true });
        return rt.read("limits", async (signal) => {
            let page = await fs.usageLimits.list({ signal });
            const rows = [...page.data];
            while (page.pagination.hasMore) {
                page = await fs.usageLimits.list({
                    signal,
                    limit: page.pagination.limit,
                    offset: page.pagination.offset + page.pagination.limit,
                });
                rows.push(...page.data);
            }
            return rows;
        }, (limits) => ({ limits, limitsLoading: false, limitsError: null }), (error) => ({
            limitsLoading: false,
            limitsError: publicError("load_failed", error),
        }));
    };
    const load = (runtime) => {
        // Shown without `usage_limit:read`: the list would be refused, so nothing
        // is read and the snapshot says `readDenied`.
        if (readDeniedIn(runtime.view()))
            return;
        void loadLimits(runtime);
        // Supporting reads: each only enriches the view, so a failure leaves the
        // plain form and caps without usage rather than an error.
        void runtime.read("usage", (signal) => fs.usage.snapshot(undefined, { signal }), (usage) => ({
            usageSummary: usage.summary ?? {},
            meterLabels: usage.meterLabels ?? {},
        }));
        void runtime.read("me", (signal) => fs.me({ signal }), (me) => ({ displayDims: me?.subscriber?.displayDims ?? [] }));
    };
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        scope: () => clientScope(fs),
        load,
    });
    // Another flow or read hook changed the limits: show the fresh list.
    const onOtherChange = () => {
        if (rt.isActive() && !readDeniedIn(rt.view()))
            void loadLimits(rt);
    };
    const stopListening = onResourceChanged(fs, USAGE_LIMITS_RESOURCE, onOtherChange);
    /** The checks every mutating action starts with. */
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        if (rt.state().pending)
            return failed(FLOW_ERRORS.busy);
        return null;
    }
    /** Run one mutation: mark it pending, refetch the list before it settles
     *  (so the row and the "saved" note appear together), map a failure to
     *  public words, and drop the result if access closed meanwhile. */
    async function run(pending, code, operation, onSuccess) {
        // What the run needs is settled here, when it starts: `save` creates or
        // updates (an `id` means a limit is being edited), and a later change of
        // the form must not change which permission ends it. Every action also
        // needs the list itself (`usage_limit:read`): without it the form and
        // the limits are not shown, so nothing may be written into them.
        const permission = pending.action !== "save"
            ? ACTION_PERMISSIONS[pending.action]
            : pending.id
                ? UPDATE_PERMISSION
                : CREATE_PERMISSION;
        const op = rt.operation({
            requires: () => {
                const view = rt.view();
                return !readDeniedIn(view) && holds(view.access, permission);
            },
        });
        rt.update({
            pending,
            actionError: null,
            invalidField: null,
            saved: false,
        });
        try {
            await operation();
            if (!op.live())
                return op.drop({ pending: null });
            await loadLimits(rt);
            if (!op.live())
                return op.drop({ pending: null });
            rt.update((state) => ({ ...onSuccess(state), pending: null }));
            notifyResourceChanged(fs, USAGE_LIMITS_RESOURCE, onOtherChange);
            return succeeded;
        }
        catch (error) {
            const actionError = publicError(code, error);
            if (op.live())
                rt.update({ pending: null, actionError });
            else
                op.drop({ pending: null });
            return failed(actionError);
        }
    }
    const actions = {
        async updateDraft(input = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.updateDraft)
                return failed(FLOW_ERRORS.notAllowed);
            const patch = {};
            for (const key of Object.keys(EMPTY_DRAFT)) {
                if (input[key] !== undefined)
                    patch[key] = input[key];
            }
            if (patch.scope !== undefined &&
                !USAGE_LIMIT_SCOPES.includes(patch.scope))
                return failed(FLOW_ERRORS.notApplicable);
            if (patch.mode !== undefined &&
                patch.mode !== "BLOCK" &&
                patch.mode !== "NOTIFY")
                return failed(FLOW_ERRORS.notApplicable);
            rt.update((state) => ({
                draft: { ...state.draft, ...patch },
                actionError: null,
                invalidField: null,
                saved: false,
            }));
            return succeeded;
        },
        async beginEdit(input) {
            const refused = refuse("beginEdit");
            if (refused)
                return refused;
            const limit = (rt.state().limits ?? []).find((entry) => entry.id === input.limitId);
            if (!limit)
                return failed(FLOW_ERRORS.notApplicable);
            rt.update({
                editingId: limit.id,
                draft: draftFor(limit),
                actionError: null,
                invalidField: null,
                saved: false,
            });
            return succeeded;
        },
        async cancelEdit() {
            if (rt.state().pending)
                return failed(FLOW_ERRORS.busy);
            rt.update({ editingId: null, draft: EMPTY_DRAFT });
            return succeeded;
        },
        async save() {
            const refused = refuse("save");
            if (refused)
                return refused;
            // A customer may type or pick a quantity's name ("Input tokens"); the
            // platform stores and accepts its key. The field keeps what they
            // entered, so a failed save never swaps the name for the key.
            const typed = rt.state();
            const state = {
                ...typed,
                draft: {
                    ...typed.draft,
                    quantity: resolveQuantity(typed, typed.draft.quantity),
                },
            };
            const { draft } = state;
            const parsed = validateDraft(state);
            if ("field" in parsed) {
                // public-vocabulary-allow(*.message): validateDraft returns fixed, field-level validation copy authored in this file
                const actionError = { code: "invalid_input", message: parsed.message };
                rt.update({ actionError, invalidField: parsed.field, saved: false });
                return failed(actionError);
            }
            const value = draft.quantity === "spend"
                ? { limitCents: parsed.value }
                : { limitUnits: parsed.value };
            const mode = draft.mode === "NOTIFY"
                ? { mode: "NOTIFY", notifyAtPct: parsed.notifyAtPct }
                : { mode: "BLOCK", notifyAtPct: null };
            const editing = editingOf(state);
            return run({ action: "save", ...(editing ? { id: editing.id } : {}) }, "save_failed", () => {
                if (editing) {
                    const body = { ...value, ...mode };
                    return fs.usageLimits.update(editing.id, body);
                }
                const subject = draft.scope === "ORG"
                    ? { scope: "ORG" }
                    : { scope: draft.scope, subjectId: draft.subjectId.trim() };
                const createMode = draft.mode === "NOTIFY"
                    ? { mode: "NOTIFY", notifyAtPct: parsed.notifyAtPct }
                    : { mode: "BLOCK" };
                const body = {
                    ...subject,
                    quantity: draft.quantity,
                    ...value,
                    ...createMode,
                };
                return fs.usageLimits.create(body);
            }, () => ({ editingId: null, draft: EMPTY_DRAFT, saved: true }));
        },
        async remove(input) {
            const refused = refuse("remove");
            if (refused)
                return refused;
            return run({ action: "remove", id: input.limitId }, "remove_failed", () => fs.usageLimits.delete(input.limitId), (state) => state.editingId === input.limitId
                ? { editingId: null, draft: EMPTY_DRAFT }
                : {});
        },
        async dismissError() {
            rt.update({ actionError: null, invalidField: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess(access) {
            const wasDenied = readDeniedIn(rt.view());
            rt.setAccess(access);
            // The read permission arrived while the flow stayed open: read now.
            if (wasDenied && rt.isActive() && !readDeniedIn(rt.view()))
                load(rt);
        },
        dispose() {
            stopListening();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: options.businessId,
            organizationId: options.organizationId,
        }),
    };
}
