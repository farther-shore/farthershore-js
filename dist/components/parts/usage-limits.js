"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// UsageLimits.* — the usage-limits surface as named parts over one flow.
//
//   <UsageLimits.Root>
//     <UsageLimits.Heading />
//     <UsageLimits.Error />
//     <UsageLimits.Loading />
//     <UsageLimits.Empty />
//     <UsageLimits.List />
//     <UsageLimits.Form />
//     <UsageLimits.Status />
//   </UsageLimits.Root>
//
// Arrange them, drop one, or swap one's element with `render`. Each part shows
// itself only when it applies (`Empty` when there are no limits, `Form` when
// the member may create or edit, `NotifyInput` in notify mode), so an
// arrangement lists them all and never branches. `<FsUsageLimits>` is exactly
// such an arrangement. HEADLESS: stable `.fs-*` classes, `data-slot` and
// `data-*` state, no CSS.
import { createContext, forwardRef, Fragment, useContext, useId, useMemo, } from "react";
import { FartherShoreConfigError } from "../../errors/index.js";
import { quantityChoice, usageLimitsParts, } from "../../flows/usage-limits.js";
import { useUsageLimitsFlow, } from "../../react/use-usage-limits-flow.js";
import { USAGE_LIMIT_SCOPES } from "../../types.js";
import { AccessDenied } from "../access-denied.js";
import { PermissionGate } from "../permission-gate.js";
import { SafeBoundary } from "../safe.js";
import { FsSkeleton } from "../skeleton.js";
import { useConfirmFocus, useConfirmFocusContext } from "./confirm-focus.js";
import { createPartFamily } from "./part.js";
import { LoadingText } from "../loading-text.js";
const family = createPartFamily({
    displayName: "UsageLimits",
    definition: usageLimitsParts,
});
const { part } = family;
const busy = (limits) => limits.pending !== null;
const noRows = (limits) => limits.data.limits.length === 0;
const errorMessage = (copy, error) => 
// public-vocabulary-allow(*.message): usage-limits flow errors are toPublicMessage(error, fallback) or fixed validation copy
copy.errors[error.code] ?? error.message;
/* ── Root ──────────────────────────────────────────────────────── */
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    className: "fs-card fs-usage-limits",
    use: (limits, props) => ({
        state: { status: limits.status, access: limits.access },
        props: { "aria-busy": busy(limits) },
        children: props.children,
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, ...rest }, ref) {
    const limits = useUsageLimitsFlow({ flow, copy });
    const formId = useId();
    const value = useMemo(() => ({ ...limits, formId }), [limits, formId]);
    const withFocus = useConfirmFocus({
        busy: limits.pending !== null || limits.loading,
        failed: limits.errors.action !== null,
    });
    // Still loading, or not allowed: nothing, as the managed panel always has.
    if (limits.access === "denied" || limits.access === "noPlan")
        return null;
    // Shown (an organization set the gate to read-only or disabled) to a member
    // who may not read limits: the list would be refused, so say so instead of
    // mounting a panel that cannot load.
    if (limits.readDenied) {
        return (_jsx(AccessDenied, { variant: "inline", requiredPermission: "usage_limit:read", className: rest.className }));
    }
    return (_jsx(family.Provider, { value: value, children: withFocus(_jsx(RootElement, { ref: ref, ...rest })) }));
});
/**
 * The top of a `UsageLimits` arrangement. It runs the usage-limits flow (or
 * takes one) and provides it to every part below. It also carries the outer
 * guards of the managed panel — a contained notice if a part throws, and the
 * `usage_limits` access check. Each can be replaced (`crashed`, `denied`);
 * none can be removed.
 */
