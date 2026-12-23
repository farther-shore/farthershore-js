/** The two principal planes a category can surface on. */
export type NotificationPlane = "builder" | "portal";
/** The closed set of notification categories. */
export declare const NOTIFICATION_CATEGORIES: readonly ["billing", "usage", "access", "product", "marketing", "deployments", "team", "security"];
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];
/** Human-facing metadata for a category (drives the preferences UI). */
export interface NotificationCategoryMeta {
    readonly category: NotificationCategory;
    readonly label: string;
    readonly description: string;
    /** Why this email cannot be turned off; absent for optional email. */
    readonly required?: string;
    readonly planes: readonly NotificationPlane[];
}
export declare const NOTIFICATION_CATEGORY_META: Readonly<Record<NotificationCategory, NotificationCategoryMeta>>;
/**
 * Lists the notification categories to show on one side's preferences page:
 * the builder dashboard or the customer portal.
 *
 * @param plane - `"portal"` for your customers' portal, `"builder"` for the
 *   builder dashboard.
 * @returns The matching categories, in the order of
 *   {@link NOTIFICATION_CATEGORIES}.
 * @category Client
 */
export declare function notificationCategoriesForPlane(plane: NotificationPlane): NotificationCategory[];
