"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Account.DataExport.* — downloading the customer's data, as named parts.
//
//   <Account.DataExport.Root>      // no children: the default arrangement
//     <Account.DataExport.Button />
//     <Account.DataExport.Status />
//     <Account.DataExport.Error />
//   </Account.DataExport.Root>
//
// The button is a REQUIRED surface (`data-export-entry`): leaving it out
// never breaks the page, and in development the SDK reports it as missing.
import { forwardRef, } from "react";
import { dataExportParts, } from "../../flows/data-export.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { SafeBoundary } from "../safe.js";
import { useDataExportFlow, } from "../use-account-flows.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({ displayName: "Account.DataExport", definition: dataExportParts });
const { part } = family;
const RootElement = part("root", {
    tag: "section",
    displayName: "Root",
    use: (exporter, props) => ({
        state: { status: exporter.status },
        props: { "aria-label": exporter.copy.label },
        children: props.children ?? (_jsxs(_Fragment, { children: [_jsx(Button, {}), _jsx(Status, {}), _jsx(ErrorPart, {})] })),
    }),
});
const RootInner = forwardRef(function RootInner({ flow, copy, ...rest }, ref) {
    const exporter = useDataExportFlow({ flow, copy });
    return (_jsx(family.Provider, { value: exporter, children: _jsx(RootElement, { ref: ref, ...rest }) }));
});
const Root = forwardRef(function Root({ crashed, ...rest }, ref) {
    return (_jsx(SafeBoundary, { label: "Download site data", renderError: crashed, children: _jsx(RootInner, { ref: ref, ...rest }) }));
});
Root.displayName = "Account.DataExport.Root";
/** Downloads the data. Required. */
const Button = part("button", {
    tag: "button",
    displayName: "Button",
    className: "app-cta",
    use: (exporter, props) => {
        useRequiredSurface("data-export-entry");
        const disabled = !exporter.can.download;
        return {
            state: { disabled, pending: exporter.status === "downloading" },
            props: { disabled, onClick: () => void exporter.actions.download() },
            children: props.children ?? exporter.copy.download,
        };
    },
});
/** Announces a finished download. Always present, so the announcement is
 *  heard when its text appears. */
const Status = part("status", {
    tag: "p",
    displayName: "Status",
    use: (exporter, props) => ({
        props: { role: "status" },
        children: props.children ??
            (exporter.status === "ready" ? exporter.copy.ready : ""),
    }),
});
const ErrorPart = part("error", {
    tag: "p",
    displayName: "Error",
    use: ({ errors, copy }, props) => errors.action
        ? {
            state: { code: errors.action.code },
            props: { role: "alert" },
            children: props.children ??
                copy.errors[errors.action.code] ??
                errors.action.message,
        }
        : null,
});
export const DataExport = { Root, Button, Status, Error: ErrorPart };
