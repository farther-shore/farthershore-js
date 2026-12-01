// The component access flow: per-component gate policies, with no markup.
//
// Lists every managed portal component plus any `custom:<slug>` component
// that already has a setting, and lets an organization admin choose, per
// component, the permission a member needs and what a member without it sees
// (`hide` / `disable` / `readOnly` / `denied`). Writes go through
// `fs.rbac.componentPolicies.update()`; a 409 `GOVERNED_BY_CHANGE_SET` means
// change control governs these rows and is reported as such.
//
// The whole flow is hidden — and reads nothing — unless the viewer may manage
// roles (the host's `canManage`, else the member's own `team:manage_rbac`).
//
// UX ONLY: these policies drive the SDK's component-policy resolver; the
// gateway's permission check remains the security boundary.
import { COMPONENT_GATE_MODES, DATA_FLOOR_COMPONENT_KEYS, isComponentGateMode, isCustomComponentKey, isSensitiveComponentKey, MANAGED_COMPONENT_DEFAULTS, resolveComponentPolicy, } from "../component-policy.js";
import { FartherShoreApiError, toPublicMessage } from "../errors/index.js";
import { COMPONENT_ACCESS_RESOURCE, isForbidden, isRolesUnused, MANAGE_ACCESS_PERMISSION, sameOptions, } from "./access-shared.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, holds, notifyResourceChanged, onResourceChanged, resolveCan, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const componentKey = {
    componentKey: {
        type: "string",
        required: true,
        description: "A managed component id or a `custom:<slug>` key.",
    },
};
/** Every action the component access flow offers. */
export const componentAccessActions = defineActions({
    updateDraft: {
        input: {
            ...componentKey,
            permission: {
                type: "string",
                description: 'The permission the component requires. "" means the component\'s default.',
            },
            gateMode: {
                type: "string",
                description: "What a member without the permission sees: hide, disable, readOnly or denied.",
            },
        },
        label: "Edit the policy",
    },
    save: { input: componentKey, label: "Save" },
    dismissError: { label: "Dismiss" },
});
/** The permission each action needs. The host's `canManage` decides it
 *  outright when given. */
