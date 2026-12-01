"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useSyncExternalStore } from "react";
const STORAGE_KEY = "fs-analytics-consent";
const EVENT = "fs-consent-change";
function gpc() {
    return (typeof navigator !== "undefined" &&
        "globalPrivacyControl" in navigator &&
        navigator.globalPrivacyControl === true);
}
function read() {
    if (gpc())
        return "declined";
    try {
        const value = window.localStorage.getItem(STORAGE_KEY);
        return value === "accepted" || value === "declined" ? value : null;
    }
    catch {
        return null;
    }
}
function subscribe(callback) {
    window.addEventListener(EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
        window.removeEventListener(EVENT, callback);
        window.removeEventListener("storage", callback);
    };
}
/** Gate optional analytics on an explicit accepted choice. GPC overrides acceptance. */
export function useAnalyticsConsent() {
    const choice = useSyncExternalStore(subscribe, read, () => null);
    return [
        choice,
        (next) => {
            try {
                if (next === null)
                    window.localStorage.removeItem(STORAGE_KEY);
                else
                    window.localStorage.setItem(STORAGE_KEY, gpc() ? "declined" : next);
            }
            catch {
                /* Storage may be disabled; analytics remain off. */
            }
            window.dispatchEvent(new Event(EVENT));
        },
    ];
}
/** Optional first-party analytics choice. Include once; never loads trackers itself. */
export function FsConsentBanner({ className } = {}) {
    const [choice, setChoice] = useAnalyticsConsent();
    const [reopened, setReopened] = useState(false);
    const choose = (next) => {
        setChoice(next);
        setReopened(false);
    };
    return (_jsx("section", { "aria-label": "Analytics preferences", className: className, children: choice === null || reopened ? (_jsxs(_Fragment, { children: [_jsx("p", { children: "May we use optional analytics to understand how you use this site?" }), gpc() && (_jsx("p", { children: "Your browser\u2019s privacy preference declines optional analytics." })), _jsx("button", { className: "fs-btn", type: "button", onClick: () => choose("accepted"), disabled: gpc(), children: "Accept" }), " ", _jsx("button", { className: "fs-btn", type: "button", onClick: () => choose("declined"), children: "Decline" })] })) : (_jsx("button", { className: "fs-btn", type: "button", onClick: () => setReopened(true), children: "Analytics preferences" })) }));
}
