export interface RoutePanelProps {
    /** Initial value for the path input.
     *  @default "/" */
    defaultPath?: string;
    /** Appended to the root card. */
    className?: string;
}
/** @param props Optional starting path and class name. */
declare function RoutePanelImpl({ defaultPath, className, }?: RoutePanelProps): import("react").JSX.Element;
/**
 * A small "try it" box for calling one of your API routes through the
 * gateway. The customer pastes an API key and a path, and the panel shows the
 * response status and the start of the body.
 *
 * The SDK supplies the gateway address, so you never hard-code it. The panel
 * follows the `route_panel` access policy.
 *
 * @example
 * ```tsx
 * import { RoutePanel } from "@farthershore/farthershore-js/components";
 *
 * export function QuickstartPage() {
 *   return <RoutePanel defaultPath="/forecast?city=NYC" />;
 * }
 * ```
 * @category Docs
 */
export declare const RoutePanel: typeof RoutePanelImpl;
export {};
