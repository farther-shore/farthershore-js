import { type LegalCopy } from "../flows/legal-site.js";
import type { Business } from "../types.js";
export interface SellerDetailsProps {
    seller: Business["sellerIdentity"];
    className?: string;
}
/** The lines inside the seller block. Shared with `Legal.SellerDetails`.
 *  Text nodes keep seller-supplied public details escaped by React. */
export declare function SellerDetailsBody({ seller, copy, }: {
    seller: NonNullable<Business["sellerIdentity"]>;
    copy?: LegalCopy;
}): import("react").JSX.Element;
/** Text nodes keep seller-supplied public details escaped by React. */
export declare function SellerDetails({ seller, className }: SellerDetailsProps): import("react").JSX.Element | null;
