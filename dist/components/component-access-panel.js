"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// FsComponentAccessPanel (Permissions Kernel, Wave 6 — FAR-852): the org-admin
// surface for per-subscriber component gate policies — every MANAGED component
// plus any `custom:<slug>` component already carrying an override, each with
// its required permission (picked from the business's permission catalog) and
// gate mode (hide|disable|readOnly|denied).
//
// THIS FILE IS THE DEFAULT ARRANGEMENT, and nothing more: it is built only
// from the public `ComponentAccess` parts and the `useComponentAccessFlow`
// hook (enforced by __tests__/component-access-wiring.test.ts), so anything it
// does a builder can do by arranging the same parts. The behavior — the
// `team:manage_rbac` self-gate, the reads, saving, the change-control message
// — lives in ../flows/component-access.ts.
//
// ⚠️ UX ONLY: these policies drive the SDK's component-policy resolver; the
// gateway's `permission` constraint remains the security boundary.
import { useComponentAccessFlow } from "../react/use-component-access-flow.js";
import { ComponentAccess } from "./parts/component-access.js";
/**
 * Lets an organization admin choose, for each portal component, which
 * permission a member needs to use it and what members without it see:
 * nothing (`hide`), a disabled control (`disable`), a read-only view
 * (`readOnly`), or an access-denied card (`denied`). It lists every built-in
 * component plus any `custom:<slug>` component that already has a setting.
 *
 * It renders nothing for members without `team:manage_rbac`, or when your
 * business does not use roles. These settings only change what the portal
 * shows; the gateway still enforces permissions on every request.
 *
 * @param props - Optional class name and edit-permission override.
 * @category Access
 * @example Component access tab on the team settings page
 * ```tsx
 * import {
 *   FsAccessControl,
 *   FsComponentAccessPanel,
 * } from "@farthershore/farthershore-js/components";
 *
 * export function TeamSettingsPage() {
 *   return (
 *     <main>
 *       <FsAccessControl />
 *       <FsComponentAccessPanel />
 *     </main>
 *   );
 * }
 * ```
 */
export function FsComponentAccessPanel({ className, canManage, } = {}) {
    const access = useComponentAccessFlow({ canManage });
    return (_jsxs(ComponentAccess.Root, { flow: access.flow, className: className, children: [_jsx(ComponentAccess.LoadError, {}), _jsx(ComponentAccess.Head, {}), _jsx(ComponentAccess.ActionError, {}), _jsx(ComponentAccess.Table, {})] }));
}
