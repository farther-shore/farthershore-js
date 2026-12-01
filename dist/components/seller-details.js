"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { legalCopy, safeSupportUrl, } from "../flows/legal-site.js";
import { useRequiredSurface } from "../react/required-surfaces.js";
/** The lines inside the seller block. Shared with `Legal.SellerDetails`.
 *  Text nodes keep seller-supplied public details escaped by React. */
export function SellerDetailsBody({ seller, copy = legalCopy, }) {
    const { address } = seller;
    // The public API validates this URL; defend the browser boundary too.
    const supportUrl = safeSupportUrl(seller.supportUrl);
    return (_jsxs(_Fragment, { children: [_jsx("div", { children: copy.soldBy(seller.legalName) }), _jsx("div", { children: address.line1 }), address.line2 ? _jsx("div", { children: address.line2 }) : null, _jsxs("div", { children: [[address.city, address.region].filter(Boolean).join(", "), " ", address.postalCode] }), _jsx("div", { children: address.country }), _jsx("div", { children: _jsx("a", { href: `mailto:${encodeURIComponent(seller.supportEmail)}`, children: seller.supportEmail }) }), supportUrl ? (_jsx("div", { children: _jsx("a", { href: supportUrl, children: copy.support }) })) : null] }));
}
/** Text nodes keep seller-supplied public details escaped by React. */
export function SellerDetails({ seller, className }) {
    // A required surface: the development report knows it is on the page.
    useRequiredSurface("seller-details");
    if (!seller)
        return null;
    return (_jsx("address", { className: className ?? "fs-seller-details", children: _jsx(SellerDetailsBody, { seller: seller }) }));
}
