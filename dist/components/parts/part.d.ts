import { type ComponentPropsWithoutRef, type ForwardRefExoticComponent, type JSX, type ReactElement, type ReactNode, type Ref, type RefAttributes } from "react";
import { type PartsDefinition, type PartStates } from "../../flows/kit/index.js";
/** A state value: `true` emits the bare attribute, a string or number its
 *  value, and `false` / `null` / `undefined` nothing. */
export type PartStateValue = string | number | boolean | null | undefined;
/** The props a part hands to whatever renders it. */
export type PartElementProps = Record<string, unknown> & {
    className?: string;
    children?: ReactNode;
    "data-slot": string;
};
/** Swap a part's element: an element to clone the part's props onto, or a
 *  function given those props and the part's state. */
export type PartRender<State> = ReactElement | ((props: PartElementProps, state: State) => ReactNode);
type Tag = keyof JSX.IntrinsicElements;
/** The props of a part: its element's DOM props, its own props, `render`. */
export type PartProps<T extends Tag, State, Own = unknown> = Omit<ComponentPropsWithoutRef<T>, keyof Own | "children"> & Own & {
    /** Replaces the part's default content. */
    children?: ReactNode;
    /** Swap the rendered element. `data-slot`, state attributes, the
     *  `.fs-*` class and behavior are kept. */
    render?: PartRender<State>;
};
type StateOf<Names extends readonly string[]> = {
    [K in Names[number]]: PartStateValue;
};
/** What a part's `use` returns. `null` renders nothing. */
export type PartResult<Names extends readonly string[]> = {
    /** Default DOM props (role, aria-*, handlers, disabled). The caller's own
     *  props win — those set on the part first, then those on a `render`
     *  element — except that handlers compose (the caller's run first and
     *  `event.preventDefault()` skips the rest) and `disabled` is OR-ed
     *  across all three. */
    props?: Record<string, unknown>;
    /** A state-dependent class, added after the part's stable one. */
    className?: string;
    /** What the part renders inside. Decide it from the caller's `children`
     *  (given to `use`): usually `props.children ?? defaultContent`. */
    children?: ReactNode;
    /** A ref of the part's own (e.g. a dialog's focus trap), attached to the
     *  element beside the ref the caller passes. */
    ref?: Ref<HTMLElement>;
} & (Names[number] extends never ? {
    state?: Record<never, never>;
} : {
    state: StateOf<Names>;
});
/**
 * One ref that sets every ref given; a lone ref is returned as it is.
 *
 * Detaching mirrors what React would have done for each ref on its own: a
 * callback ref that returned a cleanup has that cleanup called, any other is
 * called with (or set to) `null`. Memoize the result on its inputs: a new
 * merged callback detaches and re-attaches every ref.
 *
 * @internal Exported for its tests; `cleanup` is the React version switch.
 */
export declare function mergeRefs<T>(refs: ReadonlyArray<Ref<T> | undefined>, cleanup?: boolean): Ref<T> | undefined;
export interface PartSpec<Ctx, Names extends readonly string[], T extends Tag, Own extends object> {
    /** The element rendered by default. */
    tag: T;
    /** The part's name in JSX, e.g. `"RevokeButton"`. */
    displayName: string;
    /** The stable `.fs-*` class of this element. */
    className?: string;
    /** The names of the part's own props, so they are not put on the element. */
    own?: ReadonlyArray<keyof Own & string>;
    /** Compute the part from the family context and its props. Runs during
     *  render, so it may call hooks. Return `null` to render nothing. */
    use: (ctx: Ctx, props: Own & {
        children?: ReactNode;
    }) => PartResult<Names> | null;
}
export interface PartFamily<Ctx, P extends PartStates> {
    /** Provide the family context. Rendered by the family's `Root` only. */
    Provider: (props: {
        value: Ctx;
        children?: ReactNode;
    }) => ReactNode;
    /** Read the family context from a part or a hook. Throws a config error
     *  naming `<Family.partName>` and the family's top parts when none is
     *  above. */
    useFamily: (partName: string) => Ctx;
    /** Make one part. `name` must be declared in the family's parts list, and
     *  `use` must return exactly the state attributes declared for it. */
    part: <N extends keyof P & string, T extends Tag, Own extends object = Record<never, never>>(name: N, spec: PartSpec<Ctx, P[N], T, Own>) => ForwardRefExoticComponent<PartProps<T, StateOf<P[N]>, Own> & RefAttributes<HTMLElement>>;
}
/**
 * Create a part family for one feature.
 *
 * ```tsx
 * const family = createPartFamily<ApiKeysFlowState, typeof apiKeysParts.parts>({
 *   displayName: "ApiKeys",
 *   definition: apiKeysParts,
 * });
 * const RevokeButton = family.part("revoke-button", {
 *   tag: "button",
 *   displayName: "RevokeButton",
 *   className: "fs-linkbtn fs-linkbtn--danger",
 *   use: (keys, props) => ({
 *     state: { disabled: !keys.can.revoke, destructive: true, confirm: true },
 *     props: { disabled: !keys.can.revoke, onClick: () => … },
 *     children: props.children ?? keys.copy.revoke,
 *   }),
 * });
 * ```
 */
export declare function createPartFamily<Ctx, P extends PartStates>(options: {
    /** The namespace the parts are exported under, e.g. `"ApiKeys"`. */
    displayName: string;
    definition: PartsDefinition<P>;
    /** The parts that provide this family's context, named in the error a
     *  part used outside them throws. @default ["Root"] */
    tops?: readonly string[];
}): PartFamily<Ctx, P>;
export {};
