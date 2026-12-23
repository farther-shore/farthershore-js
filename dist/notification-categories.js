// ---------------------------------------------------------------------------
// notification-categories.ts — the notification-category vocabulary, projected
// for the browser SDK.
//
// This is the SDK-LOCAL copy of @farthershore/contracts' communication
// categories (the SDK is contracts-free — generated/synced subscriber frontends
// depend only on this published package, never on the private contracts pkg).
// Keep in sync with packages/contracts/src/communication/categories.ts.
// ---------------------------------------------------------------------------
/** The closed set of notification categories. */
export const NOTIFICATION_CATEGORIES = [
    "billing",
    "usage",
    "access",
    "product",
    "marketing",
    "deployments",
    "team",
    "security",
];
export const NOTIFICATION_CATEGORY_META = {
    marketing: {
        category: "marketing",
        label: "Marketing",
        description: "Promotions and offers.",
        planes: ["builder", "portal"],
    },
    billing: {
        category: "billing",
        label: "Billing",
        description: "Payments, invoices, refunds, and subscription changes.",
        required: "These are your record of what you were charged.",
        planes: ["portal", "builder"],
    },
    usage: {
        category: "usage",
        label: "Usage & limits",
        description: "Approaching or exceeding plan limits.",
        planes: ["portal"],
    },
    access: {
        category: "access",
        label: "Access requests",
        description: "Requests to access a team or resource, and their outcomes.",
        planes: ["portal"],
    },
    product: {
        category: "product",
        label: "Product updates",
        description: "New features and announcements from products you use.",
        planes: ["portal"],
    },
    deployments: {
        category: "deployments",
        label: "Deployments",
        description: "Build, publish, release, and apply outcomes.",
        planes: ["builder"],
    },
    team: {
        category: "team",
        label: "Team & membership",
        description: "Invitations, role changes, and ownership transfers.",
        planes: ["builder", "portal"],
    },
    security: {
        category: "security",
        label: "Security",
        description: "API keys, tokens, and account-security events.",
        required: "You need these to spot access you did not expect.",
        planes: ["builder", "portal"],
    },
};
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
export function notificationCategoriesForPlane(plane) {
    return NOTIFICATION_CATEGORIES.filter((c) => NOTIFICATION_CATEGORY_META[c].planes.includes(plane));
}
