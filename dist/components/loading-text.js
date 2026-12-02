"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from "react";
/**
 * INTERNAL: the text a loading status region speaks (WCAG 4.1.3).
 *
 * It renders empty and fills in once the region is on the page: a screen
 * reader announces a change to a live region, and often skips text the
 * region mounts with. The region around it must not be `aria-busy`, which
 * lets assistive technology hold its updates back.
 */
export function LoadingText({ children }) {
    const [shown, setShown] = useState(false);
    useEffect(() => setShown(true), []);
    return _jsx("span", { className: "fs-sr-only", children: shown ? children : "" });
}
