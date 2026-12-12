// The data erasure flow: a signed-in customer deletes the data this site
// holds about them, with no markup.
//
// Deleting cannot be undone, so it is ALWAYS two steps: `erase` only opens the
// confirm step, and `confirm` sends the request — and only once the customer
// has typed the site's name. There is no action that deletes in one call.
//
// A team member removes their own data (`scope: "self"`); a team manager may
// also erase the organization's (`scope: "customer"`). Once a request is
// admitted the flow polls it, and signs the customer out when it completes.
//
// Fed by its host (`setInput`): who the customer is comes from reads the
// React layer already makes.
import { FartherShoreApiError } from "../errors/index.js";
import { mePath } from "../resources/_shared.js";
import { createInputFlow, } from "./input-flow.js";
import { clientScope, defineActions, defineParts, failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/* ── Actions ───────────────────────────────────────────────────── */
/** Every action the data erasure flow offers. */
export const dataErasureActions = defineActions({
    erase: {
        input: {
            scope: {
                type: "string",
                description: '"self" (the default) for the customer\'s own data, "customer" for the whole organization\'s.',
            },
        },
        label: "Delete my data for this site",
        destructive: true,
        confirm: true,
    },
    updateConfirmation: {
        input: {
            value: {
                type: "string",
                required: true,
                description: "What the customer has typed as the site's name.",
            },
        },
        label: "Site name",
    },
    confirm: { label: "Confirm deletion", destructive: true },
    cancel: { label: "Keep my data" },
});
/* ── Parts (the styling contract) ──────────────────────────────── */
/** Every `Account.Erasure.*` part and the state attributes it emits. */
export const dataErasureParts = defineParts("data-erasure", {
    root: ["status"],
    title: [],
    description: [],
    status: ["status"],
    "read-error": ["code"],
    refusal: ["code"],
    attention: [],
    "erase-button": ["disabled", "destructive", "confirm", "scope"],
    confirm: ["scope"],
    "confirm-dialog": [],
    "confirm-title": [],
    "confirm-help": [],
    "confirm-label": [],
    "confirm-input": ["invalid"],
    "confirm-error": ["code"],
    "confirm-button": ["disabled", "destructive"],
    "cancel-button": ["disabled"],
    error: ["code"],
});
export const dataErasureCopy = Object.freeze({
    label: "Delete site data",
    title: "Delete my data for this site",
    description: "This deletes your profile for this site, your API keys and your preferences; an active subscription is cancelled first. Billing and usage records are kept without your personal details for financial and legal obligations. Your sign-in is not deleted because it is shared with other sites you use.",
    noRequest: "No deletion request recorded.",
    requestStatus: (status) => `Data deletion: ${status}.`,
    eraseSelf: "Delete my data for this site",
    eraseSelfInTeam: "Remove my own data",
    eraseOrganization: "Delete this organization's data",
    confirmSelfTitle: "Delete your data?",
    confirmOrganizationTitle: "Delete this organization's data?",
    confirmHelp: (siteName) => `This cannot be undone. Type ${siteName} to confirm.`,
    confirmLabel: "Site name",
    confirm: "Confirm deletion",
    cancel: "Keep my data",
    errors: Object.freeze({}),
});
/** The default text of every failure code. */
export const DATA_ERASURE_MESSAGES = {
    unsettled_money: "Settle outstanding payments or cancel your subscription in Billing first, then try again. Contact this site's support if you need help.",
    organization_authority: "Ask an organization admin to delete the organization's data. You can still remove your own data.",
    confirmation_mismatch: "The name did not match. Type this site's display name to confirm.",
    request_failed: "Could not request deletion. Please try again.",
    status_unavailable: "Could not read deletion status. Reload this page to try again.",
    needs_attention: "Your request needs attention. Contact this site's support to resume it.",
    sign_out_failed: "Your profile was removed and your activity is no longer linked to you. Any remaining analytics records are scheduled for deletion. Please sign out of this site.",
};
/** The platform's refusal codes, as this flow's stable codes. */
const REFUSAL_CODES = {
    CUSTOMER_ERASURE_UNSETTLED_MONEY: "unsettled_money",
    CUSTOMER_ERASURE_ORGANIZATION_AUTHORITY: "organization_authority",
    CUSTOMER_ERASURE_CONFIRMATION_MISMATCH: "confirmation_mismatch",
};
const flowError = (code) => ({
    code,
    message: DATA_ERASURE_MESSAGES[code],
});
/** Merge copy overrides onto the defaults. */
export function resolveDataErasureCopy(overrides) {
    if (!overrides)
        return dataErasureCopy;
    return {
        ...dataErasureCopy,
        ...overrides,
        errors: { ...dataErasureCopy.errors, ...overrides.errors },
    };
}
/* ── Implementation ────────────────────────────────────────────── */
/** How often an admitted request is re-read. */
export const DATA_ERASURE_POLL_MS = 5000;
const initial = () => ({
    scope: "self",
    request: null,
    confirming: false,
    confirmation: "",
    submitting: false,
    actionError: null,
    readError: null,
    signOut: "idle",
});
const normalize = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
/** A body that names no status is not a request: showing it would print the
 *  missing status into the page. */
const asRequest = (wire) => wire != null && typeof wire.status === "string" ? wire : null;
const isProcessing = (request) => request?.status === "pending" || request?.status === "running";
function derive(state, input, disposed) {
    const open = !disposed && input.signedIn && input.hasCustomer;
    const { request } = state;
    // A request that is underway, done or stuck blocks starting another.
    const inProgress = request != null &&
        ["pending", "running", "completed", "failed"].includes(request.status);
    const matches = input.siteName.length > 0 &&
        normalize(state.confirmation) === normalize(input.siteName);
    const refusalCode = request?.code ? REFUSAL_CODES[request.code] : undefined;
    const selfAvailable = open && !inProgress && !!input.siteName && !input.organizationsLoading;
    const organizationAvailable = open && input.team && input.canEraseOrganization && !inProgress;
    const mayConfirmScope = state.scope === "self" || (input.team && input.canEraseOrganization);
    return {
        status: !open
            ? "closed"
            : state.submitting
                ? "submitting"
                : state.confirming
                    ? "confirming"
                    : isProcessing(request)
                        ? "processing"
                        : request?.status === "completed"
                            ? "completed"
                            : request?.status === "failed"
                                ? "needsAttention"
                                : "idle",
        data: {
            request: open && request ? { status: request.status } : null,
            refusal: open && refusalCode ? flowError(refusalCode) : null,
            siteName: open ? input.siteName : "",
            team: open && input.team,
            scopes: !open
                ? []
                : [
                    { scope: "self", available: selfAvailable },
                    ...(input.team && input.canEraseOrganization
                        ? [
                            {
                                scope: "customer",
                                available: organizationAvailable,
                            },
                        ]
                        : []),
                ],
            signedOut: state.signOut === "done",
        },
        loading: false,
        error: open ? state.readError : null,
        pending: open && state.submitting ? { action: "confirm" } : null,
        confirming: open && state.confirming ? { action: "erase", id: state.scope } : null,
        errors: { action: open ? state.actionError : null, fields: {} },
        can: {
            erase: selfAvailable || organizationAvailable,
            updateConfirmation: open && state.confirming,
            confirm: open &&
                state.confirming &&
                matches &&
                !state.submitting &&
                mayConfirmScope,
            cancel: open && state.confirming && !state.submitting,
        },
        access: open ? "granted" : "denied",
        confirmation: {
            scope: state.scope,
            value: open ? state.confirmation : "",
            matches: open && matches,
        },
    };
}
/**
 * Create the data erasure flow.
 *
 * ```ts
 * const flow = createDataErasureFlow({ fs, signOut, input });
 * await flow.actions.erase();                       // opens the confirm step
 * await flow.actions.updateConfirmation({ value: "Acme" });
 * await flow.actions.confirm();                     // sends the request
 * ```
 *
 * In React use `useDataErasureFlow()`.
 */
export function createDataErasureFlow(options) {
    const { fs } = options;
    // Reads of the request are numbered: a read that started before a submit
    // must not overwrite what the submit returned.
    let submits = 0;
    let cycleKey = null;
    let cycle = null;
    const statusPath = () => mePath(fs.context.businessId ?? "", "/data-erasure");
    // Everything here is one organization's: the client's, and the one in the
    // input. A read, a poll or a sign-out started under one is never applied
    // under another.
    const scopeOf = (input) => `${clientScope(fs)}|${input.organizationId ?? ""}`;
    function read(core, current) {
        const scope = core.state().scope;
        const version = submits;
        const startedUnder = scopeOf(core.input());
        // The answer is the organization's the read was sent for. If the client
        // has moved on, nothing of it is kept; the flow is synced instead so the
        // new organization's request is read.
        const mine = () => {
            if (!current.live)
                return false;
            if (scopeOf(core.input()) === startedUnder)
                return true;
            core.update({});
            return false;
        };
        return fs
            .core({ method: "GET", path: statusPath(), query: { scope } })
            .then((request) => {
            if (mine() && version === submits)
                core.update({ request: asRequest(request), readError: null });
        }, () => {
            if (mine())
                core.update({ readError: flowError("status_unavailable") });
        });
    }
    function sync(core) {
        const state = core.state();
        const input = core.input();
        const active = !core.disposed() &&
            core.hasSubscribers() &&
            !!fs.context.businessId &&
            input.hasCustomer;
        const processing = isProcessing(state.request);
        const key = active
            ? [scopeOf(input), state.scope, processing].join("|")
            : null;
        if (key !== cycleKey) {
            if (cycle) {
                cycle.live = false;
                if (cycle.timer !== undefined)
                    clearInterval(cycle.timer);
            }
            cycleKey = key;
            cycle = null;
            if (key !== null) {
                const current = { live: true };
                cycle = current;
                void read(core, current);
                if (processing)
                    current.timer = setInterval(() => void read(core, current), DATA_ERASURE_POLL_MS);
            }
        }
        // The data is gone: the session that could read it ends too.
        if (active &&
            state.request?.status === "completed" &&
            state.signOut === "idle") {
            core.update({ signOut: "running" });
            const startedUnder = scopeOf(input);
            const mine = () => scopeOf(core.input()) === startedUnder;
            void options.signOut().then(() => {
                if (mine())
                    core.update({ signOut: "done" });
            }, () => {
                if (mine())
                    core.update({
                        signOut: "failed",
                        actionError: flowError("sign_out_failed"),
                    });
            });
        }
    }
    const core = createInputFlow({
        initial,
        input: {
            signedIn: false,
            hasCustomer: false,
            siteName: "",
            team: false,
            canEraseOrganization: false,
            organizationsLoading: false,
            organizationId: null,
            ...options.input,
        },
        derive,
        sync,
        // Everything here is one organization's: the request read, the confirm
        // step and what was typed into it. Under another organization (the
        // client's, or the one in the input) the flow starts over, so `confirm`
        // can only send what was typed for the organization it is sent for.
        scope: scopeOf,
    });
    const actions = {
        async erase(input = {}) {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            const scope = input.scope === "customer" ? "customer" : "self";
            const offered = core
                .getSnapshot()
                .data.scopes.find((entry) => entry.scope === scope);
            if (!offered)
                return failed(FLOW_ERRORS.notAllowed);
            if (!offered.available)
                return failed(FLOW_ERRORS.notApplicable);
            // Nothing is sent yet: deleting waits for `confirm`.
            core.update({
                scope,
                confirmation: "",
                actionError: null,
                confirming: true,
            });
            return succeeded;
        },
        async updateConfirmation(input) {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            if (!core.state().confirming)
                return failed(FLOW_ERRORS.notApplicable);
            core.update({ confirmation: input.value });
            return succeeded;
        },
        async confirm() {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            const state = core.state();
            if (state.submitting)
                return failed(FLOW_ERRORS.busy);
            if (!state.confirming)
                return failed(FLOW_ERRORS.notApplicable);
            if (!core.getSnapshot().can.confirm)
                return failed(core.getSnapshot().confirmation.matches
                    ? FLOW_ERRORS.notAllowed
                    : flowError("confirmation_mismatch"));
            const { scope, confirmation } = state;
            // The answer belongs to the organization it was asked for: after a
            // switch it is not shown (the status read for the new one is).
            // Nor does it go on once the host says the customer may no longer ask
            // for this (signed out, or the organization's erasure withdrawn).
            const op = core.operation({
                requires: (input) => input.signedIn &&
                    input.hasCustomer &&
                    (scope === "self" || (input.team && input.canEraseOrganization)),
            });
            // Lets go of the confirm step only if it is still this run's: a
            // request sent since (for the next organization) keeps its own guard.
            const stale = () => op.drop({ submitting: false, confirming: false });
            core.update({ submitting: true, actionError: null });
            submits += 1;
            try {
                const request = await fs.core({
                    method: "POST",
                    path: statusPath(),
                    body: { confirmationName: confirmation, scope },
                });
                if (!op.live())
                    return stale();
                core.update({
                    request: asRequest(request),
                    confirming: false,
                    submitting: false,
                });
                return succeeded;
            }
            catch (error) {
                const code = error instanceof FartherShoreApiError
                    ? (REFUSAL_CODES[error.code] ?? "request_failed")
                    : "request_failed";
                const actionError = flowError(code);
                if (!op.live())
                    return stale();
                core.update({ actionError });
                // The refusal may have been recorded: show what the platform now says.
                try {
                    const request = await fs.core({
                        method: "GET",
                        path: statusPath(),
                        query: { scope },
                    });
                    if (!op.live())
                        return stale();
                    core.update({ request: asRequest(request) });
                }
                catch {
                    if (!op.live())
                        return stale();
                    core.update({ readError: flowError("status_unavailable") });
                }
                core.update({ submitting: false });
                return failed(actionError);
            }
        },
        async cancel() {
            if (core.state().submitting)
                return failed(FLOW_ERRORS.busy);
            core.update({ confirming: false });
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
