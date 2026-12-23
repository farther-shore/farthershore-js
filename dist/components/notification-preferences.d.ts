declare function FsNotificationPreferencesImpl(): import("react").JSX.Element;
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
export declare const FsNotificationPreferences: typeof FsNotificationPreferencesImpl;
export {};
