"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// Host-router seam. Defaults: plain anchors + location navigation (correct on
// any host, full page loads). A host SPA passes its own Link/navigate via
// <BusinessDocs Link={...} navigate={...}/> for client-side navigation.
import { createContext, useContext, } from "react";
export const DefaultDocsLink = ({ children, ...props }) => (_jsx("a", { ...props, children: children }));
export const defaultDocsNavigate = (to, opts) => {
    if (opts?.replace)
        window.location.replace(to);
    else
        window.location.assign(to);
};
const DocsNavCtx = createContext({
    Link: DefaultDocsLink,
    navigate: defaultDocsNavigate,
});
export const DocsNavProvider = DocsNavCtx.Provider;
export function useDocsNav() {
    return useContext(DocsNavCtx);
}