const Root = forwardRef(function Root({ denied, crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Usage limits", renderError: crashed, children: _jsx(PermissionGate, { component: "usage_limits", ...(denied !== undefined ? { fallback: denied } : {}), children: _jsx(RootInner, { ref: ref, ...rest }) }) }));
});
Root.displayName = "UsageLimits.Root";
/* ── The list ──────────────────────────────────────────────────── */
const Heading = part("heading", {
    tag: "h3",
    displayName: "Heading",
    className: "fs-card__title",
    use: ({ copy }, props) => ({
        // Where focus lands once the last limit is removed.
        ref: useConfirmFocusContext()?.list,
        children: props.children ?? copy.title,
    }),
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    className: "fs-error",
    use: (limits, props) => limits.error && noRows(limits)
        ? {
            state: { code: limits.error.code },
            props: { role: "alert" },
            children: props.children ?? errorMessage(limits.copy, limits.error),
        }
        : null,
});
const Loading = part("loading", {
    tag: "div",
    displayName: "Loading",
    className: "fs-skeleton-group",
    use: (limits, props) => limits.loading && noRows(limits) && !limits.error
        ? {
            props: {
                role: "status",
                "aria-label": limits.copy.loading,
            },
            children: (_jsxs(_Fragment, { children: [_jsx(LoadingText, { children: limits.copy.loading }), props.children ?? (_jsxs(_Fragment, { children: [_jsx(FsSkeleton, { variant: "line" }), _jsx(FsSkeleton, { variant: "line" })] }))] })),
        }
        : null,
});
const Empty = part("empty", {
    tag: "p",
    displayName: "Empty",
    className: "fs-muted",
    use: (limits, props) => limits.loading || limits.error || !noRows(limits)
        ? null
        : { children: props.children ?? limits.copy.empty },
});
const ListElement = part("list", {
    tag: "ul",
    displayName: "List",
    className: "fs-rows fs-usage-limits__list",
    use: (limits, props) => {
        if (noRows(limits))
            return null;
        const renderLimit = props.children;
        return {
            children: limits.data.limits.map((limit) => (_jsx(Fragment, { children: renderLimit ? renderLimit(limit) : _jsx(Row, { limitId: limit.id }) }, limit.id))),
        };
    },
});
const List = ListElement;
/* ── One limit ─────────────────────────────────────────────────── */
const RowContext = createContext(null);
/** The limit of the surrounding `<UsageLimits.Row>`, for a row-level part. */
function useRowLimit(limits, partName) {
    const limitId = useContext(RowContext);
    if (limitId === null) {
        throw new FartherShoreConfigError(`<UsageLimits.${partName}> must be used inside <UsageLimits.Row>.`);
    }
    return limits.data.limits.find((limit) => limit.id === limitId) ?? null;
}
const Row = part("row", {
    tag: "li",
    displayName: "Row",
    className: "fs-row fs-usage-limit",
    own: ["limitId"],
    use: (limits, props) => {
        const focus = useConfirmFocusContext();
        const limit = limits.data.limits.find((entry) => entry.id === props.limitId);
        if (!limit)
            return null;
        return {
            ref: focus?.row(limit.id),
            state: {
                scope: limit.scope,
                mode: limit.mode,
                editing: limits.form.editingId === limit.id,
                pending: limits.pending?.id === limit.id,
            },
            children: (_jsx(RowContext.Provider, { value: limit.id, children: props.children ?? (_jsxs(_Fragment, { children: [_jsxs("span", { className: "fs-row__main", children: [_jsx(RowScope, {}), _jsx(RowUsage, {}), _jsx(RowMode, {})] }), _jsx(RowActions, {})] })) })),
        };
    },
});
const RowScope = part("row-scope", {
    tag: "strong",
    displayName: "RowScope",
    use: (limits, props) => {
        const limit = useRowLimit(limits, "RowScope");
        return (limit && {
            children: props.children ?? (_jsxs(_Fragment, { children: [limits.copy.scope(limit.scope), limit.subjectId ? ` · ${limit.subjectId}` : ""] })),
        });
    },
});
const RowUsage = part("row-usage", {
    tag: "span",
    displayName: "RowUsage",
    className: "fs-usage-limit__usage",
    use: (limits, props) => {
        const limit = useRowLimit(limits, "RowUsage");
        if (!limit)
            return null;
        const { copy } = limits;
        const value = copy.value(limit.quantity, limit.quantityLabel, limit.cap);
        return {
            children: props.children ??
                (limit.used !== null
                    ? copy.usedOf(limit.used, value)
                    : copy.cap(value)),
        };
    },
});
const RowMode = part("row-mode", {
    tag: "span",
    displayName: "RowMode",
    className: "fs-muted",
    use: (limits, props) => {
        const limit = useRowLimit(limits, "RowMode");
        return limit && { children: props.children ?? limit.mode };
    },
});
const RowActions = part("row-actions", {
    tag: "span",
    displayName: "RowActions",
    className: "fs-row__actions",
    use: (limits, props) => {
        const limit = useRowLimit(limits, "RowActions");
        // Hidden, not disabled, from a member who may neither edit nor remove.
        if (!limit || !(limits.can.beginEdit || limits.can.remove))
            return null;
        return {
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(EditButton, {}), _jsx(RemoveButton, {})] })),
        };
    },
});
const EditButton = part("edit-button", {
    tag: "button",
    displayName: "EditButton",
    className: "fs-linkbtn",
    use: (limits, props) => {
        const limit = useRowLimit(limits, "EditButton");
        if (!limit || !limits.can.beginEdit)
            return null;
        const disabled = busy(limits);
        return {
            state: { disabled },
            props: {
                disabled,
                "aria-label": limits.copy.editLimit(limit.quantityLabel),
                onClick: () => void limits.actions.beginEdit({ limitId: limit.id }),
            },
            children: props.children ?? limits.copy.edit,
        };
    },
});
const RemoveButton = part("remove-button", {
    tag: "button",
    displayName: "RemoveButton",
    className: "fs-linkbtn fs-linkbtn--danger",
    use: (limits, props) => {
        const focus = useConfirmFocusContext();
        const limit = useRowLimit(limits, "RemoveButton");
        if (!limit || !limits.can.remove)
            return null;
        const disabled = busy(limits);
        const removing = limits.pending?.action === "remove" && limits.pending.id === limit.id;
        return {
            state: { disabled, pending: removing, destructive: true },
            props: {
                disabled,
                "aria-label": limits.copy.removeLimit(limit.quantityLabel),
                // No confirm step: removing at once. The button goes with its row,
                // so focus moves to the next limit once the list has caught up.
                onClick: () => {
                    const outcome = limits.actions.remove({ limitId: limit.id });
                    focus?.done(limit.id, limits.copy.limitRemoved(limit.quantityLabel), null, outcome);
                },
            },
            children: props.children ??
                (removing ? limits.copy.removing : limits.copy.remove),
        };
    },
});
/* ── The create / edit form ────────────────────────────────────── */
const FIELD_SUFFIX = {
    scope: "scope",
    subjectId: "subject",
    quantity: "quantity",
    value: "value",
    notifyAtPct: "notify",
    mode: "mode",
};
const fieldId = (limits, field) => `${limits.formId}-${FIELD_SUFFIX[field]}`;
const errorId = (limits) => `${limits.formId}-error`;
const isInvalid = (limits, field) => field in limits.errors.fields;
/** The error association every field shares: marked invalid, and described
 *  by the status note, only while it is the field at fault. */
