import { type ReactNode } from "react";
export interface ResourcesPanelProps {
    /** The declared resource name (e.g. "widgets"). */
    resourceName: string;
    /** Build the create payload (defaults to an empty object). */
    makePayload?: () => unknown;
    /** Render one record's summary (defaults to its id). */
    renderItem?: (record: {
        id: string;
        payload: unknown;
    }) => string;
    /** Appended to the root card. */
    className?: string;
}
/** @param props The resource to manage and optional rendering overrides. */
declare function ResourcesPanelImpl({ resourceName, makePayload, renderItem, className, }: ResourcesPanelProps): ReactNode;
/**
 * Lists the customer's records of one resource you declare, with buttons to
 * create and delete records. When a create is refused by the plan's limit,
 * an upgrade prompt appears inline, and once the cap is reached the create
 * button is disabled.
 *
 * @example
 * ```tsx
 * import { ResourcesPanel } from "@farthershore/farthershore-js/components";
 *
 * export function ProjectsPage() {
 *   return (
 *     <ResourcesPanel
 *       resourceName="projects"
 *       makePayload={() => ({ name: "Untitled project" })}
 *       renderItem={(record) => `Project ${record.id}`}
 *     />
 *   );
 * }
 * ```
 * @category Usage
 */
export declare const ResourcesPanel: typeof ResourcesPanelImpl;
export {};
