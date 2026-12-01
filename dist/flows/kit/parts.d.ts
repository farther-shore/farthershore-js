/** Part name → the state attribute names it emits (camelCase; `pending`
 *  becomes `data-pending`). */
export type PartStates = Readonly<Record<string, readonly string[]>>;
export interface PartsDefinition<P extends PartStates = PartStates> {
    /** The feature prefix of every `data-slot`, e.g. `"api-keys"`. */
    readonly feature: string;
    readonly parts: P;
}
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
export declare function defineParts<const P extends PartStates>(feature: string, parts: P): PartsDefinition<P>;
/** `"revokeButton"` / `"keyKind"` → `"revoke-button"` / `"key-kind"`. */
export declare function kebab(name: string): string;
/** The `data-slot` value of a part. */
export declare function slotName(feature: string, part: string): string;
