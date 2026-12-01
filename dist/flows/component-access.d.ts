import type { FartherShoreClient } from "../client.js";
import { type ComponentGateMode } from "../component-policy.js";
import { type ActionName, type Flow, type FlowAccess, type FlowSnapshot } from "./kit/index.js";
/** Every action the component access flow offers. */
export declare const componentAccessActions: Readonly<{
    readonly updateDraft: {
        readonly input: {
            readonly permission: {
                readonly type: "string";
                readonly description: "The permission the component requires. \"\" means the component's default.";
            };
            readonly gateMode: {
                readonly type: "string";
                readonly description: "What a member without the permission sees: hide, disable, readOnly or denied.";
            };
            readonly componentKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "A managed component id or a `custom:<slug>` key.";
            };
        };
        readonly label: "Edit the policy";
    };
    readonly save: {
        readonly input: {
            readonly componentKey: {
                readonly type: "string";
                readonly required: true;
                readonly description: "A managed component id or a `custom:<slug>` key.";
            };
        };
        readonly label: "Save";
    };
    readonly dismissError: {
        readonly label: "Dismiss";
    };
}>;
export type ComponentAccessAction = ActionName<typeof componentAccessActions>;
/** Every `ComponentAccess.*` part and the state attributes it emits. */
export declare const componentAccessParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status", "access"];
    readonly "load-error": readonly ["code"];
    readonly head: readonly [];
    readonly title: readonly [];
    readonly description: readonly [];
    readonly "action-error": readonly ["code"];
    readonly table: readonly [];
    readonly caption: readonly [];
    readonly columns: readonly [];
    readonly list: readonly [];
    readonly row: readonly ["kind", "pending", "saved"];
    readonly "component-key": readonly [];
    readonly "permission-label": readonly [];
    readonly "permission-select": readonly ["disabled"];
    readonly "floor-note": readonly [];
    readonly "gate-mode-label": readonly [];
    readonly "gate-mode-select": readonly ["disabled", "mode"];
    readonly "save-button": readonly ["disabled", "pending", "saved"];
}>;
/** Stable codes for this flow's failures. */
export type ComponentAccessErrorCode = "load_failed" | "governed" | "save_failed";
/** Every string the component access panel shows. Override any of them
 *  through `copy` on `<ComponentAccess.Root>` or
 *  `useComponentAccessFlow({ copy })`. */
export interface ComponentAccessCopy {
    title: string;
    description: string;
    caption: string;
    componentColumn: string;
    permissionColumn: string;
    gateModeColumn: string;
    actionsColumn: string;
    permissionFor: (componentKey: string) => string;
    gateModeFor: (componentKey: string) => string;
    /** The blank option of the permission picker. */
    defaultPermission: (managedDefault: string | null) => string;
    /** The words before the floor permission in the floor note. */
    floorIntro: string;
    /** The words after the floor permission. */
    floorOutro: string;
    gateMode: (mode: ComponentGateMode) => string;
    save: string;
    saving: string;
    saved: string;
    savePolicyFor: (componentKey: string) => string;
    loadError: string;
    /** Text for a failure code. Replaces the default message, including one
     *  the platform supplied. */
    errors: Partial<Record<ComponentAccessErrorCode, string>>;
}
export declare const componentAccessCopy: ComponentAccessCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveComponentAccessCopy(overrides?: Partial<ComponentAccessCopy>): ComponentAccessCopy;
/** One component's row, with its draft and options worked out. */
export interface ComponentAccessEntry {
    readonly componentKey: string;
    /** `managed`: a built-in component. `custom`: a builder's `custom:<slug>`. */
    readonly kind: "managed" | "custom";
    /** The component's built-in permission, or null. */
    readonly managedDefault: string | null;
    /** The built-in permission always applies too: a selection adds to it. */
    readonly floor: boolean;
    /** `""` means the component's default. */
    readonly permission: string;
    readonly gateMode: ComponentGateMode;
    /** The permissions the picker offers: the catalog, plus the current
     *  override when it is outside the catalog, so the row round-trips. */
    readonly permissionOptions: readonly string[];
    /** This row was the last one saved. */
    readonly saved: boolean;
}
export interface ComponentAccessData {
    readonly components: readonly ComponentAccessEntry[];
    readonly gateModes: readonly ComponentGateMode[];
}
/**
 * Where the flow is. When several apply, the first in this order wins:
 * `closed` (no access), `hidden` (the viewer may not manage roles, the
 * business does not use roles, or the platform refused the read),
 * `loading`, `error` (the read failed), `saving`, `ready`.
 */
export type ComponentAccessStatus = "closed" | "hidden" | "loading" | "error" | "saving" | "ready";
export type ComponentAccessSnapshot = FlowSnapshot<ComponentAccessStatus, ComponentAccessData, ComponentAccessAction>;
/** What the host decides for the flow. */
export interface ComponentAccessFlowOptions {
    /** Whether the viewer may edit component access. Omit it to let the
     *  member's own `team:manage_rbac` decide. */
    canManage?: boolean;
}
export type ComponentAccessFlow = Flow<ComponentAccessSnapshot, typeof componentAccessActions> & {
    /** Replace the host's options. */
    setOptions(options: ComponentAccessFlowOptions): void;
};
export interface CreateComponentAccessFlowOptions extends ComponentAccessFlowOptions {
    fs: FartherShoreClient;
    /** The scope this flow is for. A flow never changes scope. */
    businessId: string | null;
    organizationId: string | null;
    access: FlowAccess;
}
/**
 * Create the component access flow for one client and scope.
 *
 * ```ts
 * const flow = createComponentAccessFlow({ fs, businessId, organizationId, access });
 * const stop = flow.subscribe(() => render(flow.getSnapshot()));
 * await flow.actions.updateDraft({ componentKey: "usage_card", gateMode: "denied" });
 * await flow.actions.save({ componentKey: "usage_card" });
 * flow.dispose();
 * ```
 *
 * Reads start with the first subscriber, and only once the viewer may manage
 * roles. In React use `useComponentAccessFlow()`.
 */
export declare function createComponentAccessFlow(input: CreateComponentAccessFlowOptions): ComponentAccessFlow;
