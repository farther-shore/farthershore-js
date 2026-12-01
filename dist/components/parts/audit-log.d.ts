import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { type AuditLogCopy, type AuditLogDecisionFilter, type AuditLogFlow, type AuditLogRowEntry } from "../../flows/audit-log.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        access: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface AuditLogRootProps extends Omit<ComponentPropsWithoutRef<typeof RootElement>, "render"> {
    /** Use this flow instead of creating one — the `flow` a `useAuditLogFlow()`
     *  call elsewhere returned. */
    flow?: AuditLogFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: Partial<AuditLogCopy>;
    /** Read another organization's log without changing the selected one.
     *  `null` reads the customer's default subscription. */
    organizationId?: string | null;
    /** Shown instead when the member may not see the audit log. By default
     *  the component's access policy decides (hidden unless configured
     *  otherwise). */
    denied?: ReactNode;
    /** Shown instead when a part throws while rendering. Defaults to a small
     *  notice with a retry button. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/** Props of {@link AuditLog.Table}. */
type TableOwn = {
    /** Renders one entry. Defaults to `<AuditLog.Row entryId={entry.id} />`. */
    children?: (entry: AuditLogRowEntry) => ReactNode;
};
declare const TableElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TableHTMLAttributes<HTMLTableElement>, HTMLTableElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
/**
 * The audit log as parts you arrange yourself. Put any of them under
 * `AuditLog.Root`; leave one out and that piece is simply absent. Every part
 * takes `className`, DOM props, a ref and `render` (an element, or
 * `(props, state) => node`) to swap its element, and always carries
 * `data-slot="audit-log-<part>"` plus its state as `data-*` attributes.
 *
 * `<AuditLogTable>` is itself an arrangement of these parts.
 *
 * @category Access
 * @example Denied requests, no filters
 * ```tsx
 * import { AuditLog } from "@farthershore/farthershore-js/components";
 *
 * export function RecentActivity() {
 *   return (
 *     <AuditLog.Root>
 *       <AuditLog.Title>Recent activity</AuditLog.Title>
 *       <AuditLog.Loading />
 *       <AuditLog.Error />
 *       <AuditLog.Table />
 *       <AuditLog.More />
 *       <AuditLog.Empty />
 *     </AuditLog.Root>
 *   );
 * }
 * ```
 */
export declare const AuditLog: {
    Root: import("react").ForwardRefExoticComponent<AuditLogRootProps & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ExportButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Filters: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActionFilter: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActorFilter: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DecisionFilter: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            decision: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DecisionChip: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "decision" | "children"> & {
        decision: AuditLogDecisionFilter;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            decision: import("./part.js").PartStateValue;
            checked: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Loading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Table: (props: Omit<ComponentPropsWithoutRef<typeof TableElement>, "children"> & TableOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    Row: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLTableRowElement>, HTMLTableRowElement>, "ref">, "children" | "entryId"> & {
        entryId: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            decision: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    TimeCell: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActorCell: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ActionCell: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    DecisionCell: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MatchedRoleCell: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    More: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    LoadMoreButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            pending: import("./part.js").PartStateValue;
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    End: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Empty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};
