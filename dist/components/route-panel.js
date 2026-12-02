"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// RoutePanel — standalone Gateway route-invoke box. Sets a consumer API key
// on the raw client and calls a route on the product's Gateway; the SDK owns
// the gateway URL (frontend never sees it). Built on the raw client
// (`useFartherShore()`) + `useBusiness()` (for the
// gateway host shown in the hint). Drop it under <FartherShoreProvider> + a theme
// root.
//
// Ported from the dev-portal-template `Dashboard.tsx` `FeatureCard`.
import { useId, useState } from "react";
import { useFartherShore, useBusiness } from "../react/index.js";
import { cx } from "./_internal.js";
import { toPublicMessage } from "../errors/index.js";
import { withGate } from "./permission-gate.js";
/** @param props Optional starting path and class name. */
function RoutePanelImpl({ defaultPath = "/", className, } = {}) {
    const fieldId = useId();
    const [error, setError] = useState(false);
    const fs = useFartherShore();
    const product = useBusiness();
    const [apiKey, setApiKey] = useState("");
    const [path, setPath] = useState(defaultPath);
    const [out, setOut] = useState(null);
    const [busy, setBusy] = useState(false);
    async function invoke() {
        setError(false);
        setBusy(true);
        setOut("…");
        try {
            fs.setApiKey(apiKey.trim());
            const res = await fs.route.fetch(path);
            const body = (await res.text()).slice(0, 240);
            setOut(`${res.status} — ${body}`);
        }
        catch (err) {
            setError(true);
            // A response from the route itself is shown verbatim above; a failure
            // to get one never shows platform or transport detail.
            setOut(toPublicMessage(err, "The request failed. Please try again."));
        }
        finally {
            setBusy(false);
        }
    }
    const gatewayHost = product.data?.gatewayHost;
    return (_jsxs("section", { className: cx("fs-card", className), children: [_jsx("div", { className: "fs-card__head", children: _jsx("h3", { className: "fs-card__title", children: "Call a route (Gateway)" }) }), _jsxs("p", { className: "fs-muted fs-card__note", children: ["Routes to", " ", gatewayHost ? (_jsx("code", { className: "fs-code-inline", children: gatewayHost })) : ("the Gateway"), " ", "with your key \u2014 the SDK owns the URL."] }), _jsxs("div", { className: "fs-field", children: [_jsx("label", { className: "fs-label", htmlFor: `${fieldId}-key`, children: "API key" }), _jsx("input", { id: `${fieldId}-key`, required: true, "aria-describedby": error ? `${fieldId}-error` : undefined, className: "fs-input", value: apiKey, onChange: (e) => setApiKey(e.target.value), placeholder: "fsk_\u2026", autoComplete: "off" }), _jsx("label", { className: "fs-label", htmlFor: `${fieldId}-path`, children: "Route path" }), _jsx("input", { id: `${fieldId}-path`, required: true, "aria-describedby": error ? `${fieldId}-error` : undefined, className: "fs-input", value: path, onChange: (e) => setPath(e.target.value), placeholder: "/your/route" }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", disabled: busy || apiKey.trim().length === 0, onClick: () => void invoke(), children: busy ? "Invoking…" : "Invoke" })] }), out && (_jsxs("pre", { id: `${fieldId}-error`, role: error ? "alert" : "status", className: "fs-codeblock", children: [error ? "Error: " : "", out] }))] }));
}
/**
 * A small "try it" box for calling one of your API routes through the
 * gateway. The customer pastes an API key and a path, and the panel shows the
 * response status and the start of the body.
 *
 * The SDK supplies the gateway address, so you never hard-code it. The panel
 * follows the `route_panel` access policy.
 *
 * @example
 * ```tsx
 * import { RoutePanel } from "@farthershore/farthershore-js/components";
 *
 * export function QuickstartPage() {
 *   return <RoutePanel defaultPath="/forecast?city=NYC" />;
 * }
 * ```
 * @category Docs
 */
// Wave 5 — self-gated: no fixed managed permission (a builder feature box),
// so the resolver derives the fail-closed `route_panel:read` unless a
// registration or subscriber policy names the feature's own key.
export const RoutePanel = withGate(RoutePanelImpl, "route_panel");
