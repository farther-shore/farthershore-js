// The access requests inbox flow: approving or denying members' requests for
// a permission, with no markup.
//
// Nothing is read or shown unless the host offers the inbox (`canManage`).
// It also hides itself when the business does not use roles or the platform
// refuses the list. Approving grants the permission to that member at once.
import { toPublicMessage } from "../errors/index.js";
import { memberLabel } from "../member-label.js";
import { ACCESS_REQUESTS_RESOURCE, createMutations, isForbidden, isRolesUnused, sameOptions, } from "./access-shared.js";
import { createFlowRuntime, defineActions, defineParts, failed, FLOW_ERRORS, notifyResourceChanged, onResourceChanged, succeeded, clientScope, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
const requestId = {
    requestId: {
        type: "string",
        required: true,
        description: "The pending request's id.",
    },
};
/** Every action the access requests inbox offers. */
export const accessRequestsInboxActions = defineActions({
    approve: { input: requestId, label: "Approve" },
    deny: { input: requestId, label: "Deny", destructive: true },
    dismissError: { label: "Dismiss" },
});
/**
 * What each action needs. Approving and denying need the host to offer the
 * inbox (`canManage`) and an editable level: they are refused inside a
 * read-only gate. They need no permission claim of their own — the platform
 * enforces who may resolve a request — so `"manager"` below is resolved by
 * this flow, not looked up as a permission.
 */
const ACTION_RULES = {
    approve: "manager",
    deny: "manager",
    dismissError: "always",
};
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `AccessRequests.*` part and the state attributes it emits. */
export const accessRequestsInboxParts = defineParts("access-requests", {
    root: ["status", "access"],
    "load-error": ["code"],
    header: [],
    title: [],
    "action-error": ["code"],
    empty: [],
    list: [],
    request: ["pending"],
    "request-summary": [],
    "request-actions": [],
    "approve-button": ["disabled", "pending"],
    "deny-button": ["disabled", "pending", "destructive"],
});
export const accessRequestsInboxCopy = Object.freeze({
    title: "Access requests",
    empty: "No pending requests.",
    wants: "wants",
    approve: "Approve",
    deny: "Deny",
    loadError: "Access requests could not be loaded.",
    errors: Object.freeze({}),
});
const ERROR_FALLBACK = {
    load_failed: accessRequestsInboxCopy.loadError,
    resolve_failed: "Failed to resolve the request",
};
/** Merge copy overrides onto the defaults. */
export function resolveAccessRequestsInboxCopy(overrides) {
    if (!overrides)
        return accessRequestsInboxCopy;
    return {
        ...accessRequestsInboxCopy,
        ...overrides,
        errors: { ...accessRequestsInboxCopy.errors, ...overrides.errors },
    };
}
function publicError(code, error) {
    return { code, message: toPublicMessage(error, ERROR_FALLBACK[code]) };
}
const initial = () => ({
    load: "idle",
    loadError: null,
    requests: [],
    pending: null,
    actionError: null,
});
/**
 * Create the access requests inbox flow for one client and scope.
 *
 * ```ts
 * const flow = createAccessRequestsInboxFlow({
 *   fs, businessId, organizationId, access, canManage: true,
 * });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.approve({ requestId });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber. In React use
 * `useAccessRequestsInboxFlow()`.
 */
export function createAccessRequestsInboxFlow(input) {
    const { fs } = input;
    let options = {
        canManage: input.canManage,
    };
    const offered = () => options.canManage === true;
    function derive(state, view) {
        const { open } = view;
        const shown = open && offered() && state.load !== "hidden";
        const ready = shown && state.load === "ready";
        const status = !open
            ? "closed"
            : !offered() || state.load === "hidden"
                ? "hidden"
                : state.load === "idle" || state.load === "loading"
                    ? "loading"
                    : state.load === "error"
                        ? "error"
                        : state.pending
                            ? "resolving"
                            : "ready";
        const manager = open && view.level === "granted" && offered();
        const can = {};
        for (const action of Object.keys(ACTION_RULES))
            can[action] = ACTION_RULES[action] === "always" ? open : manager;
        return {
            status,
            data: {
                pending: ready
                    ? state.requests
                        .filter((request) => request.status === "PENDING")
                        .map((request) => ({
                        id: request.id,
                        requestedBy: request.requestedBy,
                        requesterLabel: memberLabel({
                            userExternalId: request.requestedBy,
                            name: request.requestedByName,
                            email: request.requestedByEmail,
                        }),
                        requesterEmail: request.requestedByEmail ?? null,
                        permission: request.permission,
                        note: request.note ?? null,
                    }))
                    : [],
            },
            loading: status === "loading",
            error: shown ? state.loadError : null,
            pending: shown ? state.pending : null,
            confirming: null,
            errors: { action: shown ? state.actionError : null, fields: {} },
            can,
            access: view.level,
        };
    }
    async function read(signal) {
        try {
            return {
                kind: "ready",
                requests: await fs.rbac.accessRequests.list({ signal }),
            };
        }
        catch (error) {
            if (isRolesUnused(error) || isForbidden(error))
                return { kind: "hidden" };
            throw error;
        }
    }
    const load = (runtime, quiet = false) => {
        if (!quiet && runtime.state().load === "idle")
            runtime.update({ load: "loading" });
        return runtime.read("requests", read, (loaded) => loaded.kind === "hidden"
            ? { load: "hidden", loadError: null }
            : { load: "ready", loadError: null, requests: loaded.requests }, (error) => ({
            load: "error",
            loadError: publicError("load_failed", error),
        }));
    };
    /** Read the list once it is offered. */
    const sync = (runtime) => {
        if (runtime.isActive() && offered() && runtime.state().load === "idle")
            void load(runtime);
    };
    const rt = createFlowRuntime({
        initial,
        access: input.access,
        derive,
        scope: () => clientScope(fs),
        load(runtime) {
            if (offered())
                void load(runtime);
        },
    });
    const { refuse, run } = createMutations(rt, () => offered());
    const onOtherChange = () => {
        if (rt.isActive() && offered() && rt.state().load === "ready")
            void load(rt, true);
    };
    const stopListening = onResourceChanged(fs, ACCESS_REQUESTS_RESOURCE, onOtherChange);
    async function decide(action, id) {
        const refused = refuse(action);
        if (refused)
            return refused;
        if (rt.state().load !== "ready")
            return failed(FLOW_ERRORS.notApplicable);
        const result = await run({ action, id }, (error) => publicError("resolve_failed", error), async (op) => {
            await fs.rbac.accessRequests.resolve(id, action);
            // Not read again for a run that ended meanwhile.
            if (op.live())
                await load(rt, true);
        }, () => ({}));
        if (result.ok)
            notifyResourceChanged(fs, ACCESS_REQUESTS_RESOURCE, onOtherChange);
        return result;
    }
    const actions = {
        approve: ({ requestId: id }) => decide("approve", id),
        deny: ({ requestId: id }) => decide("deny", id),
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
            const wasOffered = offered();
            options = { canManage: next.canManage };
            rt.update({});
            // Offered again after being withdrawn: read the list afresh.
            if (!wasOffered &&
                offered() &&
                rt.isActive() &&
                rt.state().load !== "idle")
                void load(rt, true);
            else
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
