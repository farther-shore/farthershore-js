/** The value types an action input field may carry. */
export type ActionFieldType = "string" | "string[]" | "boolean" | "number";
/** One field of an action's input. */
export interface ActionField {
    type: ActionFieldType;
    /** A required field must be present. Omitted means optional. */
    required?: boolean;
    /** One line for people and agents reading the action list. */
    description?: string;
}
/** An action's input: field name → field descriptor. */
export type ActionInput = Readonly<Record<string, ActionField>>;
/** One action a flow offers. */
export interface ActionDescriptor {
    /** The input fields. Omit for an action that takes none. */
    input?: ActionInput;
    /** Default public label for the control that runs it. */
    label: string;
    /** The action destroys or replaces something. Descriptive only: parts emit
     *  `data-destructive` from it. */
    destructive?: boolean;
    /** Calling the action first puts the flow in a confirm status; the flow's
     *  `confirm` action then carries it out and `cancel` backs out. Parts emit
     *  `data-confirm` from it. */
    confirm?: boolean;
    /** Notices that must be shown before this action runs (e.g. `"purchase"`). */
    requires?: readonly string[];
}
type FieldValue<F extends ActionField> = F["type"] extends "string" ? string : F["type"] extends "string[]" ? readonly string[] : F["type"] extends "boolean" ? boolean : number;
/** The TypeScript shape of an {@link ActionInput}. */
export type InputOf<I extends ActionInput> = {
    [K in keyof I as I[K] extends {
        required: true;
    } ? K : never]: FieldValue<I[K]>;
} & {
    [K in keyof I as I[K] extends {
        required: true;
    } ? never : K]?: FieldValue<I[K]>;
};
/** A stable public error: `code` for programs, `message` for people. */
export interface FlowError {
    code: string;
    message: string;
}
/** What every action resolves to. An action never rejects: a failure is
 *  returned here and, when it came from the platform, also lands on the
 *  snapshot's `errors.action`. */
export type ActionResult = {
    ok: true;
} | {
    ok: false;
    error: FlowError;
};
/** The callable `actions` object a descriptor list produces. An action whose
 *  input has no required field may be called with no argument. */
export type ActionsOf<A extends Record<string, ActionDescriptor>> = {
    [K in keyof A]: A[K] extends {
        input: infer I extends ActionInput;
    } ? Partial<InputOf<I>> extends InputOf<I> ? (input?: InputOf<I>) => Promise<ActionResult> : (input: InputOf<I>) => Promise<ActionResult> : () => Promise<ActionResult>;
};
/** The action names of a descriptor list. */
export type ActionName<A extends Record<string, ActionDescriptor>> = keyof A & string;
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
export declare function defineActions<const A extends Record<string, ActionDescriptor>>(actions: A): Readonly<A>;
/** The ready-made failures every flow returns the same way. */
export declare const FLOW_ERRORS: {
    /** The viewer may not run this action (`can.<action>` is false). */
    readonly notAllowed: {
        readonly code: "not_allowed";
        readonly message: "You don’t have access to do that.";
    };
    /** Another action is still in flight. */
    readonly busy: {
        readonly code: "busy";
        readonly message: "Please wait for the current action.";
    };
    /** There is nothing for this action to act on right now. */
    readonly notApplicable: {
        readonly code: "not_applicable";
        readonly message: "That action isn’t available right now.";
    };
    /** The flow was disposed. */
    readonly disposed: {
        readonly code: "disposed";
        readonly message: "This view is no longer active.";
    };
};
/** `{ ok: false, error }`. */
export declare function failed(error: FlowError): ActionResult;
/** `{ ok: true }`. */
export declare const succeeded: ActionResult;
export {};
