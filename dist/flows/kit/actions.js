// Typed action descriptors. A flow declares its actions ONCE in a
// `defineActions` list; the list types the flow's `actions` object and its
// `can` map, feeds the generated public contract, and is the seam a later
// agent bridge reads. Nothing here runs an action.
/**
 * Declare a flow's actions. Returns the same list, frozen and precisely typed.
 *
 * ```ts
 * export const apiKeysActions = defineActions({
 *   rotate: { input: { keyId: { type: "string", required: true } },
 *             label: "Rotate key", destructive: true },
 *   revoke: { input: { keyId: { type: "string", required: true } },
 *             label: "Revoke key", destructive: true, confirm: true },
 *   confirm: { label: "Confirm" },
 * });
 * ```
 */
export function defineActions(actions) {
    for (const descriptor of Object.values(actions)) {
        if (descriptor.input)
            Object.freeze(descriptor.input);
        Object.freeze(descriptor);
    }
    return Object.freeze(actions);
}
/** The ready-made failures every flow returns the same way. */
export const FLOW_ERRORS = {
    /** The viewer may not run this action (`can.<action>` is false). */
    notAllowed: {
        code: "not_allowed",
        message: "You don’t have access to do that.",
    },
    /** Another action is still in flight. */
    busy: { code: "busy", message: "Please wait for the current action." },
    /** There is nothing for this action to act on right now. */
    notApplicable: {
        code: "not_applicable",
        message: "That action isn’t available right now.",
    },
    /** The flow was disposed. */
    disposed: { code: "disposed", message: "This view is no longer active." },
};
/** `{ ok: false, error }`. */
export function failed(error) {
    return { ok: false, error };
}
/** `{ ok: true }`. */
export const succeeded = Object.freeze({ ok: true });
