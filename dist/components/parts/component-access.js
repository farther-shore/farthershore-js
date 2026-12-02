"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// ComponentAccess.* — the component access editor as named parts over one flow.
//
//   <ComponentAccess.Root>
//     <ComponentAccess.LoadError />
//     <ComponentAccess.Head />
//     <ComponentAccess.ActionError />
//     <ComponentAccess.Table>
//       <ComponentAccess.Caption />
//       <ComponentAccess.Columns />
//       <ComponentAccess.List>
//         {(row) => <ComponentAccess.Row componentKey={row.componentKey} />}
//       </ComponentAccess.List>
//     </ComponentAccess.Table>
//   </ComponentAccess.Root>
//
// Each part shows itself only when it applies (`LoadError` after a failed
// read, the rest once the list is loaded), so an arrangement never branches.
// `<FsComponentAccessPanel>` is exactly such an arrangement. HEADLESS: stable
// `.fs-*` classes, `data-slot` and `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { componentAccessParts, } from "../../flows/component-access.js";
import { useComponentAccessFlow, } from "../../react/use-component-access-flow.js";
import { SafeBoundary } from "../safe.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "ComponentAccess", definition: componentAccessParts });
const { part } = family;
const listed = (x) => x.status === "ready" || x.status === "saving";
const errorText = (copy, error) => copy.errors[error.code] ??
    error.message;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card",
    use: (x, props) => {
        if (x.status === "error") {
            return {
                state: { status: x.status, access: x.access },
                children: props.children,
            };
        }
        if (!listed(x))
            return null;
        return {
            state: { status: x.status, access: x.access },
            className: "fs-component-access",
            props: { "aria-busy": x.pending !== null },
            children: props.children,
        };
    },
});
const RootInner = forwardRef(function RootInner({ flow, copy, canManage, ...rest }, ref) {
    const x = useComponentAccessFlow({ flow, copy, canManage });
    return (_jsx(family.Provider, { value: x, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
/**
 * The top of a `ComponentAccess` arrangement. It runs the component access
 * flow (or takes one) and provides it to every part below. It renders
 * nothing while the viewer may not manage roles, while the list loads, or
 * when your business does not use roles. A part that throws shows a
 * contained notice, which `crashed` replaces.
 */
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Component access", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "ComponentAccess.Root";
/* ── Load error, heading, action error ─────────────────────────── */
const LoadError = part("load-error", {
    tag: "p",
    displayName: "LoadError",
    className: "fs-error",
    use: ({ status, error, copy }, props) => status === "error" && error
        ? {
            state: { code: error.code },
            // A failed load is announced (WCAG 4.1.3).
            props: { role: "alert" },
            children: props.children ?? errorText(copy, error),
        }
        : null,
});
const Title = part("title", {
    tag: "h3",
    displayName: "Title",
    className: "fs-card__title",
    use: (x, props) => listed(x) ? { children: props.children ?? x.copy.title } : null,
});
const Description = part("description", {
    tag: "p",
    displayName: "Description",
    className: "fs-card__note fs-muted",
    use: (x, props) => listed(x) ? { children: props.children ?? x.copy.description } : null,
});
const Head = part("head", {
    tag: "div",
    displayName: "Head",
    className: "fs-card__head",
    use: (x, props) => listed(x)
        ? {
            children: props.children ?? (_jsxs("div", { children: [_jsx(Title, {}), _jsx(Description, {})] })),
        }
        : null,
});
const ActionError = part("action-error", {
    tag: "p",
    displayName: "ActionError",
    className: "fs-error fs-card__note",
    use: ({ errors, copy }, props) => errors.action && {
        state: { code: errors.action.code },
        props: { "aria-live": "polite" },
        children: props.children ?? errorText(copy, errors.action),
    },
});
/* ── The table ─────────────────────────────────────────────────── */
const Caption = part("caption", {
    tag: "caption",
    displayName: "Caption",
    className: "fs-sr-only",
    use: (x, props) => listed(x) ? { children: props.children ?? x.copy.caption } : null,
});
const Columns = part("columns", {
    tag: "thead",
    displayName: "Columns",
    use: (x, props) => listed(x)
        ? {
            children: props.children ?? (_jsxs("tr", { children: [_jsx("th", { scope: "col", children: x.copy.componentColumn }), _jsx("th", { scope: "col", children: x.copy.permissionColumn }), _jsx("th", { scope: "col", children: x.copy.gateModeColumn }), _jsx("th", { scope: "col", children: x.copy.actionsColumn })] })),
        }
        : null,
});
const ListElement = part("list", {
    tag: "tbody",
    displayName: "List",
    use: (x, props) => {
        if (!listed(x))
            return null;
        const renderRow = props.children;
        return {
            children: x.data.components.map((row) => (_jsx(Fragment, { children: renderRow ? renderRow(row) : _jsx(Row, { componentKey: row.componentKey }) }, row.componentKey))),
        };
    },
});
const List = ListElement;
const Table = part("table", {
    tag: "table",
    displayName: "Table",
    className: "fs-table fs-component-access__table",
    use: (x, props) => listed(x)
        ? {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Caption, {}), _jsx(Columns, {}), _jsx(List, {})] })),
        }
        : null,
});
/* ── One component ─────────────────────────────────────────────── */
const RowContext = createContext(null);
/** The component of the surrounding `<ComponentAccess.Row>`. */
function useRowEntry(x, partName) {
    const key = useContext(RowContext);
    if (key === null) {
        throw new FartherShoreConfigError(`<ComponentAccess.${partName}> must be used inside <ComponentAccess.Row>.`);
    }
    return x.data.components.find((row) => row.componentKey === key) ?? null;
}
const rowSaving = (x, key) => x.pending?.action === "save" && x.pending.id === key;
const Row = part("row", {
    tag: "tr",
    displayName: "Row",
    own: ["componentKey"],
    use: (x, props) => {
        const row = x.data.components.find((entry) => entry.componentKey === props.componentKey);
        if (!row)
            return null;
        return {
            state: {
                kind: row.kind,
                pending: rowSaving(x, row.componentKey),
                saved: row.saved,
            },
            children: (_jsx(RowContext.Provider, { value: row.componentKey, children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("td", { children: _jsx(ComponentKey, {}) }), _jsxs("td", { children: [_jsx(PermissionLabel, {}), _jsx(PermissionSelect, {}), _jsx(FloorNote, {})] }), _jsxs("td", { children: [_jsx(GateModeLabel, {}), _jsx(GateModeSelect, {})] }), _jsx("td", { children: _jsx(SaveButton, {}) })] })) })),
        };
    },
});
const ComponentKey = part("component-key", {
    tag: "code",
    displayName: "ComponentKey",
    className: "fs-code-inline",
    use: (x, props) => {
        const row = useRowEntry(x, "ComponentKey");
        return row && { children: props.children ?? row.componentKey };
    },
});
const permissionId = (key) => `fs-cap-permission-${key}`;
const gateModeId = (key) => `fs-cap-gatemode-${key}`;
const PermissionLabel = part("permission-label", {
    tag: "label",
    displayName: "PermissionLabel",
    className: "fs-sr-only",
    use: (x, props) => {
        const row = useRowEntry(x, "PermissionLabel");
        return (row && {
            props: {
                htmlFor: permissionId(row.componentKey),
            },
            children: props.children ?? x.copy.permissionFor(row.componentKey),
        });
    },
});
const PermissionSelect = part("permission-select", {
    tag: "select",
    displayName: "PermissionSelect",
    className: "fs-select fs-select--sm",
    use: (x, props) => {
        const row = useRowEntry(x, "PermissionSelect");
        if (!row)
            return null;
        const disabled = rowSaving(x, row.componentKey) || !x.can.updateDraft;
        return {
            state: { disabled },
            props: {
                id: permissionId(row.componentKey),
                value: row.permission,
                disabled,
                onChange: (event) => void x.actions.updateDraft({
                    componentKey: row.componentKey,
                    permission: event.target.value,
                }),
            },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("option", { value: "", children: x.copy.defaultPermission(row.managedDefault) }), row.permissionOptions.map((permission) => (_jsx("option", { value: permission, children: permission }, permission)))] })),
        };
    },
});
const FloorNote = part("floor-note", {
    tag: "p",
    displayName: "FloorNote",
    className: "fs-muted fs-cap__floor-note",
    use: (x, props) => {
        const row = useRowEntry(x, "FloorNote");
        if (!row?.floor || !row.managedDefault)
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [x.copy.floorIntro, " ", _jsx("code", { className: "fs-code-inline", children: row.managedDefault }), " ", x.copy.floorOutro] })),
        };
    },
});
const GateModeLabel = part("gate-mode-label", {
    tag: "label",
    displayName: "GateModeLabel",
    className: "fs-sr-only",
    use: (x, props) => {
        const row = useRowEntry(x, "GateModeLabel");
        return (row && {
            props: {
                htmlFor: gateModeId(row.componentKey),
            },
            children: props.children ?? x.copy.gateModeFor(row.componentKey),
        });
    },
});
const GateModeSelect = part("gate-mode-select", {
    tag: "select",
    displayName: "GateModeSelect",
    className: "fs-select fs-select--sm",
    use: (x, props) => {
        const row = useRowEntry(x, "GateModeSelect");
        if (!row)
            return null;
        const disabled = rowSaving(x, row.componentKey) || !x.can.updateDraft;
        return {
            state: { disabled, mode: row.gateMode },
            props: {
                id: gateModeId(row.componentKey),
                value: row.gateMode,
                disabled,
                onChange: (event) => void x.actions.updateDraft({
                    componentKey: row.componentKey,
                    gateMode: event.target.value,
                }),
            },
            children: props.children ??
                x.data.gateModes.map((mode) => (_jsx("option", { value: mode, children: x.copy.gateMode(mode) }, mode))),
        };
    },
});
const SaveButton = part("save-button", {
    tag: "button",
    displayName: "SaveButton",
    className: "fs-btn fs-btn--outline fs-btn--sm",
    use: (x, props) => {
        const row = useRowEntry(x, "SaveButton");
        if (!row)
            return null;
        const saving = rowSaving(x, row.componentKey);
        // One save at a time: the flow answers "busy" while another row's is
        // being sent.
        const disabled = x.pending !== null || !x.can.save;
        return {
            state: { disabled, pending: saving, saved: row.saved },
            props: {
                type: "button",
                "aria-label": x.copy.savePolicyFor(row.componentKey),
                disabled,
                onClick: () => void x.actions.save({ componentKey: row.componentKey }),
            },
            children: props.children ??
                (saving ? x.copy.saving : row.saved ? x.copy.saved : x.copy.save),
        };
    },
});
/**
 * The component access editor as parts you arrange yourself. Put any of
 * them under `ComponentAccess.Root`; leave one out and that piece is simply
 * absent. Every part takes `className`, DOM props, a ref and `render` (an
 * element, or `(props, state) => node`) to swap its element, and always
 * carries `data-slot="component-access-<part>"` plus its state as `data-*`
 * attributes.
 *
 * `<FsComponentAccessPanel>` is itself an arrangement of these parts.
 *
 * @category Access
 * @example Component access without the floor notes
 * ```tsx
 * import { ComponentAccess } from "@farthershore/farthershore-js/components";
 *
 * export function CompactComponentAccess() {
 *   return (
 *     <ComponentAccess.Root>
 *       <ComponentAccess.LoadError />
 *       <ComponentAccess.ActionError />
 *       <ComponentAccess.Table>
 *         <ComponentAccess.Caption />
 *         <ComponentAccess.List>
 *           {(row) => (
 *             <ComponentAccess.Row componentKey={row.componentKey}>
 *               <td>
 *                 <ComponentAccess.ComponentKey />
 *               </td>
 *               <td>
 *                 <ComponentAccess.GateModeLabel />
 *                 <ComponentAccess.GateModeSelect />
 *               </td>
 *               <td>
 *                 <ComponentAccess.SaveButton />
 *               </td>
 *             </ComponentAccess.Row>
 *           )}
 *         </ComponentAccess.List>
 *       </ComponentAccess.Table>
 *     </ComponentAccess.Root>
 *   );
 * }
 * ```
 */
export const ComponentAccess = {
    Root,
    LoadError,
    Head,
    Title,
    Description,
    ActionError,
    Table,
    Caption,
    Columns,
    List,
    Row,
    ComponentKey,
    PermissionLabel,
    PermissionSelect,
    FloorNote,
    GateModeLabel,
    GateModeSelect,
    SaveButton,
};
