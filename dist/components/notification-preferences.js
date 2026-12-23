"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsNotificationPreferences — the default arrangement of the
// `Account.EmailPreferences` parts: the subscriber's per-category notification
// preferences, promoted from the dev-portal template's /settings/notifications
// page (branded emails link recipients to that route to manage what they
// receive; the surface itself is now managed).
//
// Model (OPT-OUT): email is the only notification channel, and the API stores
// `true` = opted OUT. The UI inverts that — a toggle reads ON when email is
// NOT opted out. Two levels:
//   - MASTER (Email notifications): opting OFF here suppresses email for
//     every OPTIONAL category, so those toggles are dimmed + disabled.
//   - PER-CATEGORY: mute a single category's email while the master stays on.
// Billing and security are required: shown on, disabled, with the reason.
//
// Data + mutation ride `useEmailPreferencesFlow()` over
// `useNotificationPreferences()`. Each toggle sends only
// the changed field (a partial PATCH) and updates optimistically, reverting
// on failure. The category vocabulary (label + description + planes) is the
// SDK's portal copy (`notificationCategoriesForPlane("portal")`).
//
// Self-gated on the `notification_preferences` managed id; the toggles also
// gate on the concrete `notification:read` verb (the self-scoped inbox verb
// includes updating your OWN channel opt-outs). HEADLESS: emits `app-*`
// classes; the host owns styling.
import { Account } from "./parts/account.js";
import { makeSafe } from "./safe.js";
import { withGate } from "./permission-gate.js";
function FsNotificationPreferencesImpl() {
    return (_jsxs(Account.EmailPreferences.Root, { children: [_jsx(Account.EmailPreferences.Error, {}), _jsx(Account.EmailPreferences.Master, {}), _jsx(Account.EmailPreferences.Categories, {})] }));
}
/**
 * Lets a customer choose which emails they receive: one switch for all email
 * and one per notification category. Turning email off disables the category
 * switches. Billing and security email is always sent: those rows stay on and
 * say why. Changes save immediately and revert if saving fails.
 *
 * It needs no props. Link your notification emails to the page you mount it
 * on. The component checks the `notification_preferences` access setting
 * itself.
 *
 * @category Team
 * @example Notification settings page
 * ```tsx
 * import { FsNotificationPreferences } from "@farthershore/farthershore-js/components";
 *
 * export function NotificationsPage() {
 *   return (
 *     <main>
 *       <h1>Notifications</h1>
 *       <FsNotificationPreferences />
 *     </main>
 *   );
 * }
 * ```
 */
export const FsNotificationPreferences = makeSafe("Notification preferences", withGate(FsNotificationPreferencesImpl, "notification_preferences"));
