// The styling contract of a feature's parts, declared as data: every part name
// (its `data-slot` is `<feature>-<part>`) and the state attributes it emits.
// The React part helper is typed against this list, and the generated public
// contract is built from it — so a part cannot emit an undeclared attribute.
/**
 * Declare a feature's parts.
 *
 * ```ts
 * export const apiKeysParts = defineParts("api-keys", {
 *   root: ["status", "access"],
 *   "revoke-button": ["disabled", "destructive", "confirm"],
 * });
 * ```
 */
export function defineParts(feature, parts) {
    for (const states of Object.values(parts))
        Object.freeze(states);
    return Object.freeze({ feature, parts: Object.freeze(parts) });
}
/** `"revokeButton"` / `"keyKind"` → `"revoke-button"` / `"key-kind"`. */
export function kebab(name) {
    return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
/** The `data-slot` value of a part. */
export function slotName(feature, part) {
    return `${feature}-${part}`;
}
