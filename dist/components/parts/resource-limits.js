"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// ResourceLimits.* — "N of M used" for each resource the customer's plan
// caps, as named parts.
//
//   <ResourceLimits.Root>        // no children: title, then the rows
//     <ResourceLimits.Title />
//     <ResourceLimits.Loading />
//     <ResourceLimits.Error />
//     <ResourceLimits.List />    // one Row per capped resource
//   </ResourceLimits.Root>
//
//   <ResourceLimits.Row resourceKey="api_keys">
//     <ResourceLimits.Label />   // "API keys"
//     <ResourceLimits.Value />   // "3 of 5 used"
//     <ResourceLimits.Bar />     // a progressbar; --fs-bar-pct carries the fill
//   </ResourceLimits.Row>
//
// Renders nothing when the plan caps no resources, so it can be mounted
// unconditionally.
import { createContext, forwardRef, useContext, } from "react";
import { FartherShoreConfigError, toPublicMessage, } from "../../errors/index.js";
import { defineParts } from "../../flows/kit/index.js";
import { computeProgressBar, labelResourceLimitKey, } from "../../format/catalog-display.js";
import { useResourceLimitUsage } from "../../react/index.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeletonGroup } from "../skeleton.js";
import { createPartFamily } from "./part.js";
export const resourceLimitsParts = defineParts("resource-limits", {
    root: ["loading"],
    title: [],
    loading: [],
    error: [],
    list: [],
    row: ["status"],
    label: [],
    value: [],
    bar: ["status"],
});
export const resourceLimitsCopy = Object.freeze({
    title: "Plan usage",
    value: (current, limit) => `${current.toLocaleString()} of ${limit.toLocaleString()} used`,
    barLabel: (label, current, limit) => `${label}: ${current} of ${limit} used`,
    error: "We couldn't load your limits. Please try again.",
});
const family = createPartFamily({ displayName: "ResourceLimits", definition: resourceLimitsParts });
const { part } = family;
const RowContext = createContext(null);
function useRowEntry(state, partName) {
    const key = useContext(RowContext);
    if (key === null) {
        throw new FartherShoreConfigError(`<ResourceLimits.${partName}> must be used inside <ResourceLimits.Row>.`);
    }
    return state.entries.find((entry) => entry.key === key) ?? null;
}
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: ({ isLoading }, props) => ({
        state: { loading: isLoading },
        props: { "aria-busy": isLoading },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("div", { className: "fs-card__head", children: _jsx(Title, {}) }), _jsx(Loading, {}), _jsx(ErrorPart, {}), _jsx(List, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ copy, ...rest }, ref) {
    const { data, isLoading, error } = useResourceLimitUsage();
    // Stable display order by resource key.
    const entries = (data ? Object.entries(data).sort(([a], [b]) => a.localeCompare(b)) : []).map(([key, usage]) => {
        const { pct, status } = usage.limit > 0
            ? computeProgressBar(usage.current, usage.limit)
            : { pct: 0, status: "ok" };
        return {
            key,
            label: labelResourceLimitKey(key),
            current: usage.current,
            limit: usage.limit,
            pct,
            status,
        };
    });
    // A plan that caps no resources has nothing to say here: no empty card.
    // (A first read in flight and a real error still render.)
    if (!isLoading && !error && entries.length === 0)
        return null;
    return (_jsx(family.Provider, { value: {
            entries,
            isLoading,
            error,
            copy: { ...resourceLimitsCopy, ...copy },
        }, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Resource limits", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "ResourceLimits.Root";
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: ({ copy }, props) => ({ children: props.children ?? copy.title }),
});
/** Shown while the limits load. */
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    use: ({ isLoading }, props) => isLoading
        ? { children: props.children ?? _jsx(FsSkeletonGroup, { lines: 2 }) }
        : null,
});
/** Shown when the limits cannot be loaded. */
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: ({ isLoading, error, copy }, props) => !isLoading && error
        ? {
            props: { role: "alert" },
            children: props.children ?? toPublicMessage(error, copy.error),
        }
        : null,
});
/** The capped resources; with no children, one Row each. */
const List = part("list", {
    tag: "div",
    displayName: "List",
    className: "fs-usage",
    use: ({ isLoading, error, entries }, props) => isLoading || error || entries.length === 0
        ? null
        : {
            children: props.children ??
                entries.map((entry) => (_jsx(Row, { resourceKey: entry.key }, entry.key))),
        },
});
/** One capped resource. Label, Value and Bar inside it show this resource. */
const Row = part("row", {
    tag: "div",
    displayName: "Row",
    className: "fs-usage__row",
    own: ["resourceKey"],
    use: ({ entries }, props) => {
        const entry = entries.find((candidate) => candidate.key === props.resourceKey);
        if (!entry)
            return null;
        return {
            state: { status: entry.status },
            children: (_jsx(RowContext.Provider, { value: entry.key, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "fs-usage__line", children: [_jsx(Label, {}), _jsx(Value, {})] }), _jsx(Bar, {})] })) })),
        };
    },
});
/** The resource's name: "API keys". */
const Label = part("label", {
    tag: "span",
    displayName: "Label",
    className: "fs-muted",
    use: (state, props) => {
        const entry = useRowEntry(state, "Label");
        return entry && { children: props.children ?? entry.label };
    },
});
/** "3 of 5 used". */
const Value = part("value", {
    tag: "span",
    displayName: "Value",
    className: "fs-usage__val",
    use: (state, props) => {
        const entry = useRowEntry(state, "Value");
        return (entry && {
            children: props.children ?? state.copy.value(entry.current, entry.limit),
        });
    },
});
const FILL_CLASS = {
    ok: "fs-bar-fill--ok",
    warning: "fs-bar-fill--warn",
    error: "fs-bar-fill--err",
};
/** How full the resource is, as a progressbar. The fill's width is the
 *  `--fs-bar-pct` custom property; the template's CSS draws it. */
const Bar = part("bar", {
    tag: "div",
    displayName: "Bar",
    className: "fs-bar",
    use: (state, props) => {
        const entry = useRowEntry(state, "Bar");
        if (!entry)
            return null;
        return {
            state: { status: entry.status },
            props: {
                role: "progressbar",
                "aria-label": state.copy.barLabel(entry.label, entry.current, entry.limit),
                "aria-valuenow": entry.current,
                "aria-valuemin": 0,
                "aria-valuemax": entry.limit,
            },
            children: props.children ?? (_jsx("div", { className: `fs-bar-fill ${FILL_CLASS[entry.status]}`, style: { "--fs-bar-pct": `${entry.pct}%` } })),
        };
    },
});
/**
 * "N of M used" for each resource the customer's plan caps, as parts you
 * arrange yourself. `<ResourceLimits.Root />` with no children renders a
 * titled card with one row per resource; it renders nothing when the plan
 * caps none. Every part takes `className`, DOM props, a ref and `render`, and
 * carries its `data-slot`; `Row` and `Bar` carry `data-status`.
 *
 * @category Usage
 * @example Values only
 * ```tsx
 * import { ResourceLimits } from "@farthershore/farthershore-js/components";
 *
 * export function Limits() {
 *   return (
 *     <ResourceLimits.Root>
 *       <ResourceLimits.List />
 *     </ResourceLimits.Root>
 *   );
 * }
 * ```
 */
export const ResourceLimits = {
    Root,
    Title,
    Loading,
    Error: ErrorPart,
    List,
    Row,
    Label,
    Value,
    Bar,
};