const ACTION_PERMISSIONS = {
    updateDraft: MANAGE_ACCESS_PERMISSION,
    save: MANAGE_ACCESS_PERMISSION,
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `ComponentAccess.*` part and the state attributes it emits. */
export const componentAccessParts = defineParts("component-access", {
    root: ["status", "access"],
    "load-error": ["code"],
    head: [],
    title: [],
    description: [],
    "action-error": ["code"],
    table: [],
    caption: [],
    columns: [],
    list: [],
    row: ["kind", "pending", "saved"],
    "component-key": [],
    "permission-label": [],
    "permission-select": ["disabled"],
    "floor-note": [],
    "gate-mode-label": [],
    "gate-mode-select": ["disabled", "mode"],
    "save-button": ["disabled", "pending", "saved"],
});
export const componentAccessCopy = Object.freeze({
    title: "Component access",
    description: "Control which permission each portal component requires and how it renders for members who lack it. Leave the permission blank to keep the component's default.",
    caption: "Component access policies",
    componentColumn: "Component",
    permissionColumn: "Required permission",
    gateModeColumn: "When denied",
    actionsColumn: "Actions",
    permissionFor: (key) => `Required permission for ${key}`,
    gateModeFor: (key) => `Gate mode for ${key}`,
    defaultPermission: (managedDefault) => managedDefault ? `Default (${managedDefault})` : "Default",
    floorIntro: "Always also requires",
    floorOutro: "— a selection here is an additional requirement, not a replacement.",
    gateMode: (mode) => mode,
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    savePolicyFor: (key) => `Save policy for ${key}`,
    loadError: "Component access policies could not be loaded. Refresh to retry.",
    errors: Object.freeze({}),
});
const GOVERNED_MESSAGE = "Component access is governed by change control for this organization. Propose this change through a change set instead of editing it directly.";
/** Merge copy overrides onto the defaults. */
export function resolveComponentAccessCopy(overrides) {
    if (!overrides)
        return componentAccessCopy;
    return {
        ...componentAccessCopy,
        ...overrides,
        errors: { ...componentAccessCopy.errors, ...overrides.errors },
    };
}
function saveError(error) {
    if (error instanceof FartherShoreApiError &&
        (error.code === "GOVERNED_BY_CHANGE_SET" || error.status === 409)) {
        return { code: "governed", message: GOVERNED_MESSAGE };
    }
    return {
        code: "save_failed",
        message: toPublicMessage(error, "Failed to save the component policy"),
    };
}
const initial = () => ({
    load: "idle",
    loadError: null,
    catalog: [],
    overlays: [],
    drafts: {},
    savedKey: null,
    requested: false,
    pending: null,
    actionError: null,
});
/** A row's draft before it is edited: the overlay's permission, and the LIVE
 *  resolved gate mode (the overlay's, else what the resolver would use). */
function draftFor(key, overlays) {
    const overlay = overlays.find((row) => row.componentKey === key);
    const gateMode = overlay?.gateMode != null && isComponentGateMode(overlay.gateMode)
        ? overlay.gateMode
        : resolveComponentPolicy(key, overlays).gateMode;
    return { permission: overlay?.requiredPermission ?? "", gateMode };
}
/** Every managed component, plus custom components that already carry an
 *  override row (the only way to learn they exist). */
function componentKeys(overlays) {
    return [
        ...Object.keys(MANAGED_COMPONENT_DEFAULTS),
        ...overlays
            .map((row) => row.componentKey)
            .filter((key) => isCustomComponentKey(key) && !(key in MANAGED_COMPONENT_DEFAULTS)),
    ];
}
const draftOf = (state, key) => state.drafts[key] ?? draftFor(key, state.overlays);
/**
 * Create the component access flow for one client and scope.
 *
 * ```ts
 * const flow = createComponentAccessFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.updateDraft({ componentKey: "usage_card", gateMode: "denied" });
 * await flow.actions.save({ componentKey: "usage_card" });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber, and only once the viewer may manage
 * roles. In React use `useComponentAccessFlow()`.
 */
export function createComponentAccessFlow(input) {
    const { fs } = input;
    let options = { canManage: input.canManage };
    /** The viewer may manage: an editable level, then the host's word, else
     *  the member's own permission. */
    const manages = (view) => view.level === "granted" &&
        (options.canManage ?? holds(view.access, MANAGE_ACCESS_PERMISSION));
    function derive(state, view) {
        const { open } = view;
        const manage = open && manages(view);
        const ready = manage && state.load === "ready";
        const base = resolveCan(view.access, ACTION_PERMISSIONS);
        const status = !open
            ? "closed"
            : !manage
                ? "hidden"
                : state.load === "idle" || state.load === "loading"
                    ? "loading"
                    : state.load === "hidden"
                        ? "hidden"
                        : state.load === "error"
                            ? "error"
                            : state.pending
                                ? "saving"
                                : "ready";
        const catalogPermissions = state.catalog.flatMap((entry) => entry.permissions);
        return {
            status,
            data: {
                components: ready
                    ? componentKeys(state.overlays).map((key) => {
                        const draft = draftOf(state, key);
                        const managedDefault = MANAGED_COMPONENT_DEFAULTS[key]?.permission ?? null;
                        return {
                            componentKey: key,
                            kind: key in MANAGED_COMPONENT_DEFAULTS ? "managed" : "custom",
                            managedDefault,
                            floor: managedDefault !== null &&
                                (DATA_FLOOR_COMPONENT_KEYS.includes(key) ||
                                    isSensitiveComponentKey(key)),
                            permission: draft.permission,
                            gateMode: draft.gateMode,
                            permissionOptions: draft.permission &&
                                !catalogPermissions.includes(draft.permission)
                                ? [draft.permission, ...catalogPermissions]
                                : [...catalogPermissions],
                            saved: state.savedKey === key,
                        };
                    })
                    : [],
                gateModes: ready ? [...COMPONENT_GATE_MODES] : [],
            },
            loading: status === "loading",
            error: manage ? state.loadError : null,
            pending: manage ? state.pending : null,
            confirming: null,
            errors: { action: manage ? state.actionError : null, fields: {} },
            can: {
                ...base,
                updateDraft: ready,
                save: ready,
            },
            access: view.level,
        };
    }
    const readMe = (runtime) => runtime.read("me", (signal) => fs.me({ signal }), (me) => ({ overlays: me?.componentAccessPolicies ?? [] }), 
    // Without the overrides every row shows its default.
    () => ({ overlays: [] }));
    const readCatalog = (runtime) => {
        if (runtime.state().load !== "ready")
            runtime.update({ load: "loading", loadError: null });
        return runtime.read("catalog", (signal) => fs.rbac.catalog({ signal }), (catalog) => ({ load: "ready", loadError: null, catalog }), (error) => isRolesUnused(error) || isForbidden(error)
            ? { load: "hidden", loadError: null }
            : {
                load: "error",
                // The panel's own words: the platform's reason is not shown.
                loadError: {
                    code: "load_failed",
                    message: componentAccessCopy.loadError,
                },
            });
    };
    /** Start the reads once the viewer is known to be allowed to manage. */
    const sync = (runtime) => {
        if (runtime.isActive() &&
            !runtime.state().requested &&
            manages(runtime.view())) {
            runtime.update({ requested: true });
            void readCatalog(runtime);
            void readMe(runtime);
        }
    };
    const rt = createFlowRuntime({
        initial,
        access: input.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            runtime.update({ requested: false });
            sync(runtime);
        },
    });
    // Another flow on this client saved a component's access: show what is
    // now stored. A draft being edited is kept (drafts are per component).
    const onOtherChange = () => {
        if (rt.isActive() && rt.state().requested)
            void readMe(rt);
    };
    const stopListening = onResourceChanged(fs, COMPONENT_ACCESS_RESOURCE, onOtherChange);
    function refuse(action) {
        if (rt.view().disposed)
            return failed(FLOW_ERRORS.disposed);
        if (!rt.getSnapshot().can[action])
            return failed(FLOW_ERRORS.notAllowed);
        return null;
    }
    const known = (key) => componentKeys(rt.state().overlays).includes(key);
    const actions = {
        async updateDraft(next) {
            const refused = refuse("updateDraft");
            if (refused)
                return refused;
            if (!known(next.componentKey))
                return failed(FLOW_ERRORS.notApplicable);
            if (next.gateMode !== undefined && !isComponentGateMode(next.gateMode))
                return failed(FLOW_ERRORS.notApplicable);
            const state = rt.state();
            rt.update({
                drafts: {
                    ...state.drafts,
                    [next.componentKey]: {
                        ...draftOf(state, next.componentKey),
                        ...(next.permission !== undefined
                            ? { permission: next.permission }
                            : {}),
                        ...(next.gateMode !== undefined
                            ? { gateMode: next.gateMode }
                            : {}),
                    },
                },
            });
            return succeeded;
        },
        async save({ componentKey: key }) {
            const refused = refuse("save");
            if (refused)
                return refused;
            if (rt.state().pending)
                return failed(FLOW_ERRORS.busy);
            if (!known(key))
                return failed(FLOW_ERRORS.notApplicable);
            const draft = draftOf(rt.state(), key);
            // Ends when the host's `canManage` or the permission is taken away.
            const op = rt.operation({ requires: () => manages(rt.view()) });
            rt.update({
                pending: { action: "save", id: key },
                actionError: null,
                savedKey: null,
            });
            try {
                await fs.rbac.componentPolicies.update({
                    componentKey: key,
                    requiredPermission: draft.permission || null,
                    gateMode: draft.gateMode,
                });
                if (!op.live())
                    return op.drop({ pending: null });
                rt.update({ pending: null, savedKey: key });
                // Re-read the overrides so the rows show what is now stored.
                void readMe(rt);
                notifyResourceChanged(fs, COMPONENT_ACCESS_RESOURCE, onOtherChange);
                return succeeded;
            }
            catch (error) {
                const actionError = saveError(error);
                if (op.live())
                    rt.update({ pending: null, actionError });
                else
                    op.drop({ pending: null });
                return failed(actionError);
            }
        },
        async dismissError() {
            rt.update({ actionError: null });
            return succeeded;
        },
    };
    return {
        getSnapshot: rt.getSnapshot,
        subscribe: rt.subscribe,
        hasSubscribers: rt.hasSubscribers,
        setAccess(access) {
            rt.setAccess(access);
            sync(rt);
        },
        setOptions(next) {
            if (sameOptions(options, next))
                return;
            options = { canManage: next.canManage };
            rt.update({});
            sync(rt);
        },
        dispose() {
            stopListening();
            rt.dispose();
        },
        actions,
        scope: Object.freeze({
            businessId: input.businessId,
            organizationId: input.organizationId,
        }),
    };
}
