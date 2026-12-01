// The request access flow: a member asks for a permission, with no markup.
//
// Covers reading the business's permission list and the member's own
// requests, the request form (permission and an optional note), and sending
// it. The feature does not apply when the business does not use roles. Only
// the viewer's OWN requests are ever shown, and none while it is still
// unknown who the viewer is.
import { toPublicMessage } from "../errors/index.js";
import { ACCESS_REQUESTS_RESOURCE, createMutations, isRolesUnused, } from "./access-shared.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, notifyResourceChanged, onResourceChanged, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const formFields = {
    permission: {
        type: "string",
        description: "The permission to ask for, from the business's list.",
    },
    note: { type: "string", description: "Why you need it. Optional." },
};
/** Every action the request access flow offers. */
export const requestAccessActions = defineActions({
    updateForm: { input: formFields, label: "Edit the request" },
    submit: { input: formFields, label: "Request access" },
    dismissError: { label: "Dismiss" },
});
/**
 * What each action needs. Asking for access needs no permission of its own —
 * any member may ask — but it is still a change, so it (and editing the form
 * it sends) is refused inside a read-only gate: `"member"` below means "the
 * viewer is at the `granted` level", resolved by this flow, not a permission
 * claim. Dismissing an error only needs an open flow.
 */
const ACTION_RULES = {
    updateForm: "member",
    submit: "member",
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `RequestAccess.*` part and the state attributes it emits. */
export const requestAccessParts = defineParts("request-access", {
    root: ["status", "access"],
    "load-error": ["code"],
    header: [],
    title: [],
    description: [],
    "action-error": ["code"],
    form: [],
    "permission-field": ["disabled"],
    "note-field": ["disabled"],
    "submit-button": ["disabled", "pending"],
    "my-requests": [],
    "my-request": ["status"],
});
export const requestAccessCopy = Object.freeze({
    title: "Request access",
    description: "Ask an owner for a permission you need. They review and approve it — approval grants it to you immediately.",
    permission: "Permission",
    choosePermission: "Choose a permission…",
    note: "Note (optional)",
    notePlaceholder: "Why you need it",
    submit: "Request access",
    submitting: "Requesting…",
    loadError: "Access requests could not be loaded.",
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    load_failed: requestAccessCopy.loadError,
    submit_failed: "Failed to file the request",
};
/** Merge copy overrides onto the defaults. */
export function resolveRequestAccessCopy(overrides) {
    if (!overrides)
        return requestAccessCopy;
    return {
        ...requestAccessCopy,
        ...overrides,
        errors: { ...requestAccessCopy.errors, ...overrides.errors },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
const initial = () => ({
    load: "loading",
    loadError: null,
    catalog: [],
    requests: [],
    selfId: null,
    permission: "",
    note: "",
    pending: null,
    actionError: null,
});
function resolveActions(view) {
    const open = view.open;
    const member = open && view.level === "granted";
    const can = {};
    for (const action of Object.keys(ACTION_RULES))
        can[action] = ACTION_RULES[action] === "always" ? open : member;
    return can;
}
function derive(state, view) {
    const { open } = view;
    const ready = open && state.load === "ready";
    const status = !open
        ? "closed"
        : state.load !== "ready"
            ? state.load
            : state.pending?.action === "submit"
                ? "submitting"
                : "ready";
    const selfId = state.selfId;
    return {
        status,
        data: {
            permissions: ready
                ? state.catalog.flatMap((entry) => [...entry.permissions])
                : [],
            // Only the caller's own requests — never someone else's while who the
            // caller is remains unknown.
            myRequests: ready && selfId
                ? state.requests
                    .filter((request) => request.requestedBy === selfId)
                    .map((request) => ({
                    id: request.id,
                    permission: request.permission,
                    status: request.status,
                }))
                : [],
        },
        loading: open && state.load === "loading",
        error: open ? state.loadError : null,
        pending: open ? state.pending : null,
        confirming: null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can: resolveActions(view),
        access: view.level,
        form: {
            permission: open ? state.permission : "",
            note: open ? state.note : "",
        },
    };
}
/**
 * Create the request access flow for one client and scope.
 *
 * ```ts
 * const flow = createRequestAccessFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.submit({ permission: "reports:read", note: "Quarterly" });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use `useRequestAccessFlow()`.
 */
export function createRequestAccessFlow(options) {
    const { fs } = options;
    async function read(signal) {
        try {
            const [catalog, requests] = await Promise.all([
                fs.rbac.catalog({ signal }),
                // The list is manager-scoped; a member who may not read it still sees
                // the form, with no requests listed.
                fs.rbac.accessRequests
                    .list({ signal })
                    .catch(() => []),
            ]);
            return { kind: "ready", catalog, requests };
        }
        catch (error) {
            if (isRolesUnused(error))
                return { kind: "hidden" };
            throw error;
        }
    }
    const load = (runtime) => runtime.read("requests", read, (loaded) => loaded.kind === "hidden"
        ? { load: "hidden", loadError: null }
        : {
            load: "ready",
            loadError: null,
            catalog: loaded.catalog,
            requests: loaded.requests,
        }, (error) => ({
        load: "error",
        loadError: publicError("load_failed", error),
    }));
    const rt = createFlowRuntime({
        initial,
        access: options.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            void load(runtime);
            void runtime.read("me", (signal) => fs.me({ signal }), (me) => ({ selfId: me?.member?.userExternalId ?? null }), () => ({ selfId: null }));
        },
    });
    const { refuse, run } = createMutations(rt);
    const onOtherChange = () => {
        if (rt.isActive() && rt.state().load === "ready")
            void load(rt);
    };
    const stopListening = onResourceChanged(fs, ACCESS_REQUESTS_RESOURCE, onOtherChange);
    function applyForm(next) {
        rt.update({
            ...(next.permission !== undefined ? { permission: next.permission } : {}),
            ...(next.note !== undefined ? { note: next.note } : {}),
        });
    }
    const actions = {
        async updateForm(next = {}) {
            if (rt.view().disposed)
                return failed(FLOW_ERRORS.disposed);
            if (!rt.getSnapshot().can.updateForm)
                return failed(FLOW_ERRORS.notAllowed);
            applyForm(next);
            return succeeded;
        },
        async submit(next = {}) {
            const refused = refuse("submit");
            if (refused)
                return refused;
            if (rt.state().load !== "ready")
                return failed(FLOW_ERRORS.notApplicable);
            applyForm(next);
            const { permission, note } = rt.state();
            if (!permission)
                return failed(FLOW_ERRORS.notApplicable);
            const result = await run({ action: "submit" }, (error) => publicError("submit_failed", error), async (op) => {
                await fs.rbac.accessRequests.create({
                    permission,
                    note: note.trim() || undefined,
                });
                // Nothing more is written or read for a run that ended meanwhile.
                if (!op.live())
                    return;
                rt.update({ permission: "", note: "" });
                await load(rt);
            }, () => ({}));
            if (result.ok)
                notifyResourceChanged(fs, ACCESS_REQUESTS_RESOURCE, onOtherChange);
            return result;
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
        setAccess: rt.setAccess,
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
