"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// The part helper: how every feature's named parts are made, so they all keep
// the same contract without each re-implementing it.
//
// A part made here:
//  - reads its family's flow from context and THROWS a config error when used
//    outside the family's top parts (`Root` unless the family names others);
//  - always emits `data-slot="<feature>-<part>"` and its declared state as
//    `data-*` attributes (true → present, false / null → absent);
//  - keeps the element's stable `.fs-*` class and appends `className`, and
//    writes no `class` at all when that leaves nothing;
//  - forwards its ref (merged with a ref its own `use` returns) and every
//    other DOM prop;
//  - takes `render` to swap the element — a React element to clone, or a
//    function `(props, state) => ReactNode` — and keeps every attribute above.
//    A `render` element's own props are merged like the caller's: its
//    `disabled` is OR-ed in, its handlers run before the part's (and
//    `event.preventDefault()` skips the part's), its `style` and class are
//    kept, and its children are the part's children (so a composite part
//    still provides its scope to them). A prop set on the part itself wins
//    over the same plain attribute on the `render` element;
//  - defaults `type="button"` on buttons, so a part is never a stray submit.
import { cloneElement, createContext, createElement, forwardRef, useContext, useMemo, version as reactVersion, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { kebab, slotName, } from "../../flows/kit/index.js";
import { cx } from "../_internal.js";
function composeHandlers(theirs, ours) {
    if (typeof theirs !== "function")
        return ours;
    if (typeof ours !== "function")
        return theirs;
    const handler = (event) => {
        theirs(event);
        if (!event?.defaultPrevented)
            ours(event);
    };
    return handler;
}
function isStyle(value) {
    return typeof value === "object" && value !== null;
}
// React 19 lets a callback ref return a cleanup, called in place of
// `ref(null)`. Before that the return value means nothing and detaching is
// always `ref(null)`.
const REF_CLEANUP = !/^(0|1[0-8])\./.test(reactVersion);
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
export function mergeRefs(refs, cleanup = REF_CLEANUP) {
    const list = [...new Set(refs)].filter((ref) => ref != null);
    if (list.length <= 1)
        return list[0];
    let attached = null;
    const detach = () => {
        const undo = attached;
        attached = null;
        if (undo)
            for (const fn of undo)
                fn();
    };
    return ((node) => {
        detach();
        if (node === null)
            return undefined;
        attached = list.map((ref) => {
            if (typeof ref !== "function") {
                ref.current = node;
                return () => {
                    ref.current = null;
                };
            }
            const returned = ref(node);
            return cleanup && typeof returned === "function"
                ? returned
                : () => void ref(null);
        });
        return cleanup ? detach : undefined;
    });
}
/** `<X.Root>`, or `<X.A>, <X.B> or <X.C>`. */
function partList(family, names) {
    const tags = names.map((name) => `<${family}.${name}>`);
    return tags.length > 1
        ? `${tags.slice(0, -1).join(", ")} or ${tags.at(-1)}`
        : (tags[0] ?? "");
}
/** The ref a `render` element carries (React 19 keeps it in props; reading
 *  `element.ref` there warns, so it is only read on React 18). */
function elementRef(element) {
    const fromProps = element.props.ref;
    if (fromProps !== undefined)
        return fromProps;
    return reactVersion.startsWith("18.")
        ? element.ref
        : undefined;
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
export function createPartFamily(options) {
    const { displayName: family, definition } = options;
    const outside = partList(family, options.tops ?? ["Root"]);
    const FamilyContext = createContext(null);
    FamilyContext.displayName = family;
    const useFamily = (partName) => {
        const ctx = useContext(FamilyContext);
        if (ctx === null) {
            throw new FartherShoreConfigError(`<${family}.${partName}> must be used inside ${outside}.`);
        }
        return ctx;
    };
    const part = (name, spec) => {
        const slot = slotName(definition.feature, name);
        const ownNames = new Set(spec.own ?? []);
        const Part = forwardRef(function Part(allProps, ref) {
            const ctx = useFamily(spec.displayName);
            const { render, className, children, ...rest } = allProps;
            // A `render` element's props are the caller's too. Its children are
            // what the part renders inside, decided before `use` runs so a
            // composite part wraps them in its scope like any other children.
            const theirs = render && typeof render !== "function"
                ? render.props
                : null;
            const own = {
                children: theirs?.children ?? children,
            };
            const dom = {};
            for (const key of Object.keys(rest)) {
                (ownNames.has(key) ? own : dom)[key] = rest[key];
            }
            const result = spec.use(ctx, own);
            const ownRef = result?.ref;
            // The caller's ref, the part's own and a `render` element's, as one
            // callback that stays the same while they do: a new one each render
            // would detach and re-attach all three every time.
            const theirRef = render && typeof render !== "function"
                ? elementRef(render)
                : undefined;
            const partRef = useMemo(() => mergeRefs([
                ref,
                ownRef,
                theirRef,
            ]), [ref, ownRef, theirRef]);
            if (result === null)
                return null;
            const state = (result.state ?? {});
            const defaults = result.props ?? {};
            // The `render` element's own props, minus what is merged separately.
            const swapped = {};
            if (theirs) {
                for (const key of Object.keys(theirs)) {
                    if (key !== "children" && key !== "ref" && key !== "className")
                        swapped[key] = theirs[key];
                }
            }
            const merged = {
                ...defaults,
                ...swapped,
                ...dom,
            };
            for (const key of Object.keys(merged)) {
                if (!/^on[A-Z]/.test(key))
                    continue;
                // The caller's handlers first (the part's own props, then the
                // `render` element's), then the part's.
                merged[key] = composeHandlers(dom[key], composeHandlers(swapped[key], defaults[key]));
            }
            if ("disabled" in merged) {
                merged.disabled =
                    Boolean(defaults.disabled) ||
                        Boolean(swapped.disabled) ||
                        Boolean(dom.disabled);
            }
            // A pending button keeps focus with `aria-disabled` instead of
            // `disabled` (WCAG 2.4.3). It must still act disabled: no handler,
            // the caller's included, runs and no form is submitted.
            // Decided by the part, so a caller's `aria-disabled` cannot undo it.
            if (defaults["aria-disabled"] === true ||
                defaults["aria-disabled"] === "true") {
                merged["aria-disabled"] = true;
                const refuse = (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                };
                merged.onClickCapture = refuse;
                merged.onClick = refuse;
            }
            // A swapped-in element keeps its own inline style under the part's.
            if (isStyle(swapped.style)) {
                merged.style = {
                    ...(isStyle(defaults.style) ? defaults.style : {}),
                    ...swapped.style,
                    ...(isStyle(dom.style) ? dom.style : {}),
                };
            }
            for (const key of Object.keys(state)) {
                const value = state[key];
                const attribute = `data-${kebab(key)}`;
                if (value === true)
                    merged[attribute] = "";
                else if (value === false || value == null)
                    delete merged[attribute];
                else
                    merged[attribute] = String(value);
            }
            merged["data-slot"] = slot;
            delete merged.className;
            const content = result.children;
            /** The element's props. An empty class is left off. Attribute
             *  order is not a contract (it carries no meaning in the DOM). */
            const element = (extraClass, button) => {
                const out = { ...merged };
                const classes = cx(spec.className, result.className, className, extraClass);
                if (classes)
                    out.className = classes;
                if (button && out.type === undefined)
                    out.type = "button";
                return out;
            };
            if (typeof render === "function") {
                return render({
                    ...element(undefined, spec.tag === "button"),
                    ref: partRef,
                    children: content,
                }, state);
            }
            if (render && theirs) {
                return cloneElement(render, {
                    // A swapped-in native element only gets `type` if it is a button.
                    ...element(theirs.className, spec.tag === "button" &&
                        (typeof render.type !== "string" || render.type === "button")),
                    ref: partRef,
                    children: content,
                });
            }
            return createElement(spec.tag, { ...element(undefined, spec.tag === "button"), ref: partRef }, content);
        });
        Part.displayName = `${family}.${spec.displayName}`;
        return Part;
    };
    return {
        Provider: ({ value, children }) => (_jsx(FamilyContext.Provider, { value: value, children: children })),
        useFamily,
        part,
    };
}
