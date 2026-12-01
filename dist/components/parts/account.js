"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { accountParts } from "../../flows/account.js";
import { getSubscriberStatusPresentation, hasPortalAccess, } from "../../format/subscriber-lifecycle.js";
import { useMe } from "../../react/index.js";
import { useRequiredSurface } from "../../react/required-surfaces.js";
import { CancelSubscription } from "../cancel-subscription.js";
import { DataErasure } from "./data-erasure.js";
import { DataExport } from "./data-export.js";
import { EmailPreferences } from "./email-preferences.js";
import { createPartFamily } from "./part.js";
const family = createPartFamily({
    displayName: "Account",
    definition: accountParts,
    tops: ["CancelEntry"],
});
const CancelEntryElement = family.part("cancel-entry", {
    tag: "div",
    displayName: "CancelEntry",
    own: ["onCancelled", "buttonClassName"],
    use: (entry, props) => {
        useRequiredSurface("cancel-entry");
        if (!entry.active)
            return null;
        return {
            // Your content (a heading, what cancelling means) comes first; the
            // cancel control itself is always there.
            children: (_jsxs(_Fragment, { children: [props.children, _jsx(CancelSubscription, { onCancelled: props.onCancelled, className: props.buttonClassName })] })),
        };
    },
});
/**
 * The way to cancel a subscription, whenever the customer has one to cancel
 * (nothing otherwise, including while a cancellation is already scheduled).
 * It renders your children first, then the existing cancel control
 * (`<CancelSubscription>`), so the control is never dropped.
 */
function CancelEntry(props) {
    const me = useMe();
    const subscriber = me.data?.subscriber ?? null;
    const active = hasPortalAccess(subscriber) &&
        !(subscriber &&
            getSubscriberStatusPresentation(subscriber).pendingCancellation);
    return (_jsx(family.Provider, { value: { active }, children: _jsx(CancelEntryElement, { ...props }) }));
}
CancelEntry.displayName = "Account.CancelEntry";
/**
 * The account entry points as parts you arrange yourself. `DataExport`,
 * `Erasure` and `EmailPreferences` are part families (`.Root` with no
 * children renders the default); `CancelEntry` is one part. Every part takes
 * `className`, DOM props, a ref and `render`, and always carries its
 * `data-slot`.
 *
 * @category Account
 * @example Account page
 * ```tsx
 * import { Account } from "@farthershore/farthershore-js/components";
 *
 * export function AccountPage() {
 *   return (
 *     <main>
 *       <Account.DataExport.Root />
 *       <Account.Erasure.Root onCompleted={() => window.location.assign("/data-erased")} />
 *       <Account.CancelEntry>
 *         <h2>Cancel your subscription</h2>
 *       </Account.CancelEntry>
 *     </main>
 *   );
 * }
 * ```
 */
export const Account = {
    DataExport,
    Erasure: DataErasure,
    EmailPreferences,
    CancelEntry,
};