const invalidProps = (limits, field) => ({
    "aria-invalid": isInvalid(limits, field) ? true : undefined,
    "aria-describedby": isInvalid(limits, field) ? errorId(limits) : undefined,
});
const editing = (limits) => limits.form.editingId !== null;
const mayUseForm = (limits) => limits.can.save;
const Form = part("form", {
    tag: "form",
    displayName: "Form",
    className: "fs-usage-limits__form",
    use: (limits, props) => {
        // Hidden from a member who may not create (or, while editing, update).
        if (!mayUseForm(limits))
            return null;
        return {
            state: {
                editing: editing(limits),
                pending: limits.pending?.action === "save",
            },
            props: {
                onSubmit: (event) => {
                    event.preventDefault();
                    void limits.actions.save();
                },
            },
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(FormHeading, {}), _jsx(ScopeLabel, {}), _jsx(ScopeSelect, {}), _jsx(SubjectLabel, {}), _jsx(SubjectInput, {}), _jsx(QuantityLabel, {}), _jsx(QuantityInput, {}), _jsx(QuantityOptions, {}), _jsx(QuantityHint, {}), _jsx(ValueLabel, {}), _jsx(ValueInput, {}), _jsx(ModeField, {}), _jsx(NotifyLabel, {}), _jsx(NotifyInput, {}), _jsx(CeilingNote, {}), _jsxs("div", { className: "fs-card__actions", children: [_jsx(SubmitButton, {}), _jsx(CancelEditButton, {})] })] })),
        };
    },
});
const FormHeading = part("form-heading", {
    tag: "h4",
    displayName: "FormHeading",
    use: (limits, props) => ({
        children: props.children ??
            (editing(limits) ? limits.copy.editHeading : limits.copy.createHeading),
    }),
});
const ScopeLabel = part("scope-label", {
    tag: "label",
    displayName: "ScopeLabel",
    className: "fs-label",
    use: (limits, props) => ({
        props: { htmlFor: fieldId(limits, "scope") },
        children: props.children ?? limits.copy.scopeField,
    }),
});
const ScopeSelect = part("scope-select", {
    tag: "select",
    displayName: "ScopeSelect",
    className: "fs-select",
    use: (limits, props) => {
        // The subject of an existing limit cannot change.
        const disabled = busy(limits) || editing(limits);
        return {
            state: { invalid: isInvalid(limits, "scope"), disabled },
            props: {
                id: fieldId(limits, "scope"),
                "aria-required": "true",
                ...invalidProps(limits, "scope"),
                value: limits.form.draft.scope,
                disabled,
                onChange: (event) => void limits.actions.updateDraft({ scope: event.target.value }),
            },
            children: props.children ??
                USAGE_LIMIT_SCOPES.map((scope) => (_jsx("option", { value: scope, children: limits.copy.scope(scope) }, scope))),
        };
    },
});
const SubjectLabel = part("subject-label", {
    tag: "label",
    displayName: "SubjectLabel",
    className: "fs-label",
    use: (limits, props) => limits.form.draft.scope === "ORG"
        ? null
        : {
            props: { htmlFor: fieldId(limits, "subjectId") },
            children: props.children ?? limits.copy.subjectField(limits.form.draft.scope),
        },
});
const SubjectInput = part("subject-input", {
    tag: "input",
    displayName: "SubjectInput",
    className: "fs-input",
    use: (limits) => {
        if (limits.form.draft.scope === "ORG")
            return null;
        const disabled = busy(limits) || editing(limits);
        return {
            state: { invalid: isInvalid(limits, "subjectId"), disabled },
            props: {
                id: fieldId(limits, "subjectId"),
                "aria-required": "true",
                ...invalidProps(limits, "subjectId"),
                value: limits.form.draft.subjectId,
                disabled,
                onChange: (event) => void limits.actions.updateDraft({ subjectId: event.target.value }),
            },
        };
    },
});
const QuantityLabel = part("quantity-label", {
    tag: "label",
    displayName: "QuantityLabel",
    className: "fs-label",
    use: (limits, props) => ({
        props: { htmlFor: fieldId(limits, "quantity") },
        children: props.children ?? limits.copy.quantityField,
    }),
});
const quantityListId = (limits) => `${limits.formId}-quantity-list`;
// A combobox, not a `<select>`: the suggestions cannot claim to be exhaustive,
// and the platform still answers for anything it does not accept.
const QuantityInput = part("quantity-input", {
    tag: "input",
    displayName: "QuantityInput",
    className: "fs-input",
    use: (limits) => {
        const disabled = busy(limits) || editing(limits);
        return {
            state: { invalid: isInvalid(limits, "quantity"), disabled },
            props: {
                id: fieldId(limits, "quantity"),
                "aria-required": "true",
                ...invalidProps(limits, "quantity"),
                list: quantityListId(limits),
                autoComplete: "off",
                placeholder: limits.data.quantities[0]
                    ? quantityChoice(limits.data.quantities, limits.data.quantities[0])
                    : "requests",
                value: limits.form.draft.quantity,
                disabled,
                onChange: (event) => void limits.actions.updateDraft({ quantity: event.target.value }),
            },
        };
    },
});
const QuantityOptions = part("quantity-options", {
    tag: "datalist",
    displayName: "QuantityOptions",
    use: (limits, props) => ({
        props: { id: quantityListId(limits) },
        children: props.children ??
            limits.data.quantities.map((entry) => {
                const choice = quantityChoice(limits.data.quantities, entry);
                // The suggestion's own text names it (WCAG 4.1.2), so no option is
                // an unnamed control.
                return (_jsx("option", { value: choice, children: choice }, entry.quantity));
            }),
    }),
});
const QuantityHint = part("quantity-hint", {
    tag: "p",
    displayName: "QuantityHint",
    className: "fs-card__note fs-muted",
    use: (limits, props) => limits.data.quantities.length === 0
        ? null
        : {
            children: props.children ??
                limits.copy.quantityHint(limits.data.quantities
                    .map((entry) => quantityChoice(limits.data.quantities, entry))
                    .join(", ")),
        },
});
const ValueLabel = part("value-label", {
    tag: "label",
    displayName: "ValueLabel",
    className: "fs-label",
    use: (limits, props) => ({
        props: { htmlFor: fieldId(limits, "value") },
        children: props.children ??
            limits.copy.valueField(limits.form.quantity === "spend"),
    }),
});
const ValueInput = part("value-input", {
    tag: "input",
    displayName: "ValueInput",
    className: "fs-input",
    use: (limits) => {
        const disabled = busy(limits);
        return {
            state: { invalid: isInvalid(limits, "value"), disabled },
            props: {
                id: fieldId(limits, "value"),
                "aria-required": "true",
                ...invalidProps(limits, "value"),
                type: "number",
                inputMode: "numeric",
                min: 0,
                step: 1,
                value: limits.form.draft.value,
                disabled,
                onChange: (event) => void limits.actions.updateDraft({ value: event.target.value }),
            },
        };
    },
});
const ModeField = part("mode-field", {
    tag: "fieldset",
    displayName: "ModeField",
    className: "fs-usage-limit__mode",
    use: (limits, props) => {
        const { copy, form } = limits;
        const disabled = busy(limits);
        const option = (mode, text) => (_jsxs("label", { children: [_jsx("input", { type: "radio", name: "fs-usage-limit-mode", value: mode, checked: form.draft.mode === mode, disabled: disabled, onChange: () => void limits.actions.updateDraft({ mode }) }), text] }));
        return {
            state: { invalid: isInvalid(limits, "mode"), mode: form.draft.mode },
            props: invalidProps(limits, "mode"),
            children: props.children ?? (_jsxs(_Fragment, { children: [_jsx("legend", { className: "fs-label", children: copy.modeField }), option("BLOCK", copy.modeBlock), option("NOTIFY", copy.modeNotify)] })),
        };
    },
});
const NotifyLabel = part("notify-label", {
    tag: "label",
    displayName: "NotifyLabel",
    className: "fs-label",
    use: (limits, props) => limits.form.draft.mode === "NOTIFY"
        ? {
            props: { htmlFor: fieldId(limits, "notifyAtPct") },
            children: props.children ?? limits.copy.notifyField,
        }
        : null,
});
const NotifyInput = part("notify-input", {
    tag: "input",
    displayName: "NotifyInput",
    className: "fs-input",
    use: (limits) => {
        if (limits.form.draft.mode !== "NOTIFY")
            return null;
        const disabled = busy(limits);
        return {
            state: { invalid: isInvalid(limits, "notifyAtPct"), disabled },
            props: {
                id: fieldId(limits, "notifyAtPct"),
                "aria-required": "true",
                ...invalidProps(limits, "notifyAtPct"),
                type: "number",
                inputMode: "decimal",
                min: 1,
                max: 100,
                step: "any",
                value: limits.form.draft.notifyAtPct,
                disabled,
                onChange: (event) => void limits.actions.updateDraft({ notifyAtPct: event.target.value }),
            },
        };
    },
});
const CeilingNote = part("ceiling-note", {
    tag: "p",
    displayName: "CeilingNote",
    className: "fs-card__note fs-muted",
    use: ({ form, copy }, props) => form.ceiling.limitUnits !== undefined ||
        form.ceiling.limitCents !== undefined
        ? {
            children: props.children ??
                copy.ceiling(form.ceiling.limitUnits ?? form.ceiling.limitCents ?? "—"),
        }
        : null,
});
const SubmitButton = part("submit-button", {
    tag: "button",
    displayName: "SubmitButton",
    className: "fs-btn fs-btn--primary",
    use: (limits, props) => {
        const saving = limits.pending?.action === "save";
        const disabled = busy(limits) || limits.loading;
        return {
            state: { disabled, pending: saving },
            props: {
                type: "submit",
                // The pending button keeps focus (WCAG 2.4.3) and refuses a second
                // submit, from a click or Enter in a field.
                disabled: disabled && !saving,
                "aria-disabled": saving || undefined,
                onClick: saving
                    ? (event) => event.preventDefault()
                    : undefined,
            },
            children: props.children ??
                (saving
                    ? limits.copy.saving
                    : editing(limits)
                        ? limits.copy.save
                        : limits.copy.create),
        };
    },
});
const CancelEditButton = part("cancel-edit-button", {
    tag: "button",
    displayName: "CancelEditButton",
    className: "fs-btn fs-btn--outline",
    use: (limits, props) => {
        if (!editing(limits))
            return null;
        const disabled = busy(limits);
        return {
            state: { disabled },
            props: { disabled, onClick: () => void limits.actions.cancelEdit() },
            children: props.children ?? limits.copy.cancelEdit,
        };
    },
});
/* ── What just happened ────────────────────────────────────────── */
// Always rendered, so the live region exists before its first message.
const Status = part("status", {
    tag: "p",
    displayName: "Status",
    className: "fs-card__note",
    use: (limits, props) => {
        const error = limits.errors.action;
        return {
            state: { state: error ? "error" : limits.form.saved ? "saved" : null },
            props: { "aria-live": "polite" },
            children: props.children ??
                (error ? (_jsxs("span", { id: errorId(limits), role: "alert", className: "fs-error", children: [_jsx("span", { children: limits.copy.errorPrefix }), errorMessage(limits.copy, error)] })) : limits.form.saved ? (_jsx("span", { children: limits.copy.saved })) : null),
        };
    },
});
/**
 * The usage-limits surface as parts you arrange yourself. Put any of them
 * under `UsageLimits.Root`; leave one out and that piece is simply absent.
 * Every part takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="usage-limits-<part>"` plus its state as `data-*` attributes.
 *
 * A control the member may not use is absent, exactly as in
 * `<FsUsageLimits>`, which is itself an arrangement of these parts. Keep
 * `Status` in any arrangement that has the form: it is where a field's error
 * is announced.
 *
 * @category Usage
 * @example A read-only list of limits
 * ```tsx
 * import { UsageLimits } from "@farthershore/farthershore-js/components";
 *
 * export function LimitList() {
 *   return (
 *     <UsageLimits.Root>
 *       <UsageLimits.Heading>Limits</UsageLimits.Heading>
 *       <UsageLimits.Loading />
 *       <UsageLimits.Error />
 *       <UsageLimits.Empty />
 *       <UsageLimits.List>
 *         {(limit) => (
 *           <UsageLimits.Row limitId={limit.id}>
 *             <UsageLimits.RowScope />
 *             <UsageLimits.RowUsage />
 *           </UsageLimits.Row>
 *         )}
 *       </UsageLimits.List>
 *     </UsageLimits.Root>
 *   );
 * }
 * ```
 */
export const UsageLimits = {
    Root,
    Heading,
    Loading,
    Error: ErrorPart,
    List,
    Empty,
    Row,
    RowScope,
    RowUsage,
    RowMode,
    RowActions,
    EditButton,
    RemoveButton,
    Form,
    FormHeading,
    ScopeLabel,
    ScopeSelect,
    SubjectLabel,
    SubjectInput,
    QuantityLabel,
    QuantityInput,
    QuantityOptions,
    QuantityHint,
    ValueLabel,
    ValueInput,
    ModeField,
    NotifyLabel,
    NotifyInput,
    CeilingNote,
    SubmitButton,
    CancelEditButton,
    Status,
};
