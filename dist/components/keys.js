"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// ApiKeysPanel — the self-managed API-keys surface, in TWO sections that mirror
// the consumer-principal model (D2). The two kinds are made unmistakable by
// SECTION: each leads with a kind glyph, a plain-language identity kicker, and a
// one-line "who this acts as" — so a subscriber never has to guess whether a key
// carries a person's authority or a machine's.
//
//  1. "Your keys" — PERSONAL keys, each a credential for a MEMBER identity that
//     ACTS AS YOU (your identity + permissions; auto-revoked when you leave).
//     Any signed-in member self-mints one; an admin may additionally mint a
//     personal key FOR another member. Rotate + revoke inline; revoke asks for
//     confirmation first — it can't be undone.
//  2. "Service accounts" — managed, org-owned MACHINE IDENTITIES that survive
//     member offboarding and never act as a person.
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more. Both sections are
// built only from the public `ApiKeys` parts and the `useApiKeysFlow` hook
// (enforced by __tests__/api-keys-wiring.test.ts), so anything it does a
// builder can do by arranging the same parts. Each part shows itself only
// when it applies (the service-accounts section only to a member who may see
// it), so nothing here branches.
//
// HEADLESS: stable `.fs-*` class hooks, zero shipped CSS — the host owns styling.
import { useApiKeysFlow } from "../react/index.js";
import { FsChoosePlanPrompt } from "./choose-plan-prompt.js";
import { ApiKeys } from "./parts/api-keys.js";
import { withGate } from "./permission-gate.js";
import { makeSafe } from "./safe.js";
/** @param props - Optional class name and plan-picker navigation. */
function ApiKeysPanelImpl({ className, choosePlanHref, onChoosePlan, } = {}) {
    const keys = useApiKeysFlow();
    return (_jsxs(ApiKeys.Root, { flow: keys.flow, className: className, noPlan: _jsx(FsChoosePlanPrompt, { className: className, action: "create API keys", href: choosePlanHref, onChoosePlan: onChoosePlan }), children: [_jsx(ApiKeys.Reveal, {}), _jsx(ApiKeys.ActionError, {}), _jsxs(ApiKeys.Section, { children: [_jsxs("div", { className: "fs-card__head fs-keys-section__head", children: [_jsx(ApiKeys.Heading, {}), _jsx(ApiKeys.CreateButton, {})] }), _jsx(ApiKeys.Hint, {}), _jsx(ApiKeys.MintFor, {}), _jsx(ApiKeys.PermissionPicker, {}), _jsx(ApiKeys.Loading, {}), _jsx(ApiKeys.Error, {}), _jsx(ApiKeys.List, { children: (key) => _jsx(ApiKeys.Row, { keyId: key.id }) }), _jsx(ApiKeys.Empty, {}), _jsx(ApiKeys.ServiceAccountsNote, {})] }), _jsxs(ApiKeys.ServiceAccounts, { children: [_jsx("div", { className: "fs-card__head fs-keys-section__head", children: _jsx(ApiKeys.ServiceAccountsHeading, {}) }), _jsx(ApiKeys.ServiceAccountsHint, {}), _jsx(ApiKeys.Notice, {}), _jsxs(ApiKeys.ServiceAccountForm, { children: [_jsx(ApiKeys.ServiceAccountNameField, {}), _jsx(ApiKeys.ServiceAccountPermissionPicker, {}), _jsx(ApiKeys.ServiceAccountCreateButton, {})] }), _jsx(ApiKeys.ServiceAccountsError, {}), _jsx(ApiKeys.ServiceAccountsLoading, {}), _jsx(ApiKeys.ServiceAccountsEmpty, {}), _jsx(ApiKeys.ServiceAccountsList, { children: (account) => (_jsx(ApiKeys.ServiceAccount, { serviceAccountId: account.id })) }), _jsx(ApiKeys.Approvals, {})] })] }));
}
/**
 * Lets customers create, rotate and revoke API keys in two sections: personal
 * keys that act as the signed-in member, and service accounts owned by the
 * organization that keep working when a member leaves. A new secret is shown
 * once, with a copy button.
 *
 * A customer without a plan sees a plan prompt instead. To give that prompt a
 * "Choose a plan" button, pass `choosePlanHref` or `onChoosePlan`; with no
 * props it shows no button. The button appears only when the customer can
 * choose a plan (a suspended customer sees "Access paused").
 *
 * Admins can create a personal key for another member, and when the
 * organization uses roles, the create form lets you limit a key's
 * permissions. Controls a member may not use are disabled; only the "for
 * another member" picker and the service-accounts section are hidden from
 * members without access to them. The component checks the `api_keys_panel`
 * access setting itself.
 *
 * @category Auth
 * @example Keys page
 * ```tsx
 * import {
 *   ApiKeysPanel,
 *   AutoKeyBanner,
 * } from "@farthershore/farthershore-js/components";
 *
 * declare function navigate(to: string): void;
 *
 * export function KeysPage() {
 *   return (
 *     <main>
 *       <h1>API keys</h1>
 *       <AutoKeyBanner />
 *       <ApiKeysPanel
 *         choosePlanHref="/plans"
 *         onChoosePlan={() => navigate("/plans")}
 *       />
 *     </main>
 *   );
 * }
 * ```
 */
// Exported with its own error boundary, so a render throw shows a contained
// notice instead of unmounting the host's page.
// Wave 5 — self-gated: the component resolves its OWN render gate from the
// component-policy resolver (id "api_keys_panel"); hosts mount it with zero wiring.
export const ApiKeysPanel = makeSafe("API keys", withGate(ApiKeysPanelImpl, "api_keys_panel"));
