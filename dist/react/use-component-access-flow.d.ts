import { type ComponentAccessCopy, type ComponentAccessFlow, type ComponentAccessSnapshot } from "../flows/component-access.js";
export interface UseComponentAccessFlowOptions {
    /** Share one flow between distant components: pass the `flow` another
     *  `useComponentAccessFlow()` call returned. */
    flow?: ComponentAccessFlow;
    /** Replace any of the default strings. */
    copy?: Partial<ComponentAccessCopy>;
    /** Whether the viewer may edit component access. Omit it to let the
     *  member's own `team:manage_rbac` decide. When false nothing is read and
     *  the flow stays `hidden`. */
    canManage?: boolean;
}
/** What {@link useComponentAccessFlow} returns: the flow's snapshot, plus
 *  its actions, the flow itself and the resolved strings. */
export interface ComponentAccessFlowState extends ComponentAccessSnapshot {
    actions: ComponentAccessFlow["actions"];
    /** The flow behind this state. Pass it to `<ComponentAccess.Root flow>` or
     *  another `useComponentAccessFlow({ flow })` to share it. */
    flow: ComponentAccessFlow;
    copy: ComponentAccessCopy;
}
/**
 * The component access editor with no markup: every portal component with
 * the permission it requires and what members without it see, editing a
 * row, and saving it. Nothing is read, and `status` stays `hidden`, unless
 * the viewer may manage roles.
 *
 * @param options - A flow to share, string overrides and the manage flag.
 * @category Access
 * @example Custom component access list
 * ```tsx
 * import { useComponentAccessFlow } from "@farthershore/farthershore-js/react";
 *
 * export function MyComponentAccess() {
 *   const access = useComponentAccessFlow();
 *   if (access.status !== "ready" && access.status !== "saving") return null;
 *   return (
 *     <ul>
 *       {access.data.components.map((row) => (
 *         <li key={row.componentKey}>
 *           {row.componentKey}: {row.gateMode}
 *           <button
 *             type="button"
 *             disabled={access.pending?.id === row.componentKey}
 *             onClick={() =>
 *               access.actions.save({ componentKey: row.componentKey })
 *             }
 *           >
 *             Save
 *           </button>
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export declare function useComponentAccessFlow(options?: UseComponentAccessFlowOptions): ComponentAccessFlowState;
