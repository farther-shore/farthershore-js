// The account site kit's own parts: the entry points every signed-in customer
// must be able to reach. Data export, erasure and email preferences have their
// own flows (data-export.ts, data-erasure.ts, email-preferences.ts); the cancel
// entry renders the existing cancel control, so it adds no actions.
import { defineActions, defineParts } from "./kit/index.js";
/** The cancel entry acts through the existing cancel control: no actions. */
export const accountActions = defineActions({});
/** Every `Account.*` part of its own and the state attributes it emits. */
export const accountParts = defineParts("account", {
    "cancel-entry": [],
});
